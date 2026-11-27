// GraphQL-spetsiifilised testid töötava serveri vastu (GRAPHQL_URL).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  buildSchema, getIntrospectionQuery, getNamedType, GraphQLEnumType, GraphQLList, GraphQLNonNull,
  GraphQLObjectType, GraphQLScalarType, parse, TypeInfo, visit, visitWithTypeInfo,
} from "graphql";

const URL_ = process.env.GRAPHQL_URL || "http://127.0.0.1:4000/graphql";
const schema = buildSchema(readFileSync(new URL("../schema/hekta.graphql", import.meta.url), "utf8"));
const openapi = readFileSync(new URL("../../rest/openapi.yaml", import.meta.url), "utf8");

async function gql(query, variables) {
  const res = await fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) });
  return { status: res.status, body: await res.json() };
}

// Kontrollib, et vastus vastab skeemi tüüpidele: non-null väljad pole null, listid on massiivid,
// Int on täisarv, Boolean on boolean, enum on lubatud väärtus.
function assertMatchesType(value, type, path) {
  if (type instanceof GraphQLNonNull) {
    assert.notEqual(value, null, `${path} ei tohi olla null`);
    return assertMatchesType(value, type.ofType, path);
  }
  if (value === null) return;
  if (type instanceof GraphQLList) {
    assert.ok(Array.isArray(value), `${path} peab olema list`);
    return value.forEach((v, i) => assertMatchesType(v, type.ofType, `${path}[${i}]`));
  }
  if (type instanceof GraphQLEnumType) return assert.ok(type.getValue(value), `${path}: ${value} ei ole ${type.name} väärtus`);
  if (type instanceof GraphQLScalarType) {
    const checks = { Int: Number.isInteger, Float: (v) => typeof v === "number", String: (v) => typeof v === "string", ID: (v) => typeof v === "string", Boolean: (v) => typeof v === "boolean" };
    return assert.ok(checks[type.name](value), `${path}: ${JSON.stringify(value)} ei ole ${type.name}`);
  }
  if (type instanceof GraphQLObjectType) {
    assert.equal(typeof value, "object", `${path} peab olema objekt`);
    for (const [key, v] of Object.entries(value)) {
      const field = type.getFields()[key];
      assert.ok(field, `${path}.${key} pole tüübis ${type.name}`);
      assertMatchesType(v, field.type, `${path}.${key}`);
    }
  }
}

test("introspektsioon töötab üle HTTP", async () => {
  const { status, body } = await gql(getIntrospectionQuery());
  assert.equal(status, 200);
  const names = body.data.__schema.types.map((t) => t.name);
  for (const t of ["Query", "Mutation", "Card", "Reading", "Pick", "Moon", "ErrorCode"]) assert.ok(names.includes(t), t);
});

test("igal REST-i endpoint'il on vaste GraphQL-skeemis", () => {
  const mapping = {
    listCards: "Query.cards", getCard: "Query.card", listSpreads: "Query.spreads", getReading: "Query.reading",
    getMoon: "Query.moon", createReading: "Mutation.createReading", cutDeck: "Mutation.cutDeck",
    pickCard: "Mutation.pickCard", deleteReading: "Mutation.deleteReading",
  };
  const operationIds = [...openapi.matchAll(/operationId:\s*(\w+)/g)].map((m) => m[1]);
  assert.equal(operationIds.length, 9);
  for (const op of operationIds) {
    assert.ok(mapping[op], `REST ${op} vaste puudub`);
    const [typeName, field] = mapping[op].split(".");
    assert.ok(schema.getType(typeName).getFields()[field], `${mapping[op]} puudub skeemist`);
  }
});

test("vastuste struktuur vastab SDL-i tüüpidele", async () => {
  const create = await gql(`mutation { createReading(input: { topic: "too", seed: 3 }) { id } }`);
  const id = create.body.data.createReading.id;
  await gql(`mutation($id: ID!) { pickCard(id: $id, index: 1) { complete } }`, { id });

  const query = `query($id: ID!) {
    cards(arcana: "MAJOR") { id name names { et ru en } arcana number numeral suit court element astro uprightMeaning reversedMeaning }
    spreads { topic name defaultQuestion positions { index label meaning } }
    reading(id: $id) { id topic lang question status cut deckSize remaining createdAt
      positions { index label meaning } picks { position label deckIndex reversed meaning card { id arcana suit court } } }
    moon(date: "2026-12-24") { at angle illumination phase sign { index id name symbol } }
  }`;
  const { body } = await gql(query, { id });
  assert.equal(body.errors, undefined);
  assertMatchesType(body.data, schema.getQueryType(), "data");
  assert.equal(body.data.cards.length, 22);
  assert.equal(body.data.reading.status, "IN_PROGRESS");

  // Ka päringu enda väljad on skeemis olemas (graphql-js valideerib, siin topeltkontroll)
  const typeInfo = new TypeInfo(schema);
  visit(parse(query), visitWithTypeInfo(typeInfo, { Field: () => assert.ok(typeInfo.getFieldDef()) }));
  assert.ok(getNamedType(schema.getType("Reading").getFields().picks.type).name === "Pick");
});

test("NOT_FOUND: errors massiiv, data väli on null", async () => {
  const { status, body } = await gql(`{ reading(id: "olematu") { id } }`);
  assert.equal(status, 200);
  assert.deepEqual(body.data, { reading: null });
  assert.equal(body.errors.length, 1);
  assert.deepEqual(body.errors[0].path, ["reading"]);
  assert.deepEqual(body.errors[0].extensions, { code: "NOT_FOUND", field: null, httpStatus: 404 });
});

test("VALIDATION_ERROR äriloogikast: väli on märgitud", async () => {
  const { body } = await gql(`mutation { createReading(input: { topic: "loterii" }) { id } }`);
  assert.equal(body.errors[0].extensions.code, "VALIDATION_ERROR");
  assert.equal(body.errors[0].extensions.field, "topic");
  assert.equal(body.errors[0].extensions.httpStatus, 400);
});

test("CONFLICT: lõikamine pärast kaardi valimist", async () => {
  const { body: c } = await gql(`mutation { createReading(input: { topic: "muu", seed: 1 }) { id } }`);
  const id = c.data.createReading.id;
  await gql(`mutation($id: ID!) { pickCard(id: $id, index: 0) { complete } }`, { id });
  const { body } = await gql(`mutation($id: ID!) { cutDeck(id: $id, pile: 1) { id } }`, { id });
  assert.equal(body.errors[0].extensions.code, "CONFLICT");
  assert.equal(body.errors[0].extensions.httpStatus, 409);
});

test("skeemi valideerimise viga (puuduv argument) → HTTP 400 ja VALIDATION_ERROR", async () => {
  const { status, body } = await gql(`mutation { cutDeck(id: "x") { id } }`);
  assert.equal(status, 400);
  assert.equal(body.data, undefined);
  assert.equal(body.errors[0].extensions.code, "VALIDATION_ERROR");
  assert.match(body.errors[0].message, /pile/);
});

test("tundmatu väli ja süntaksiviga → VALIDATION_ERROR", async () => {
  for (const q of [`{ cards { olematu } }`, `{ cards {`]) {
    const { status, body } = await gql(q);
    assert.equal(status, 400);
    assert.equal(body.errors[0].extensions.code, "VALIDATION_ERROR");
  }
});

test("mutatsioon GET-iga on keelatud", async () => {
  const res = await fetch(`${URL_}?query=${encodeURIComponent('mutation { deleteReading(id: "x") }')}`);
  assert.equal(res.status, 405);
});
