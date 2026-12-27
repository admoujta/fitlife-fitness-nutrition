"""Shared wire protocol. No Django settings, database or remote provider on the agent."""
import base64
import json
import time
import uuid

from nacl.public import Box, PrivateKey, PublicKey


def channel(private, peer):
    return Box(PrivateKey(bytes.fromhex(private)), PublicKey(bytes.fromhex(peer)))


def seal(box, kind, body):
    data = json.dumps([kind, body], separators=(",", ":"), ensure_ascii=False, allow_nan=False)
    return bytes(box.encrypt(data.encode()))


def unseal(box, kind, ciphertext):
    label, body = json.loads(box.decrypt(bytes(ciphertext)))
    if label != kind or not isinstance(body, dict):
        raise ValueError("wrong envelope")
    return body


def encode(box, kind, body):
    return base64.b64encode(seal(box, kind, body)).decode("ascii")


def decode(box, kind, text):
    return unseal(box, kind, base64.b64decode(text, validate=True))


def request(box, session, action, **fields):
    nonce = uuid.uuid4().hex
    packet = dict(session=session, action=action, nonce=nonce, time=int(time.time()), **fields)
    return nonce, {"packet": encode(box, "agent-v1", packet)}
