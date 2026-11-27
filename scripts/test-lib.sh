# Ühised abifunktsioonid kloonide tests/test.sh skriptidele.
# Käivitab serverid taustal vabadel portidel ja peatab need testi lõpus.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PIDS=()

cleanup() {
  for pid in "${PIDS[@]:-}"; do [ -n "$pid" ] && kill "$pid" 2>/dev/null || true; done
}
trap cleanup EXIT

ensure_deps() {
  [ -d "$ROOT/node_modules/@hekta/core" ] || (cd "$ROOT" && npm install --no-audit --no-fund >/dev/null)
}

free_port() {
  node -e 'const s=require("net").createServer().listen(0,()=>{console.log(s.address().port);s.close()})'
}

# start_server <nimi> <port> <käivitatav fail>
start_server() {
  local name="$1" port="$2" entry="$3" log
  log="$(mktemp)"
  PORT="$port" node "$entry" >"$log" 2>&1 &
  PIDS+=("$!")
  if ! node -e '
    const [port] = process.argv.slice(1); const net = require("net"); const end = Date.now() + 15000;
    (function tryConnect() {
      const s = net.connect(+port, "127.0.0.1", () => { s.end(); process.exit(0); });
      s.on("error", () => Date.now() > end ? process.exit(1) : setTimeout(tryConnect, 150));
    })();' "$port"; then
    echo "Server $name ei käivitunud:"; cat "$log"; exit 1
  fi
  echo "Käivitatud: $name (port $port)"
}
