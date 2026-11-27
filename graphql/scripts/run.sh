#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Sõltuvused paigaldatakse repo juurest (npm workspaces), kui neid veel pole
[ -d ../node_modules/graphql ] || (cd .. && npm install --no-audit --no-fund)
node scripts/validate.mjs
exec node src/server.js
