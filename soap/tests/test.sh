#!/usr/bin/env bash
# Automaattestid: ./tests/test.sh
#  1) WSDL-i valideerimine
#  2) SOAP-spetsiifilised testid (XML, Fault'id, WSDL-i tüübid)
#  3) REST vs SOAP võrdlus ühise testandmestikuga
set -euo pipefail
cd "$(dirname "$0")/.."
source ../scripts/test-lib.sh
ensure_deps

echo "== 1. WSDL-i valideerimine"
node scripts/validate.mjs

REST_PORT=$(free_port); SOAP_PORT=$(free_port)
start_server REST "$REST_PORT" ../rest/src/server.js
start_server SOAP "$SOAP_PORT" src/server.js

echo; echo "== 2. SOAP testid"
SOAP_URL="http://127.0.0.1:$SOAP_PORT/soap" node --test tests/soap.test.mjs

echo; echo "== 3. REST vs SOAP"
node tests/compare.mjs "http://127.0.0.1:$REST_PORT/api/v1" "http://127.0.0.1:$SOAP_PORT/soap"
