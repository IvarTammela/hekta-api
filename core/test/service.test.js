import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, HektaService } from "../src/index.js";

function fixed() {
  let n = 0;
  return new HektaService({ now: () => new Date("2026-12-01T10:00:00Z"), ids: () => `r${++n}` });
}

function errorOf(fn) {
  try {
    fn();
  } catch (e) {
    assert.ok(e instanceof ApiError);
    return e;
  }
  assert.fail("viga jäi tulemata");
}

test("pakis on 78 kaarti: 22 suurt ja 4 × 14 väikest arkaani", () => {
  const s = new HektaService();
  assert.equal(s.listCards().length, 78);
  assert.equal(s.listCards({ arcana: "MAJOR" }).length, 22);
  assert.equal(s.listCards({ suit: "mundid" }).length, 14);
  assert.equal(s.listCards({ arcana: "MAJOR", suit: "mundid" }).length, 0);
});

test("kaardi nimi on valitud keeles", () => {
  const s = new HektaService();
  assert.equal(s.getCard("m00", "en").name, "The Fool");
  assert.equal(s.getCard("m00", "ru").name, "Шут");
  assert.equal(s.getCard("m00").name, "Narr");
});

test("sama seemnega on pakk sama, eri seemnega erinev", () => {
  const s = new HektaService();
  const draw = (seed) => {
    const r = s.createReading({ topic: "too", seed });
    return [0, 1, 2].map((i) => s.pickCard(r.id, i).pick.card.id).join();
  };
  assert.equal(draw(1), draw(1));
  assert.notEqual(draw(1), draw(2));
});

test("ennustuse käik: NEW → IN_PROGRESS → COMPLETE", () => {
  const s = fixed();
  const r = s.createReading({ topic: "too", seed: 1 });
  assert.deepEqual([r.id, r.status, r.remaining, r.createdAt], ["r1", "NEW", 78, "2026-12-01T10:00:00.000Z"]);
  assert.equal(s.cutDeck("r1", 2).cut, true);
  assert.equal(s.pickCard("r1", 5).complete, false);
  assert.equal(s.getReading("r1").status, "IN_PROGRESS");
  s.pickCard("r1", 6);
  const last = s.pickCard("r1", 7);
  assert.equal(last.complete, true);
  assert.equal(last.pick.label, "Kuhu see viib");
  assert.deepEqual([s.getReading("r1").status, s.getReading("r1").remaining], ["COMPLETE", 75]);
});

test("lõikamine tõstab valitud hunniku peale", () => {
  const s = fixed();
  s.createReading({ topic: "muu", seed: 3 });
  s.createReading({ topic: "muu", seed: 3 });
  s.cutDeck("r2", 1); // hunnik 1 algab kohalt 26
  assert.equal(s.pickCard("r2", 0).pick.card.id, s.pickCard("r1", 26).pick.card.id);
});

test("küsimus: tühikud eemaldatakse, tühja korral vaikeküsimus, üle 300 märgi viga", () => {
  const s = new HektaService();
  assert.equal(s.createReading({ topic: "too", question: "  Kas?  " }).question, "Kas?");
  assert.equal(s.createReading({ topic: "too", lang: "en", question: "   " }).question, "What do I need to know about my work and career right now?");
  assert.equal(errorOf(() => s.createReading({ topic: "too", question: "x".repeat(301) })).field, "question");
});

test("vead: VALIDATION_ERROR, NOT_FOUND, CONFLICT", () => {
  const s = fixed();
  assert.equal(errorOf(() => s.createReading({ topic: "loterii" })).code, "VALIDATION_ERROR");
  assert.equal(errorOf(() => s.createReading({ topic: "too", seed: 1.5 })).field, "seed");
  assert.equal(errorOf(() => s.getReading("puudub")).code, "NOT_FOUND");
  s.createReading({ topic: "too" });
  assert.equal(errorOf(() => s.cutDeck("r1", "1")).code, "VALIDATION_ERROR"); // string pole täisarv
  s.pickCard("r1", 0);
  assert.equal(errorOf(() => s.pickCard("r1", 0)).code, "CONFLICT");
  assert.equal(errorOf(() => s.cutDeck("r1", 0)).code, "CONFLICT");
  assert.equal(errorOf(() => s.listCards({ lang: "de" })).field, "lang");
});

test("kuu: täiskuu 24.12.2026, vigased kuupäevad annavad vea", () => {
  const s = new HektaService();
  const moon = s.moon({ date: "2026-12-24" });
  assert.equal(moon.phase, "taiskuu");
  assert.equal(moon.at, "2026-12-24T12:00:00.000Z");
  assert.equal(s.moon({ date: "2026-12-24T12:00:00+02:00" }).at, "2026-12-24T10:00:00.000Z");
  for (const date of ["2026-02-31", "2026-13-01", "eile", "1800-01-01", "2026-12-24T25:00:00Z", "2026-12-24T10:00"]) {
    assert.equal(errorOf(() => s.moon({ date })).field, "date", date);
  }
});
