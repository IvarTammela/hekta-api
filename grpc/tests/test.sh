#!/usr/bin/env bash
# Automaattestid: ./tests/test.sh
#  1) .proto faili laadimine (süntaks ja tüübid)
#  2) gRPC-spetsiifilised testid (staatuskoodid, metadata, optional väljad)
#  3) REST vs gRPC võrdlus ühise testandmestikuga
set -euo pipefail
cd "$(dirname "$0")/.."
source ../scripts/test-lib.sh
ensure_deps

echo "== 1. Proto valideerimine"
node scripts/validate.mjs

REST_PORT=$(free_port); GRPC_PORT=$(free_port)
start_server REST "$REST_PORT" ../rest/src/server.js
start_server gRPC "$GRPC_PORT" src/server.js

echo; echo "== 2. gRPC testid"
GRPC_ADDRESS="127.0.0.1:$GRPC_PORT" node --test tests/grpc.test.mjs

echo; echo "== 3. REST vs gRPC"
node tests/compare.mjs "http://127.0.0.1:$REST_PORT/api/v1" "127.0.0.1:$GRPC_PORT"
