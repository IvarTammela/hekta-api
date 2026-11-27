// SOAP-spetsiifilised testid töötava serveri vastu (SOAP_URL): WSDL, toores XML ja Fault'i struktuur.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { soapClient } from "./soap-client.mjs";

const URL_ = process.env.SOAP_URL || "http://127.0.0.1:8000/soap";
const openapi = readFileSync(new URL("../../rest/openapi.yaml", import.meta.url), "utf8");
let api;
before(async () => { api = await soapClient(URL_); });

// Toores SOAP 1.1 päring, et kontrollida XML-i ennast (mitte kliendi teisendust)
async function envelope(operation, inner) {
  const res = await fetch(URL_, {
    method: "POST",
    headers: { "Content-Type": "text/xml; charset=utf-8", SOAPAction: `"urn:hekta:api:v1#${operation}"` },
    body: `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:h="urn:hekta:api:v1"><soap:Body><h:${operation}Request>${inner}</h:${operation}Request></soap:Body></soap:Envelope>`,
  });
  return { status: res.status, xml: await res.text() };
}
const tag = (xml, name) => xml.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1];

test("WSDL on saadaval aadressil ?wsdl", async () => {
  const res = await fetch(`${URL_}?wsdl`);
  assert.equal(res.status, 200);
  const xml = await res.text();
  assert.match(xml, /<definitions name="HektaService"/);
  assert.match(xml, /<soap:binding style="document"/);
});

test("igal REST-i endpoint'il on vaste WSDL-i operatsioonides", () => {
  const mapping = {
    listCards: "ListCards", getCard: "GetCard", listSpreads: "ListSpreads", createReading: "CreateReading",
    getReading: "GetReading", cutDeck: "CutDeck", pickCard: "PickCard", deleteReading: "DeleteReading", getMoon: "GetMoon",
  };
  const ops = Object.keys(api.client.describe().HektaService.HektaPort);
  const operationIds = [...openapi.matchAll(/operationId:\s*(\w+)/g)].map((m) => m[1]);
  assert.equal(operationIds.length, 9);
  for (const op of operationIds) assert.ok(ops.includes(mapping[op]), `${op} → ${mapping[op]} puudub`);
});

test("vastuse XML järgib XSD-d: elemendid nimeruumis, valikuline <suit> puudub suurel arkaanil", async () => {
  const { status, xml } = await envelope("GetCard", "<h:id>m00</h:id><h:lang>en</h:lang>");
  assert.equal(status, 200);
  assert.match(xml, /<GetCardResponse xmlns="urn:hekta:api:v1"><card><id>m00<\/id><name>The Fool<\/name>/);
  assert.equal(tag(xml, "arcana"), "MAJOR");
  assert.equal(tag(xml, "number"), "0");
  assert.equal(tag(xml, "court"), "false");
  assert.doesNotMatch(xml, /<suit>/);
});

test("listid on konteineri sees korduvad elemendid", async () => {
  const { xml } = await envelope("CreateReading", "<h:topic>too</h:topic><h:seed>42</h:seed>");
  assert.match(xml, /<positions><position><index>0<\/index>.*<\/position><position><index>1<\/index>/);
  assert.match(xml, /<picks\s*\/>|<picks><\/picks>/);
});

test("VALIDATION_ERROR → soap:Fault (HTTP 500, faultcode soap:Client, detail/HektaFault)", async () => {
  const { status, xml } = await envelope("CreateReading", "<h:topic>loterii</h:topic>");
  assert.equal(status, 500);
  assert.match(xml, /<soap:Fault>/);
  assert.equal(tag(xml, "faultcode"), "soap:Client");
  assert.match(xml, /<detail><HektaFault xmlns="urn:hekta:api:v1"><code>VALIDATION_ERROR<\/code>/);
  assert.equal(tag(xml, "field"), "topic");
  assert.equal(tag(xml, "httpStatus"), "400");
});

test("NOT_FOUND ja CONFLICT Fault'id", async () => {
  const notFound = await api.getReading({ id: "olematu" });
  assert.deepEqual([notFound.error.code, notFound.status], ["NOT_FOUND", 404]);

  const created = await api.createReading({ topic: "muu", seed: 2 });
  await api.pickCard({ id: created.data.id, index: 0 });
  const conflict = await api.cutDeck({ id: created.data.id, pile: 0 });
  assert.deepEqual([conflict.error.code, conflict.status], ["CONFLICT", 409]);
  assert.equal(conflict.fault.faultcode, "soap:Client");
});

test("puuduv valikuline element (pile) annab sama vea mis REST", async () => {
  const created = await api.createReading({ topic: "too", seed: 1 });
  const { status, xml } = await envelope("CutDeck", `<h:id>${created.data.id}</h:id>`);
  assert.equal(status, 500);
  assert.equal(tag(xml, "field"), "pile");
});

test("klient saab WSDL-i tüüpide järgi õiged JS tüübid (xs:int, xs:boolean, xs:double)", async () => {
  const { data: reading } = await api.createReading({ topic: "tervis", seed: 9 });
  assert.equal(reading.deckSize, 78);
  assert.equal(reading.cut, false);
  const { data: result } = await api.pickCard({ id: reading.id, index: 5 });
  assert.equal(typeof result.pick.deckIndex, "number");
  assert.equal(typeof result.pick.reversed, "boolean");
  const { data: moon } = await api.moon({ date: "2026-12-24" });
  assert.equal(typeof moon.angle, "number");
});
