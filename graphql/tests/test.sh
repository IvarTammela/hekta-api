#!/usr/bin/env bash
# Automaattestid: ./tests/test.sh
#  1) SDL valideerub ja introspektsioon töötab
#  2) GraphQL-spetsiifilised testid (veastruktuur, skeemi vastavus)
#  3) REST vs GraphQL võrdlus ühise testandmestikuga
set -euo pipefail
cd "$(dirname "$0")/.."
source ../scripts/test-lib.sh
ensure_deps

echo "== 1. Skeemi valideerimine"
node scripts/validate.mjs

REST_PORT=$(free_port); GQL_PORT=$(free_port)
start_server REST "$REST_PORT" ../rest/src/server.js
start_server GraphQL "$GQL_PORT" src/server.js

echo; echo "== 2. GraphQL testid"
GRAPHQL_URL="http://127.0.0.1:$GQL_PORT/graphql" node --test tests/graphql.test.mjs

echo; echo "== 3. REST vs GraphQL"
node tests/compare.mjs "http://127.0.0.1:$REST_PORT/api/v1" "http://127.0.0.1:$GQL_PORT/graphql"
