#!/usr/bin/env bash
# Dev client only. Do not expose the DB or the model to the LAN.
set -euo pipefail
cd "$(dirname "$0")/.."
python=backend/.venv/bin/python
[[ -x "$python" && -x node_modules/.bin/expo ]] || {
  echo "Installe les dépendances Python et npm du projet." >&2
  exit 1
}
ip="${FITLIFE_LAN_IP:-$(ipconfig getifaddr en0 2>/dev/null || true)}"
export DEBUG=True FITLIFE_AI_PROVIDER=ollama FITLIFE_AI_KEY='' FITLIFE_GEMINI_PAID_KEY=''
export ALLOWED_HOSTS="127.0.0.1,localhost,$ip"
export FITLIFE_VARIANT=development EXPO_NO_DOTENV=1 EXPO_PUBLIC_API_URL="http://$ip:8001/api/"
PYTHONPATH=backend "$python" - "$ip" <<'PY'
from ipaddress import IPv4Address, IPv4Network
import os
import sys

try:
    ip = IPv4Address(sys.argv[1])
    if not any(ip in IPv4Network(net) for net in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")):
        raise ValueError
except ValueError:
    sys.exit("Indique l’IPv4 privée du Mac avec FITLIFE_LAN_IP.")
os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings"
import django
django.setup()
from django.conf import settings
from intelligence.providers import Ollama, Unavailable, get_provider
if settings.DATABASES["default"]["HOST"] not in ("localhost", "127.0.0.1", "::1"):
    sys.exit("PostgreSQL local requis.")
try:
    if not isinstance(get_provider(), Ollama):
        raise Unavailable()
except Unavailable:
    sys.exit("Démarre Ollama en local avec le modèle Qwen3-VL validé.")
PY
"$python" backend/manage.py migrate --check || {
  echo "Vérifie PostgreSQL et applique les migrations locales avant de relancer." >&2
  exit 1
}
[[ "${1:-}" != --check ]] || exit 0
for port in 8001 8082; do
  if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null; then
    echo "Port $port déjà utilisé. Aucun serveur interrompu." >&2
    exit 1
  fi
done
"$python" backend/manage.py runserver "$ip:8001" --noreload &
pid=$!
trap 'kill -TERM "$pid" 2>/dev/null || true' EXIT
for attempt in {1..30}; do
  kill -0 "$pid" || exit 1
  if curl --noproxy '*' -fsS --max-time 2 "${EXPO_PUBLIC_API_URL}ready/" >/dev/null 2>&1; then
    echo "FitLife Dev sur réseau privé uniquement · $EXPO_PUBLIC_API_URL"
    npx expo start --dev-client --scheme fitlife-dev --lan --port 8082
    exit 0
  fi
  sleep 1
done
echo "API de test indisponible." >&2
exit 1
