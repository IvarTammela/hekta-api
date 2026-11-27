// Hekta REST API: õhuke HTTP-kiht HektaService'i ümber (node:http, ilma raamistikuta).
import { readFileSync } from "node:fs";
import { createServer as createHttpServer } from "node:http";
import { ApiError, ErrorCode, HTTP_STATUS, HektaService } from "@hekta/core";

const OPENAPI = readFileSync(new URL("../openapi.yaml", import.meta.url));
const MAX_BODY = 16 * 1024;

function send(res, status, body, headers = {}) {
  if (body === undefined) {
    res.writeHead(status, headers).end();
    return;
  }
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...headers }).end(JSON.stringify(body));
}

function sendError(res, err) {
  if (err instanceof ApiError) {
    send(res, HTTP_STATUS[err.code], { error: err.toJSON() });
    return;
  }
  console.error(err);
  send(res, 500, { error: { code: "INTERNAL", message: "Serveri sisemine viga", field: null } });
}

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new ApiError(ErrorCode.VALIDATION_ERROR, "Päringu sisu on liiga suur");
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text) return {};
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError(ErrorCode.VALIDATION_ERROR, "Päringu sisu ei ole korrektne JSON");
  }
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(ErrorCode.VALIDATION_ERROR, "Päringu sisu peab olema JSON-objekt");
  }
  return body;
}

// [meetod, muster, käsitleja(service, params, query, body) -> [staatus, sisu, päised?]]
const ROUTES = [
  ["GET", /^\/api\/v1\/cards$/, (s, _p, q) => [200, s.listCards({ arcana: q.get("arcana"), suit: q.get("suit"), lang: q.get("lang") })]],
  ["GET", /^\/api\/v1\/cards\/([^/]+)$/, (s, [id], q) => [200, s.getCard(id, q.get("lang"))]],
  ["GET", /^\/api\/v1\/spreads$/, (s, _p, q) => [200, s.listSpreads(q.get("lang"))]],
  ["POST", /^\/api\/v1\/readings$/, (s, _p, _q, b) => {
    const reading = s.createReading({ topic: b.topic, lang: b.lang, question: b.question, seed: b.seed });
    return [201, reading, { Location: `/api/v1/readings/${reading.id}` }];
  }],
  ["GET", /^\/api\/v1\/readings\/([^/]+)$/, (s, [id]) => [200, s.getReading(id)]],
  ["DELETE", /^\/api\/v1\/readings\/([^/]+)$/, (s, [id]) => (s.deleteReading(id), [204])],
  ["POST", /^\/api\/v1\/readings\/([^/]+)\/cut$/, (s, [id], _q, b) => [200, s.cutDeck(id, b.pile)]],
  ["POST", /^\/api\/v1\/readings\/([^/]+)\/picks$/, (s, [id], _q, b) => [201, s.pickCard(id, b.index)]],
  ["GET", /^\/api\/v1\/moon$/, (s, _p, q) => [200, s.moon({ date: q.get("date"), lang: q.get("lang") })]],
];

export function createApp({ service = new HektaService() } = {}) {
  return createHttpServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (req.method === "GET" && url.pathname === "/health") return send(res, 200, { status: "ok" });
      if (req.method === "GET" && url.pathname === "/api/v1/openapi.yaml") {
        return res.writeHead(200, { "Content-Type": "application/yaml; charset=utf-8" }).end(OPENAPI);
      }

      for (const [method, pattern, handler] of ROUTES) {
        const match = pattern.exec(url.pathname);
        if (!match || method !== req.method) continue;
        const params = match.slice(1).map(decodeURIComponent);
        const body = method === "POST" ? await readJson(req) : {};
        const [status, payload, headers] = handler(service, params, url.searchParams, body);
        return send(res, status, payload, headers);
      }
      send(res, 404, { error: { code: ErrorCode.NOT_FOUND, message: `Aadressi ${req.method} ${url.pathname} ei ole`, field: null } });
    } catch (err) {
      sendError(res, err);
    }
  });
}
