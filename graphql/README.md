# Hekta API GraphQL-kloon

Siin on REST API ([`../rest`](../rest/)) täpselt sama funktsionaalsus GraphQL-teenusena. Skeem on kirjeldatud
SDL-is ja server on Node.js-is (`graphql-js` + `node:http`). Resolverid kutsuvad sama äriloogikat
(`@hekta/core`) mis REST, seega reeglid ja veateated on samad.

## Struktuur

```
schema/hekta.graphql     SDL: Query, Mutation, objekt- ja sisendtüübid, enum'id, ErrorCode
src/app.js               HTTP server, resolverid, vigade teisendus (formatError)
src/server.js            käivitus (PORT, vaikimisi 4000)
scripts/run.sh           paigaldab sõltuvused (vajadusel), valideerib skeemi, käivitab serveri
scripts/validate.mjs     SDL-i valideerimine ja introspektsioon
client/example.sh        curl-näide: iga query ja mutation vähemalt korra
tests/test.sh            automaattestid
tests/graphql.test.mjs   GraphQL-spetsiifilised testid
tests/compare.mjs        REST vs GraphQL võrdlus (ühine testandmestik)
```

## Nõuded

Node.js 20+ ja npm, bash (Windowsis Git Bash), curl. IDE-d pole vaja.

## Ehitamine ja käivitamine

```
./run.sh
```

Skript paigaldab esimesel korral sõltuvused (`npm install` repo juurest), kontrollib skeemi ja käivitab
serveri aadressil `http://localhost:4000/graphql`. Muu pordi saab anda nii: `PORT=4001 ./run.sh`.
Päringuid saab saata POST-iga (`{"query", "variables"}`) või GET-iga (ainult query, mitte mutation).

## Skeemi valideerimine

```
node scripts/validate.mjs
```

Skript ehitab SDL-ist skeemi (`buildSchema`), käivitab `validateSchema` ja introspektsiooni päringu.
Introspektsioon töötab ka jooksvas serveris (`{ __schema { types { name } } }`).

## Kliendi näide

```
./client/example.sh                                  # server peab töötama
./client/example.sh http://localhost:4001/graphql    # muu aadress
```

Näide täidab iga query ja mutation'i vähemalt korra: `cards`, `card`, `spreads`, `moon`, `createReading`,
`cutDeck`, `pickCard` (3×), `reading`, `deleteReading` ning kaks veajuhtu.

Näidispäring:

```graphql
mutation {
  createReading(input: { topic: "too", question: "Kas vahetada töökohta?", seed: 42 }) {
    id status positions { label }
  }
}
```

## Testid

```
./tests/test.sh
```

1. **Skeem** valideerub ja introspektsioon töötab.
2. **GraphQL testid** (`tests/graphql.test.mjs`):
   - introspektsioon üle HTTP;
   - igal REST-i `operationId`-l on skeemis vaste;
   - vastus vastab rekursiivselt SDL-i tüüpidele (non-null, list, Int, Boolean, enum);
   - veastruktuur iga veakoodi korral;
   - skeemi valideerimise vead;
   - mutatsioon GET-iga on keelatud.
3. **REST vs GraphQL**: sama 37-sammuline stsenaarium (`../core/testing/scenario.js`) mõlema vastu.
   Vastused peavad ühtima, sh veakood, teade, väli ja HTTP staatus.

## REST → GraphQL

| REST | GraphQL |
|---|---|
| `GET /cards?arcana&suit&lang` | `query { cards(arcana, suit, lang) }` |
| `GET /cards/{id}?lang` | `query { card(id, lang) }` |
| `GET /spreads?lang` | `query { spreads(lang) }` |
| `GET /readings/{id}` | `query { reading(id) }` |
| `GET /moon?date&lang` | `query { moon(date, lang) }` |
| `POST /readings` | `mutation { createReading(input: CreateReadingInput!) }` |
| `POST /readings/{id}/cut` | `mutation { cutDeck(id, pile) }` |
| `POST /readings/{id}/picks` | `mutation { pickCard(id, index) }` |
| `DELETE /readings/{id}` | `mutation { deleteReading(id) }`, tagastab `true` |

GET-päringud on `Query` väljad ja olekut muutvad päringud `Mutation` väljad. Subscription't pole vaja,
sest REST API-s pole ühtegi push-sündmust.

## Veahaldus

Vead tulevad massiivis `errors`. Viga sisaldava välja väärtus on `data`-s `null`:

```json
{
  "errors": [{
    "message": "Ennustust \"abc\" ei leitud",
    "path": ["reading"],
    "extensions": { "code": "NOT_FOUND", "field": null, "httpStatus": 404 }
  }],
  "data": { "reading": null }
}
```

| `extensions.code` | Millal | REST |
|---|---|---|
| `VALIDATION_ERROR` | vigane sisend (äriloogika) või päring ei vasta skeemile | 400 |
| `NOT_FOUND` | kaarti või ennustust pole | 404 |
| `CONFLICT` | tegevus pole ennustuse seisus lubatud | 409 |

Kui äriloogika annab vea, on HTTP vastuse staatus 200 ja viga on massiivis `errors` (GraphQL-i tava).
Kui päring ei vasta skeemile (süntaksiviga, tundmatu väli, puuduv `Int!` argument), on staatus 400 ja
`data` puudub.

## Disainiotsused

- **Sisendid on `String`, väljundid enum'id.** Kui `topic` või `arcana` oleks sisendis enum, lükkaks
  GraphQL vigase väärtuse tagasi enda veateatega juba enne resolverit. Stringina kontrollib väärtust
  äriloogika, nii et veateade ja `field` on täpselt samad mis REST-is. Väljundis on `Arcana` ja
  `ReadingStatus` enum'id, sest seal on väärtused alati teada.
- **Juurväljad on nullable.** Ühe välja viga ei tühista kogu vastust, kui samas päringus on mitu välja.
- **`seed` on `Int` (32-bitine)**, seepärast on seemne piir ka REST-is 0–2147483647.
