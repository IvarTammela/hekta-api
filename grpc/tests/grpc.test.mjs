// gRPC-spetsiifilised testid töötava serveri vastu (GRPC_ADDRESS).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { grpc } from "../src/proto.js";
import { grpcClient } from "./grpc-client.mjs";

const api = grpcClient(process.env.GRPC_ADDRESS || "127.0.0.1:50051");
const openapi = readFileSync(new URL("../../rest/openapi.yaml", import.meta.url), "utf8");
after(() => api.close());

// Toores kutse ilma teisenduseta, et näha päris gRPC staatust ja metadata't
const raw = (method, request) =>
  new Promise((resolve) => api.client[method](request, (err, res) => resolve({ err, res })));

test("igal REST-i endpoint'il on vaste .proto teenuses", () => {
  const mapping = {
    listCards: "ListCards", getCard: "GetCard", listSpreads: "ListSpreads", createReading: "CreateReading",
    getReading: "GetReading", cutDeck: "CutDeck", pickCard: "PickCard", deleteReading: "DeleteReading", getMoon: "GetMoon",
  };
  const rpcs = Object.keys(api.client.constructor.service);
  const operationIds = [...openapi.matchAll(/operationId:\s*(\w+)/g)].map((m) => m[1]);
  assert.equal(operationIds.length, 9);
  for (const op of operationIds) assert.ok(rpcs.includes(mapping[op]), `${op} → ${mapping[op]} puudub`);
});

test("VALIDATION_ERROR → INVALID_ARGUMENT, metadata sisaldab koodi ja välja", async () => {
  const { err } = await raw("CreateReading", { topic: "loterii" });
  assert.equal(err.code, grpc.status.INVALID_ARGUMENT);
  assert.match(err.details, /topic/);
  assert.deepEqual(err.metadata.get("error-code"), ["VALIDATION_ERROR"]);
  assert.deepEqual(err.metadata.get("error-field"), ["topic"]);
});

test("NOT_FOUND → NOT_FOUND", async () => {
  const { err } = await raw("GetReading", { id: "olematu" });
  assert.equal(err.code, grpc.status.NOT_FOUND);
  assert.deepEqual(err.metadata.get("error-code"), ["NOT_FOUND"]);
  assert.deepEqual(err.metadata.get("error-field"), []);
});

test("CONFLICT → FAILED_PRECONDITION", async () => {
  const { res } = await raw("CreateReading", { topic: "muu", seed: 5 });
  await raw("PickCard", { id: res.id, index: 0 });
  const { err } = await raw("CutDeck", { id: res.id, pile: 0 });
  assert.equal(err.code, grpc.status.FAILED_PRECONDITION);
  assert.equal(err.details, "Pakki ei saa pärast kaartide valimist lõigata");
});

test("puuduv optional väli (pile) on viga, mitte vaikimisi 0", async () => {
  const { res } = await raw("CreateReading", { topic: "too", seed: 1 });
  const { err } = await raw("CutDeck", { id: res.id });
  assert.equal(err.code, grpc.status.INVALID_ARGUMENT);
  assert.deepEqual(err.metadata.get("error-field"), ["pile"]);
  // pile: 0 on aga lubatud väärtus
  const ok = await raw("CutDeck", { id: res.id, pile: 0 });
  assert.equal(ok.err, null);
  assert.equal(ok.res.cut, true);
});

test("protobuf tüübid: enum'id stringina, int32 ja double, suure arkaani kaardil suit puudub", async () => {
  const { res: fool } = await raw("GetCard", { id: "m00" });
  assert.equal(fool.arcana, "MAJOR");
  assert.equal(fool.suit, undefined);
  const { res: cups } = await raw("GetCard", { id: "karikad-03" });
  assert.equal(cups.suit, "karikad");
  assert.equal(cups.number, 3);

  const { res: reading } = await raw("CreateReading", { topic: "tervis", seed: 9 });
  assert.equal(reading.status, "NEW");
  assert.equal(reading.deckSize, 78);
  assert.deepEqual(reading.picks, []);

  const { res: moon } = await raw("GetMoon", { date: "2026-12-24" });
  assert.equal(typeof moon.angle, "number");
  assert.equal(moon.phase, "taiskuu");
});

test("sama seemne korral on pakk sama (deterministlik)", async () => {
  const picks = [];
  for (let i = 0; i < 2; i++) {
    const { res } = await raw("CreateReading", { topic: "too", seed: 123 });
    const { res: p } = await raw("PickCard", { id: res.id, index: 7 });
    picks.push(p.pick.card.id + (p.pick.reversed ? "R" : ""));
  }
  assert.equal(picks[0], picks[1]);
});
