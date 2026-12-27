#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
exec backend/.venv/bin/python scripts/fitlife-agent.py "$@"
