# Hekta API gRPC-kloon

Siin on REST API ([`../rest`](../rest/)) täpselt sama funktsionaalsus gRPC-teenusena. Liides on kirjeldatud
failis [`proto/hekta.proto`](proto/hekta.proto) (proto3) ja server on Node.js-is (`@grpc/grpc-js` +
`@grpc/proto-loader`). RPC-d kutsuvad sama äriloogikat (`@hekta/core`) mis REST.

## Struktuur

```
proto/hekta.proto        teenus hekta.v1.HektaService: 9 RPC-d, päringu- ja vastusesõnumid, enum'id
src/proto.js             .proto laadimine
src/app.js               RPC teostus, vigade teisendus gRPC staatuseks
src/server.js            käivitus (PORT, vaikimisi 50051)
scripts/run.sh           paigaldab sõltuvused (vajadusel), valideerib proto, käivitab serveri
scripts/validate.mjs     proto parsimine ja tüüpide lahendamine (protobufjs)
client/example.mjs       kliendi näide: iga RPC vähemalt korra
tests/test.sh            automaattestid
tests/grpc.test.mjs      gRPC-spetsiifilised testid
tests/grpc-client.mjs    klient, mis teisendab vastuse REST-i kujule (võrdluse jaoks)
tests/compare.mjs        REST vs gRPC võrdlus (ühine testandmestik)
```

## Nõuded

Node.js 20+ ja npm, bash (Windowsis Git Bash). IDE-d ega `protoc`-i pole vaja, sest proto laaditakse
dünaamiliselt.

## Ehitamine ja käivitamine

```
./run.sh                 # localhost:50051  (muu port: PORT=50052 ./run.sh)
```

Kui Windowsis tuleb viga `listen EACCES: permission denied 0.0.0.0:<port>`, on port Hyper-V/WSL-i
reserveeritud vahemikus. Vali teine port (`PORT=50080 ./run.sh`). Reserveeritud vahemikud näitab käsk
`netsh int ipv4 show excludedportrange protocol=tcp`. `tests/test.sh` valib pordi ise, seega teda see ei mõjuta.

## Kliendi näide

```
node client/example.mjs                    # server peab töötama
node client/example.mjs localhost:50052    # muu aadress
```

Näide kutsub kõiki 9 RPC-d (`PickCard` 3×) ja kahte veajuhtu ning trükib iga vastuse või vea
(staatus, `details` ja metadata).

Kui `grpcurl` on paigaldatud, töötab ka see:

```
grpcurl -plaintext -import-path proto -proto hekta.proto -d '{"id":"m00","lang":"en"}' localhost:50051 hekta.v1.HektaService/GetCard
```

## Testid

```
./tests/test.sh
```

1. **Proto** parsib ja kõik tüübid lahenduvad.
2. **gRPC testid** (`tests/grpc.test.mjs`):
   - igal REST-i `operationId`-l on RPC vaste;
   - veakoodid teisenduvad õigeks gRPC staatuseks koos metadata'ga;
   - puuduv `optional` väli annab vea, mitte vaikeväärtuse 0;
   - protobuf-tüübid (enum, int32, double, puuduv `suit`);
   - sama seemnega on tulemus deterministlik.
3. **REST vs gRPC**: sama 37-sammuline stsenaarium (`../core/testing/scenario.js`) mõlema vastu.
   Testi klient teisendab gRPC vastuse REST-i kujule (puuduv optional → `null`, staatus → HTTP vaste) ja
   vastused peavad ühtima.

## REST → gRPC

| REST | RPC | Päring → vastus |
|---|---|---|
| `GET /cards` | `ListCards` | `ListCardsRequest` → `ListCardsResponse { repeated Card cards }` |
| `GET /cards/{id}` | `GetCard` | `GetCardRequest` → `Card` |
| `GET /spreads` | `ListSpreads` | `ListSpreadsRequest` → `ListSpreadsResponse` |
| `POST /readings` | `CreateReading` | `CreateReadingRequest` → `Reading` |
| `GET /readings/{id}` | `GetReading` | `GetReadingRequest` → `Reading` |
| `POST /readings/{id}/cut` | `CutDeck` | `CutDeckRequest` → `Reading` |
| `POST /readings/{id}/picks` | `PickCard` | `PickCardRequest` → `PickResult` |
| `DELETE /readings/{id}` | `DeleteReading` | `DeleteReadingRequest` → `DeleteReadingResponse { bool deleted }` |
| `GET /moon` | `GetMoon` | `GetMoonRequest` → `Moon` |

Proto väljanimed on `snake_case` kujul (`deck_index`, `created_at`). Node-i klient näeb neid
`camelCase` kujul (`deckIndex`) nagu REST-is.

## Veahaldus

| `core` viga | gRPC staatus | REST |
|---|---|---|
| `VALIDATION_ERROR` | `INVALID_ARGUMENT` (3) | 400 |
| `NOT_FOUND` | `NOT_FOUND` (5) | 404 |
| `CONFLICT` | `FAILED_PRECONDITION` (9) | 409 |

Staatuse `details` väljal on sama veateade mis REST-i `error.message`. Trailing metadata sisaldab
`error-code` (sama kood mis REST-is) ja `error-field` (vigane väli, kui see on teada).

## Disainiotsused

- **`optional` väljad päringutes.** proto3-s on puuduv `int32` vaikimisi 0. Ilma `optional`-ita oleks
  puuduv `pile` sama mis `pile: 0` ja server lõikaks vaikselt pakki, kuigi REST annaks vea 400.
  `optional` lubab puudumist eristada, nii et viga on sama mis REST-is.
- **`topic`, `lang`, `arcana`, `suit` on päringus `string`.** Väärtust kontrollib äriloogika, et
  veateade oleks sama mis REST-is. Vastuses on `Arcana` ja `ReadingStatus` enum'id.
- **`created_at` on ISO 8601 string**, mitte `google.protobuf.Timestamp`. Nii on väärtus baidi pealt
  sama mis REST-is ja võrdlustest saab seda otse kontrollida.
- **`FAILED_PRECONDITION`, mitte `ALREADY_EXISTS` ega `ABORTED`.** gRPC juhendi järgi tähendab see, et
  süsteem pole tegevuseks sobivas seisus (pakk on juba lõigatud või kaardid valitud) ja kordamine sama
  sisendiga ei aita.
