import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.js";

let server;
let base;
before(async () => {
  server = createApp();
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function req(method, path, body, raw) {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: raw ?? (body && JSON.stringify(body)),
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
}

test("GET /api/v1/cards ja filtrid", async () => {
  assert.equal((await req("GET", "/api/v1/cards")).body.length, 78);
  assert.equal((await req("GET", "/api/v1/cards?arcana=MINOR&suit=sauad")).body.length, 14);
  const bad = await req("GET", "/api/v1/cards?suit=kivid");
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.error), ["code", "message", "field"]);
});

test("POST /api/v1/readings → 201 ja Location päis", async () => {
  const res = await req("POST", "/api/v1/readings", { topic: "too", seed: 1 });
  assert.equal(res.status, 201);
  assert.equal(res.headers.get("location"), `/api/v1/readings/${res.body.id}`);
  assert.equal((await req("GET", res.headers.get("location"))).body.id, res.body.id);
});

test("terve käik: lõika, vali 3 kaarti, kustuta (204), siis 404", async () => {
  const { body: r } = await req("POST", "/api/v1/readings", { topic: "perekond", seed: 5 });
  assert.equal((await req("POST", `/api/v1/readings/${r.id}/cut`, { pile: 2 })).status, 200);
  for (const index of [1, 2, 3]) {
    assert.equal((await req("POST", `/api/v1/readings/${r.id}/picks`, { index })).status, 201);
  }
  assert.equal((await req("POST", `/api/v1/readings/${r.id}/picks`, { index: 4 })).status, 409);
  assert.equal((await req("DELETE", `/api/v1/readings/${r.id}`)).status, 204);
  assert.equal((await req("GET", `/api/v1/readings/${r.id}`)).status, 404);
});

test("vigane JSON, massiiv või tundmatu aadress", async () => {
  assert.equal((await req("POST", "/api/v1/readings", null, "{katki")).status, 400);
  assert.equal((await req("POST", "/api/v1/readings", null, "[1]")).status, 400);
  assert.equal((await req("GET", "/api/v1/olematu")).status, 404);
  assert.equal((await req("PUT", "/api/v1/cards")).status, 404);
});

test("GET /api/v1/moon ja OpenAPI spekk", async () => {
  const moon = await req("GET", "/api/v1/moon?date=2026-12-24&lang=en");
  assert.equal(moon.body.sign.name, "Cancer");
  const spec = await fetch(`${base}/api/v1/openapi.yaml`);
  assert.match(await spec.text(), /^openapi: 3\.1\.0/);
});
