#!/usr/bin/env bash
# Kliendi näide: täidab iga query ja mutation'i vähemalt korra (curl).
# Kasutus: ./client/example.sh [URL]   (vaikimisi http://localhost:4000/graphql; server peab töötama: ./run.sh)
set -euo pipefail
URL="${1:-http://localhost:4000/graphql}"

gql() {
  local title="$1" body="$2"
  echo "### $title"
  curl -s -X POST "$URL" -H 'Content-Type: application/json' -d "$body"
  echo; echo
}
field() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(eval("JSON.parse(s)."+process.argv[1])))' "$1"; }

gql "Query.cards (suur arkaan, inglise keeles)" \
  '{"query":"{ cards(arcana: \"MAJOR\", lang: \"en\") { id name arcana } }"}'

gql "Query.card" \
  '{"query":"{ card(id: \"karikad-03\") { id name element astro uprightMeaning reversedMeaning } }"}'

gql "Query.spreads" \
  '{"query":"{ spreads { topic name positions { index label } } }"}'

gql "Query.moon" \
  '{"query":"{ moon(date: \"2026-12-24\") { at phase illumination sign { name symbol } } }"}'

echo "### Mutation.createReading"
CREATE=$(curl -s -X POST "$URL" -H 'Content-Type: application/json' \
  -d '{"query":"mutation($input: CreateReadingInput!) { createReading(input: $input) { id question status positions { label } } }","variables":{"input":{"topic":"too","question":"Kas vahetada t\u00f6\u00f6kohta?","seed":42}}}')
echo "$CREATE"; echo
ID=$(echo "$CREATE" | field 'data.createReading.id')

gql "Mutation.cutDeck" \
  "{\"query\":\"mutation { cutDeck(id: \\\"$ID\\\", pile: 1) { cut status } }\"}"

for INDEX in 10 0 77; do
  gql "Mutation.pickCard (index $INDEX)" \
    "{\"query\":\"mutation { pickCard(id: \\\"$ID\\\", index: $INDEX) { complete pick { position label reversed meaning card { name } } } }\"}"
done

gql "Query.reading" \
  "{\"query\":\"{ reading(id: \\\"$ID\\\") { status remaining picks { label card { name } } } }\"}"

gql "Mutation.deleteReading" \
  "{\"query\":\"mutation { deleteReading(id: \\\"$ID\\\") }\"}"

gql "Viga: kustutatud ennustus (NOT_FOUND)" \
  "{\"query\":\"{ reading(id: \\\"$ID\\\") { id } }\"}"

gql "Viga: vigane sisend (VALIDATION_ERROR)" \
  '{"query":"mutation { createReading(input: { topic: \"loterii\" }) { id } }"}'
