# Hekta API WSDL + SOAP-kloon

Siin on REST API ([`../rest`](../rest/)) täpselt sama funktsionaalsus SOAP 1.1 teenusena. Leping on failis
[`wsdl/hekta.wsdl`](wsdl/hekta.wsdl) (document/literal wrapped, XSD tüübid) ja server on Node.js-is
(`node-soap` + `node:http`). Operatsioonid kutsuvad sama äriloogikat (`@hekta/core`) mis REST.

## Struktuur

```
wsdl/hekta.wsdl          types (XSD), messages, portType, binding (document/literal), service
src/app.js               SOAP operatsioonid, vigade teisendus soap:Fault'iks
src/server.js            käivitus (PORT, vaikimisi 8000)
scripts/run.sh           paigaldab sõltuvused (vajadusel), valideerib WSDL-i, käivitab serveri
scripts/validate.mjs     WSDL-i parsimine (node-soap): tüübid, operatsioonid, binding
client/example.mjs       kliendi näide (node-soap, loeb WSDL-i): iga operatsioon vähemalt korra
client/get-card.xml      toores SOAP-ümbrik curl'i jaoks
tests/test.sh            automaattestid
tests/soap.test.mjs      SOAP-spetsiifilised testid
tests/soap-client.mjs    klient, mis teisendab vastuse REST-i kujule (võrdluse jaoks)
tests/compare.mjs        REST vs SOAP võrdlus (ühine testandmestik)
```

## Nõuded

Node.js 20+ ja npm, bash (Windowsis Git Bash), curl. IDE-d pole vaja.

## Ehitamine ja käivitamine

```
./run.sh                 # http://localhost:8000/soap   (muu port: PORT=8001 ./run.sh)
```

WSDL on saadaval aadressil `http://localhost:8000/soap?wsdl`, nii et seda saab avada ka SoapUI-s või
mõnes teises SOAP-tööriistas.

## Kliendi näide

```
node client/example.mjs                         # server peab töötama
node client/example.mjs http://localhost:8001/soap
```

Toores XML curl'iga:

```
curl -X POST http://localhost:8000/soap -H 'Content-Type: text/xml; charset=utf-8' \
     -H 'SOAPAction: "urn:hekta:api:v1#GetCard"' -d @client/get-card.xml
```

## Testid

```
./tests/test.sh
```

1. **WSDL** parsib ja igal `portType` operatsioonil on `binding`.
2. **SOAP testid** (`tests/soap.test.mjs`):
   - WSDL on saadaval aadressil `?wsdl`;
   - igal REST-i `operationId`-l on operatsioon;
   - toores vastuse-XML järgib XSD-d (nimeruum, elementide järjekord, puuduv valikuline `<suit>`, listid konteineris);
   - Fault'i struktuur (HTTP 500, `soap:Client`, `detail/HektaFault`);
   - puuduv valikuline element annab sama vea mis REST;
   - WSDL-i tüüpide järgi saab klient õiged JS tüübid.
3. **REST vs SOAP**: sama 37-sammuline stsenaarium (`../core/testing/scenario.js`) mõlema vastu.
   Testi klient teisendab XML-i REST-i kujule (konteinerid → massiivid, puuduv element → `null`) ja
   vastused peavad ühtima.

## REST → SOAP

| REST | Operatsioon (SOAPAction `urn:hekta:api:v1#…`) | Vastuse sisu |
|---|---|---|
| `GET /cards` | `ListCards` | `<card>` korduvana |
| `GET /cards/{id}` | `GetCard` | `<card>` |
| `GET /spreads` | `ListSpreads` | `<spread>` korduvana |
| `POST /readings` | `CreateReading` | `<reading>` |
| `GET /readings/{id}` | `GetReading` | `<reading>` |
| `POST /readings/{id}/cut` | `CutDeck` | `<reading>` |
| `POST /readings/{id}/picks` | `PickCard` | `<pick>`, `<complete>` |
| `DELETE /readings/{id}` | `DeleteReading` | `<deleted>true</deleted>` |
| `GET /moon` | `GetMoon` | `<moon>` |

Iga operatsiooni sisend on `<Operatsioon>Request` element ja väljund `<Operatsioon>Response`
(document/literal wrapped). Ennustuse listid on konteineris: `<positions><position/>…</positions>` ja
`<picks><pick/>…</picks>`.

## Veahaldus

Vead on SOAP 1.1 `soap:Fault`, HTTP staatus on 500 (SOAP 1.1 nõue):

```xml
<soap:Fault>
  <faultcode>soap:Client</faultcode>
  <faultstring>Väli "topic" peab olema üks järgmistest: …</faultstring>
  <detail>
    <HektaFault xmlns="urn:hekta:api:v1">
      <code>VALIDATION_ERROR</code>
      <message>Väli "topic" peab olema üks järgmistest: …</message>
      <field>topic</field>
      <httpStatus>400</httpStatus>
    </HektaFault>
  </detail>
</soap:Fault>
```

| `detail/HektaFault/code` | REST |
|---|---|
| `VALIDATION_ERROR` | 400 |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |

Kõik kolm on kliendi vead (`soap:Client`). Ootamatu serveriviga annab `soap:Server`.
`HektaFault` on WSDL-is kirjeldatud iga operatsiooni `<fault>` elemendina.

## Disainiotsused

- **document/literal wrapped**, mitte rpc/encoded. Seda soovitab WS-I Basic Profile ja kogu sõnumi saab
  XSD-ga kontrollida.
- **Sisendelemendid on `minOccurs="0"` ja `topic`/`lang`/`arcana`/`suit` on `xs:string`.** Kohustuslikkust
  ja lubatud väärtusi kontrollib äriloogika, nii et veateade on sama mis REST-is.
  Vastuses on `Arcana` ja `ReadingStatus` XSD enumeration'id.
- **`null` puudub XML-is**, seepärast on `suit` ja `astro` `minOccurs="0"`. Suure arkaani kaardil neid
  elemente pole, REST-is on samal kohal `null`.
- **REST-i staatus on Fault'i detail'is (`httpStatus`)**, sest SOAP 1.1 Fault'i HTTP staatus on alati 500.
