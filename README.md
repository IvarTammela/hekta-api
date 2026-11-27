# Hekta API: REST ja selle GraphQL-, gRPC- ja SOAP-kloonid

Grupp TAK25, aine Veebiteenused (ÕV4). Siin repos on neli teenust, mis pakuvad **sama funktsionaalsust**:

| Kaust | Protokoll | Skeem | Port | Kriidi ülesanne |
|---|---|---|---|---|
| [`rest/`](rest/) | REST (JSON) | [`openapi.yaml`](rest/openapi.yaml) | 3000 | lähtepunkt |
| [`graphql/`](graphql/) | GraphQL | [`schema/hekta.graphql`](graphql/schema/hekta.graphql) | 4000 | GraphQL-klooni loomine |
| [`grpc/`](grpc/) | gRPC | [`proto/hekta.proto`](grpc/proto/hekta.proto) | 50051 | gRPC-klooni loomine |
| [`soap/`](soap/) | SOAP 1.1 | [`wsdl/hekta.wsdl`](soap/wsdl/hekta.wsdl) | 8000 | WSDL + SOAP klooni loomine |

## Teema: Hekta

Hekta on AI-ennustaja, kes teeb taro kaartidega ennustusi. Selles API-s on ennustuse
**deterministlik osa** Hekta päris koodist: 78 kaardiga pakk (nimed eesti, vene ja inglise keeles,
tähendused, astroloogilised vasted), teemapõhised laotused, ennustuse käik (segamine, lõikamine,
kaartide valimine) ja Kuu faas (`astronomy-engine`). AI-tõlgendus, kasutajakontod ja maksed jäid välja.

| REST | GraphQL | gRPC | SOAP |
|---|---|---|---|
| `GET /cards` | `Query.cards` | `ListCards` | `ListCards` |
| `GET /cards/{id}` | `Query.card` | `GetCard` | `GetCard` |
| `GET /spreads` | `Query.spreads` | `ListSpreads` | `ListSpreads` |
| `POST /readings` | `Mutation.createReading` | `CreateReading` | `CreateReading` |
| `GET /readings/{id}` | `Query.reading` | `GetReading` | `GetReading` |
| `POST /readings/{id}/cut` | `Mutation.cutDeck` | `CutDeck` | `CutDeck` |
| `POST /readings/{id}/picks` | `Mutation.pickCard` | `PickCard` | `PickCard` |
| `DELETE /readings/{id}` | `Mutation.deleteReading` | `DeleteReading` | `DeleteReading` |
| `GET /moon` | `Query.moon` | `GetMoon` | `GetMoon` |

## Nõuded

- **Node.js 20 või uuem** (`node -v`) ja npm
- **bash**: Linuxis ja macOS-is olemas, Windowsis Git Bash
- curl (kliendinäidete jaoks)
- Docker on valikuline

## Kiirkäivitus

Iga kaust käivitub ühe käsuga. Esimesel korral paigaldab skript ka sõltuvused.

```
cd graphql && ./run.sh          # või rest / grpc / soap
```

Kõik neli korraga Dockeriga:

```
docker compose up --build
```

Kui Windowsis ei vasta Dockeri konteiner aadressil `localhost`, kasuta `127.0.0.1`. Näiteks:
`./client/example.sh http://127.0.0.1:4000/graphql`.

## Testid

```
npm install                       # üks kord, repo juurest
npm test                          # ühise äriloogika ja REST-i testid (16)
cd graphql && ./tests/test.sh     # GraphQL: skeem + omatestid + REST vs GraphQL
cd grpc    && ./tests/test.sh     # gRPC:    proto + omatestid + REST vs gRPC
cd soap    && ./tests/test.sh     # SOAP:    WSDL + omatestid + REST vs SOAP
```

Iga `tests/test.sh` käivitab REST-serveri ja klooni vabadel portidel ning läbib nende vastu ühise
testandmestiku ([`core/testing/scenario.js`](core/testing/scenario.js), 37 sammu). Iga REST-i endpoint
on seal nii õnnestumise kui ka vea juhuga. Mõlema serveri vastused peavad olema identsed (andmed, veakood,
veateade, vigane väli, HTTP staatus). Erineda tohivad ainult serveri loodud ennustuse ID ja loomise aeg.

Ennustuse loomisel saab anda `seed` väärtuse. Sama seemne korral on segatud pakk alati sama, mistõttu
saab kaarte võrrelda üksühele. Ilma seemneta kasutatakse krüptograafilist juhuslikkust nagu Hektas.

## Arhitektuur

```
core/      äriloogika (HektaService), veamudel, kaardipakk, laotused, Kuu
           testing/: ühine stsenaarium, REST-klient ja võrdlusloogika
rest/      HTTP + JSON kiht        ─┐
graphql/   graphql-js resolverid    ├─ kõik kutsuvad sama HektaService'i
grpc/      @grpc/grpc-js teenus     │
soap/      node-soap teenus        ─┘
```

Protokollikihid ei sisalda äriloogikat. Need ainult teisendavad päringu teenuse kutseks ning vastuse ja vea
oma protokolli kujule. Seetõttu käituvad kõik neli teenust loogiliselt ühtemoodi ja veateated on samad.

### Veahaldus

| `core` viga | REST | GraphQL (`extensions.code`) | gRPC staatus | SOAP |
|---|---|---|---|---|
| `VALIDATION_ERROR` | 400 | `VALIDATION_ERROR`, `httpStatus: 400` | `INVALID_ARGUMENT` | Fault `soap:Client`, detail `code` |
| `NOT_FOUND` | 404 | `NOT_FOUND`, `httpStatus: 404` | `NOT_FOUND` | Fault `soap:Client` |
| `CONFLICT` | 409 | `CONFLICT`, `httpStatus: 409` | `FAILED_PRECONDITION` | Fault `soap:Client` |

Igas protokollis on kaasas sama veateade ja vigase välja nimi (`field`).

Andmed hoitakse mälus nagu Hekta enda serveris, nii et pärast taaskäivitust on ennustused kadunud.
