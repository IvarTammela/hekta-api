# Hekta REST API (lähtepunkt)

See on REST-stiilis API, millest on tehtud GraphQL-, gRPC- ja SOAP-kloonid. Spetsifikatsioon on failis
[`openapi.yaml`](openapi.yaml) (OpenAPI 3.1). Töötav server serveerib seda ka aadressil `/api/v1/openapi.yaml`.

## Käivitamine

```
./run.sh                 # http://localhost:3000/api/v1  (muu port: PORT=3001 ./run.sh)
```

Ilma bashita: repo juurest `npm install`, seejärel `node rest/src/server.js`.

## Kliendi näide

```
./client/example.sh      # kutsub iga endpoint'i, sh kaks veajuhtu
```

## Endpoint'id

| Meetod | Tee | Kirjeldus | Edu | Vead |
|---|---|---|---|---|
| GET | `/cards?arcana&suit&lang` | kaardipakk, soovi korral filtreeritud | 200 | 400 |
| GET | `/cards/{id}?lang` | üks kaart | 200 | 400, 404 |
| GET | `/spreads?lang` | teemad ja laotuste positsioonid | 200 | 400 |
| POST | `/readings` | alusta ennustust `{topic, lang?, question?, seed?}` | 201 + `Location` | 400 |
| GET | `/readings/{id}` | ennustuse seis | 200 | 404 |
| POST | `/readings/{id}/cut` | lõika pakk `{pile: 0–2}` | 200 | 400, 404, 409 |
| POST | `/readings/{id}/picks` | vali kaart `{index: 0–77}` | 201 | 400, 404, 409 |
| DELETE | `/readings/{id}` | kustuta ennustus | 204 | 404 |
| GET | `/moon?date&lang` | Kuu faas ja tähtkuju | 200 | 400 |

Kõik vead on kujul:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Väli \"pile\" peab olema täisarv vahemikus 0–2", "field": "pile" } }
```

## Ärireeglid

- Laotuses on 3 kaarti. Kui kõik on valitud, muutub `status` väärtuseks `COMPLETE` ja järgmine valik annab vea 409.
- Sama kaarti (pakis sama `index`) ei saa valida kaks korda (409).
- Pakki saab lõigata ainult enne esimest valikut (409).
- Küsimuse pikkus on kuni 300 märki ja algus- ning lõputühikud eemaldatakse. Tühja küsimuse korral kasutatakse teema vaikeküsimust.
- Sama `seed` väärtusega on pakk alati sama. Ilma selleta kasutatakse krüptograafilist juhuslikkust.

## Testid

```
npm test                 # repo juurest: äriloogika ja HTTP testid
```
