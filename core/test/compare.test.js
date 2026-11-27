// Võrdlustesti enesekontroll: erinev vastus peab andma FAIL-i (muidu ei tõestaks võrdlus midagi).
import assert from "node:assert/strict";
import { test } from "node:test";
import { HektaService, HTTP_STATUS } from "../src/index.js";
import { runComparison } from "../testing/compare.js";
import { SCENARIO } from "../testing/scenario.js";

// Otse teenust kutsuv "klient" REST-i tagastuskujuga ({ data } või { error, status })
function directClient(tamper = (_op, r) => r) {
  const s = new HektaService();
  const wrap = (op, fn) => (args) => {
    try {
      return tamper(op, { data: fn(args) });
    } catch (e) {
      return tamper(op, { error: e.toJSON(), status: HTTP_STATUS[e.code] });
    }
  };
  return {
    listCards: wrap("listCards", (a) => s.listCards(a)),
    getCard: wrap("getCard", (a) => s.getCard(a.id, a.lang)),
    listSpreads: wrap("listSpreads", (a) => s.listSpreads(a.lang)),
    createReading: wrap("createReading", (a) => s.createReading(a)),
    getReading: wrap("getReading", (a) => s.getReading(a.id)),
    cutDeck: wrap("cutDeck", (a) => s.cutDeck(a.id, a.pile)),
    pickCard: wrap("pickCard", (a) => s.pickCard(a.id, a.index)),
    deleteReading: wrap("deleteReading", (a) => s.deleteReading(a.id)),
    moon: wrap("moon", (a) => s.moon(a)),
  };
}

async function quiet(fn) {
  const log = console.log;
  console.log = () => {};
  try {
    return await fn();
  } finally {
    console.log = log;
  }
}

test("kaks sõltumatut serverit annavad identse tulemuse (ID ja aeg normaliseeritakse)", async () => {
  assert.equal(await quiet(() => runComparison(directClient(), directClient(), "otse")), true);
});

test("erinev väärtus, veakood või HTTP staatus annab FAIL-i", async () => {
  const tampers = [
    (op, r) => (op === "getCard" && r.data ? { data: { ...r.data, name: "Muudetud" } } : r),
    (op, r) => (op === "moon" && r.error ? { ...r, error: { ...r.error, code: "NOT_FOUND" } } : r),
    (op, r) => (op === "pickCard" && r.error ? { ...r, status: 400 } : r),
  ];
  for (const tamper of tampers) {
    assert.equal(await quiet(() => runComparison(directClient(), directClient(tamper), "muudetud")), false);
  }
});

test("stsenaarium katab kõik 9 operatsiooni", () => {
  const ops = ["listCards", "getCard", "listSpreads", "createReading", "getReading", "cutDeck", "pickCard", "deleteReading", "moon"];
  for (const op of ops) assert.ok(SCENARIO.some((s) => s.op === op), op);
});
