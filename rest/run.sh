#!/usr/bin/env bash
# Käivitab Hekta REST API ühe käsuga: ./run.sh  (port: PORT, vaikimisi 3000)
set -euo pipefail
cd "$(dirname "$0")"
[ -d ../node_modules/@hekta/core ] || (cd .. && npm install --no-audit --no-fund)
exec node src/server.js
