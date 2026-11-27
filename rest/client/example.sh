#!/usr/bin/env bash
# Kliendi näide: kutsub iga REST-i endpoint'i vähemalt korra (curl).
# Kasutus: ./client/example.sh [URL]   (vaikimisi http://localhost:3000/api/v1; server peab töötama: ./run.sh)
set -euo pipefail
B="${1:-http://localhost:3000/api/v1}"
J="Content-Type: application/json"

show() {
  echo "### $1"
  shift
  curl -s -w '\n(HTTP %{http_code})\n\n' "$@"
}

show "GET /cards?arcana=MAJOR&lang=en" "$B/cards?arcana=MAJOR&lang=en"
show "GET /cards/karikad-03" "$B/cards/karikad-03"
show "GET /spreads" "$B/spreads"
show "GET /moon?date=2026-12-24" "$B/moon?date=2026-12-24"

echo "### POST /readings"
R=$(curl -s -X POST "$B/readings" -H "$J" -d '{"topic":"too","question":"Kas vahetada töökohta?","seed":42}')
echo "$R"
echo
ID=$(echo "$R" | node -e 'let s="";process.stdin.on("data",(d)=>s+=d).on("end",()=>console.log(JSON.parse(s).id))')

show "POST /readings/{id}/cut" -X POST "$B/readings/$ID/cut" -H "$J" -d '{"pile":1}'
for INDEX in 10 0 77; do
  show "POST /readings/{id}/picks (index $INDEX)" -X POST "$B/readings/$ID/picks" -H "$J" -d "{\"index\":$INDEX}"
done
show "GET /readings/{id}" "$B/readings/$ID"
show "DELETE /readings/{id}" -X DELETE "$B/readings/$ID"
show "Viga: kustutatud ennustus" "$B/readings/$ID"
show "Viga: tundmatu teema" -X POST "$B/readings" -H "$J" -d '{"topic":"loterii"}'
