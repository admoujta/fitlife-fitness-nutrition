#!/usr/bin/env python3
"""Foreground, outbound-only Mac agent. Configuration is outside the checkout."""
import argparse
import fcntl
import http.client
import json
import os
from pathlib import Path
import signal
import ssl
import subprocess
import sys
import threading
import time
import uuid
from urllib.parse import urlsplit

import certifi
from nacl.exceptions import CryptoError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from intelligence import wire  # noqa: E402
from intelligence.providers import Ollama  # noqa: E402
from rest_framework.exceptions import APIException  # noqa: E402


class CloudNotDisabled(Exception):
    """Never accept private tasks when Ollama cannot confirm local-only mode."""


class Agent:
    def __init__(self, config):
        url = urlsplit(config["origin"])
        if (url.scheme != "https" or not url.hostname or url.username or url.password
                or url.path not in ("", "/") or url.query or url.fragment):
            raise ValueError("HTTPS origin required")
        self.host = url.hostname
        self.port = url.port or 443
        self.box = wire.channel(config["private"], config["peer"])
        self.headers = {"Content-Type": "application/json"}
        if config.get("preview_access"):
            if not self.host.endswith(".vercel.app"):
                raise ValueError("Invalid Preview origin")
            self.headers["x-vercel-protection-bypass"] = config["preview_access"]
        self.tls = ssl.create_default_context(cafile=certifi.where())
        self.tls.minimum_version = ssl.TLSVersion.TLSv1_2
        self.session = str(uuid.uuid4())
        self.stop = threading.Event()

    def exchange(self, action, **data):
        nonce, request = wire.request(self.box, self.session, action, **data)
        conn = http.client.HTTPSConnection(self.host, self.port, context=self.tls, timeout=12)
        try:
            conn.request("POST", "/api/ai/agent/", json.dumps(request), self.headers)
            reply = conn.getresponse()
            if reply.status >= 500 or reply.status == 429:
                raise OSError("Unavailable")
            if reply.status != 200:
                raise ValueError(f"HTTP {reply.status}")
            raw = reply.read(4000001)
            if len(raw) > 4000000:
                raise ValueError("Oversized response")
            return wire.decode(self.box, "server-v1:" + nonce, json.loads(raw)["packet"])
        finally:
            conn.close()

    def compute(self, job):
        result = {}
        def generate():
            try:
                # The local server may have restarted since the last poll.
                ensure_local()
                result["result"] = Ollama().generate(**job["task"])
            except APIException as exc:
                result["error"] = exc.status_code
            except Exception:
                result["error"] = 502

        worker = threading.Thread(target=generate, daemon=True)
        worker.start()
        pulse = time.monotonic() + 6
        while worker.is_alive():
            if self.stop.wait(0.25):
                return
            if time.time() >= job["deadline"] - 5:
                self.stop.set()
                print("Délai dépassé, arrêt de l’agent.", flush=True)
                return
            if time.monotonic() >= pulse:
                self.exchange("pulse")
                pulse = time.monotonic() + 6
        for delay in (0, 1, 2):
            if self.stop.wait(delay):
                return
            try:
                accepted = self.exchange("result", lease=job["lease"], **result)["accepted"]
                status = result.get("error", "OK") if accepted else "expiré ou déjà remis"
                print("Remise du résultat", status, flush=True)
                return
            except (OSError, http.client.HTTPException):
                if delay == 2:
                    raise

    def run(self, minutes, idle):
        started = last = time.monotonic()
        failures = 0
        ready = False
        try:
            while not self.stop.is_set() and time.monotonic() - started < minutes * 60:
                if time.monotonic() - last >= idle:
                    break
                try:
                    ensure_local()
                    Ollama()  # Fixed model and digest. No pull or remote provider.
                    job = self.exchange("pull")
                    if not ready:
                        print("Mac connecté. Ctrl-C ou fitlife-agent.sh stop pour arrêter.", flush=True)
                        ready = True
                    if job:
                        print("Calcul en cours.", flush=True)
                        self.compute(job)
                        last = time.monotonic()
                    else:
                        self.stop.wait(5)
                    failures = 0
                except (OSError, http.client.HTTPException):
                    failures += 1
                    if failures >= 3:
                        raise
                    self.stop.wait(2 ** failures)
        finally:
            if ready:
                try:
                    self.exchange("stop")
                except Exception:
                    print("Arrêt hors ligne. Le signal de présence va expirer.", flush=True)
            print("Agent arrêté.", flush=True)


def ensure_local():
    lines = subprocess.check_output(
        ["/usr/sbin/lsof", "-nP", "-iTCP:11434", "-sTCP:LISTEN", "-Fn"], text=True, timeout=4,
    ).splitlines()
    if {line for line in lines if line.startswith("n")} != {"n127.0.0.1:11434"}:
        raise ValueError("Ollama must listen on 127.0.0.1 only")
    cloud = Ollama.request("/api/status").get("cloud")
    if not isinstance(cloud, dict) or cloud.get("disabled") is not True:
        raise CloudNotDisabled()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=("start", "stop"))
    parser.add_argument("--minutes", type=int, default=120)
    parser.add_argument("--idle", type=int, default=300, help="Seconds without work")
    parser.add_argument("--config", type=Path, default=Path.home() / "Library/Application Support/FitLife/agent.json")
    args = parser.parse_args()
    path = args.config.resolve()
    info = path.stat()
    if info.st_mode & 0o077 or info.st_uid != os.getuid():
        sys.exit("Configuration privée requise (chmod 600).")
    os.umask(0o077)
    lock = path.with_suffix(".lock")
    flag = path.with_suffix(".stop")
    if args.action == "stop":
        flag.touch()
        print("Arrêt demandé.")
        return
    if not 1 <= args.minutes <= 120 or not 10 <= args.idle <= 600:
        parser.error("1–120 min, 10–600 s")
    with lock.open("a") as handle:
        fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        flag.unlink(missing_ok=True)
        agent = Agent(json.loads(path.read_text()))
        def watch():
            while not agent.stop.wait(.25):
                if flag.exists():
                    agent.stop.set()
        threading.Thread(target=watch, daemon=True).start()
        for sig in (signal.SIGTERM, signal.SIGINT):
            signal.signal(sig, lambda *_: agent.stop.set())
        agent.run(args.minutes, args.idle)


if __name__ == "__main__":
    try:
        main()
    except CloudNotDisabled:
        sys.exit("Agent arrêté. Redémarrer Ollama avec OLLAMA_NO_CLOUD=1.")
    except (OSError, ValueError, APIException, KeyError, CryptoError, http.client.HTTPException) as error:
        sys.exit("Connexion impossible. Vérifier la configuration, le réseau et Ollama. " + type(error).__name__)
