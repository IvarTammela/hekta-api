// Hekta GraphQL server: graphql-js + node:http. Resolverid kutsuvad sama HektaService'i mis REST.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { ApiError, ErrorCode, HTTP_STATUS, HektaService } from "@hekta/core";
import { buildSchema, graphql } from "graphql";

export const SDL = readFileSync(new URL("../schema/hekta.graphql", import.meta.url), "utf8");
export const schema = buildSchema(SDL);
const MAX_BODY = 64 * 1024;

export function createRoot(service) {
  return {
    // Query
    cards: ({ arcana, suit, lang }) => service.listCards({ arcana, suit, lang }),
    card: ({ id, lang }) => service.getCard(id, lang),
    spreads: ({ lang }) => service.listSpreads(lang),
    reading: ({ id }) => service.getReading(id),
    moon: ({ date, lang }) => service.moon({ date, lang }),
    // Mutation
    createReading: ({ input }) => service.createReading(input),
    cutDeck: ({ id, pile }) => service.cutDeck(id, pile),
    pickCard: ({ id, index }) => service.pickCard(id, index),
    deleteReading: ({ id }) => service.deleteReading(id),
  };
}

// Äriloogika vead → extensions sama koodiga mis REST-is. Skeemi valideerimise vead (puuduv kohustuslik
// argument, vale tüüp, tundmatu väli) on samuti VALIDATION_ERROR, sest REST annaks samal juhul 400.
export function formatError(err) {
  const original = err.originalError;
  if (original instanceof ApiError) {
    return { message: original.message, path: err.path, extensions: { code: original.code, field: original.field, httpStatus: HTTP_STATUS[original.code] } };
  }
  if (!original) {
    return { message: err.message, locations: err.locations, path: err.path, extensions: { code: ErrorCode.VALIDATION_ERROR, field: null, httpStatus: 400 } };
  }
  console.error(original);
  return { message: "Serveri sisemine viga", path: err.path, extensions: { code: "INTERNAL", field: null, httpStatus: 500 } };
}

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" }).end(JSON.stringify(body));
}

const requestError = (message) => ({ errors: [{ message, extensions: { code: ErrorCode.VALIDATION_ERROR, field: null, httpStatus: 400 } }] });

async function readRequest(req, url) {
  if (req.method === "GET") {
    const variables = url.searchParams.get("variables");
    return { query: url.searchParams.get("query"), variables: variables ? JSON.parse(variables) : undefined, operationName: url.searchParams.get("operationName") };
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new Error("Päringu sisu on liiga suur");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export function createApp({ service = new HektaService() } = {}) {
  const rootValue = createRoot(service);

  return createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (req.method === "GET" && url.pathname === "/health") return send(res, 200, { status: "ok" });
    if (url.pathname !== "/graphql") return send(res, 404, requestError(`Aadressi ${url.pathname} ei ole; kasuta /graphql`));
    if (req.method !== "GET" && req.method !== "POST") return send(res, 405, requestError("Lubatud on GET ja POST"));

    let body;
    try {
      body = await readRequest(req, url);
    } catch (err) {
      return send(res, 400, requestError(err instanceof SyntaxError ? "Päringu sisu ei ole korrektne JSON" : err.message));
    }
    if (!body || typeof body.query !== "string") return send(res, 400, requestError('Päringus puudub väli "query"'));

    // GET päringuga ei tohi andmeid muuta (GraphQL over HTTP soovitus)
    if (req.method === "GET" && /^\s*mutation\b/.test(body.query)) {
      return send(res, 405, requestError("Mutatsioonid tuleb saata POST-iga"));
    }

    const result = await graphql({ schema, source: body.query, rootValue, variableValues: body.variables, operationName: body.operationName });
    const out = result.errors ? { ...result, errors: result.errors.map(formatError) } : result;
    // Skeemi/süntaksi viga (andmeid pole üldse) → 400, äriloogika viga → 200 koos errors massiiviga
    send(res, result.data === undefined ? 400 : 200, out);
  });
}
