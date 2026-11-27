#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d ../node_modules/@grpc/grpc-js ] || (cd .. && npm install --no-audit --no-fund)
node scripts/validate.mjs
exec node src/server.js
