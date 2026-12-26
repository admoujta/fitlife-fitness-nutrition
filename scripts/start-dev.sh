#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
project_dir="$(pwd -P)"
python="$project_dir/backend/.venv/bin/python"
expo="$project_dir/node_modules/.bin/expo"
django_pid=""
expo_pid=""

fail() {
  printf 'FitLife: %s\n' "$*" >&2
  exit 1
}

cleanup() {
  for pid in "$expo_pid" "$django_pid"; do
    if [[ -n "$pid" ]]; then
      kill -TERM "$pid" 2>/dev/null || true
      wait "$pid" 2>/dev/null || true
    fi
  done
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

for command in lsof docker node; do
  command -v "$command" >/dev/null || fail "$command est requis."
done
[[ -x "$python" ]] || fail "Crée backend/.venv et installe backend/requirements.txt."
[[ -x "$expo" ]] || fail "Exécute npm ci depuis la racine."
[[ -f backend/.env ]] || fail "Configure backend/.env à partir de backend/.env.example."
docker info >/dev/null 2>&1 || fail "Démarre Docker Desktop, puis relance le script."
docker compose version >/dev/null || fail "Docker Compose est requis."

listeners() {
  lsof -nP -t -iTCP:"$1" -sTCP:LISTEN 2>/dev/null | sort -u || true
}

is_fitlife_django() {
  local pid="$1"
  local cwd
  cwd="$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')"
  [[ "$cwd" == "$project_dir/backend" ]] &&
    [[ "$(ps -p "$pid" -o command=)" == *"manage.py runserver"* ]]
}

health_ok() {
  "$python" - "$api_port" <<'PY'
import json
import sys
from urllib.request import Request, urlopen
from urllib.error import URLError

origin = "http://localhost:8081"
try:
    request = Request(f"http://127.0.0.1:{sys.argv[1]}/api/health/", headers={"Origin": origin})
    with urlopen(request, timeout=2) as response:
        data = json.load(response)
        valid = (isinstance(data, dict) and response.status == 200 and data.get("application") == "FitLife"
                 and data.get("status") == "success"
                 and response.headers.get("Access-Control-Allow-Origin") == origin)
except (URLError, OSError, ValueError):
    valid = False
sys.exit(0 if valid else 1)
PY
}

api_port="${FITLIFE_API_PORT:-8001}"
[[ "$api_port" =~ ^[1-9][0-9]{0,4}$ && "$api_port" -le 65535 ]] || fail "FITLIFE_API_PORT est invalide."
reuse_django=false
owners="$(listeners "$api_port")"
if [[ -n "$owners" ]]; then
  if [[ "$owners" =~ ^[0-9]+$ ]] && is_fitlife_django "$owners" && health_ok; then
    if [[ -n "${FITLIFE_AI_PROVIDER:-}" ]]; then
      fail "Arrête le serveur Django existant pour appliquer le mode IA demandé ou choisis un autre FITLIFE_API_PORT."
    fi
    reuse_django=true
  elif [[ -n "${FITLIFE_API_PORT:-}" ]]; then
    fail "Le port API demandé $api_port est occupé ou ne répond pas comme FitLife."
  else
    # Do not stop an unrelated service (or reuse another checkout).
    for candidate in 8002 8003 8004 8005 8006 8007 8008 8009 8010; do
      if [[ -z "$(listeners "$candidate")" ]]; then
        api_port="$candidate"
        break
      fi
    done
    [[ "$api_port" != 8001 ]] || fail "Aucun port API libre entre 8001 et 8010."
  fi
fi

[[ -z "$(listeners 8081)" ]] || fail "Le port 8081 est déjà occupé. Vérifie le Metro en cours avant de le relancer."

docker compose --env-file backend/.env up -d --wait --no-recreate db
(
  cd backend
  "$python" -m pip check
  "$python" manage.py check
  "$python" manage.py migrate --check
) || fail "Vérifie les dépendances, la connexion PostgreSQL et le plan de migration Django."

export EXPO_PUBLIC_API_URL="http://127.0.0.1:$api_port/api/"
if [[ "$reuse_django" == true ]]; then
  printf 'Django existe déjà sur le port %s.\n' "$api_port"
else
  cd "$project_dir/backend"
  "$python" manage.py runserver "127.0.0.1:$api_port" --noreload &
  django_pid="$!"
  cd "$project_dir"
fi

ready=false
for attempt in $(seq 1 30); do
  if health_ok; then
    ready=true
    break
  fi
  if [[ -n "$django_pid" ]] && ! kill -0 "$django_pid" 2>/dev/null; then
    fail "Django s’est arrêté pendant son lancement."
  fi
  sleep 1
done
[[ "$ready" == true ]] || fail "L’API FitLife n’est pas disponible sur le port $api_port."

printf 'API locale  %s\nExpo Web    http://localhost:8081\n' "$EXPO_PUBLIC_API_URL"
"$expo" start --web --clear --localhost --port 8081 &
expo_pid="$!"
# Only this script's child processes are stopped on exit.
wait "$expo_pid"
