// gRPC-klient võrdlustesti jaoks: samad meetodid ja tagastuskuju mis core/testing/rest-client.js.
// Teisendab gRPC vastuse REST-i kujule: puuduvad optional väljad → null, staatus → HTTP vaste.
import { grpc, loadHekta } from "../src/proto.js";

export const HTTP_BY_STATUS = {
  [grpc.status.INVALID_ARGUMENT]: 400,
  [grpc.status.NOT_FOUND]: 404,
  [grpc.status.FAILED_PRECONDITION]: 409,
};

const card = (c) => ({ ...c, suit: c.suit ?? null, astro: c.astro ?? null });
const pick = (p) => ({ ...p, card: card(p.card) });
const reading = (r) => ({ ...r, picks: r.picks.map(pick) });

// oneofs: true lisab iga optional välja jaoks virtuaalse "_väli" omaduse; REST-is seda pole
function stripVirtual(value) {
  if (Array.isArray(value)) return value.map(stripVirtual);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([k]) => !k.startsWith("_")).map(([k, v]) => [k, stripVirtual(v)]));
  }
  return value;
}

export function grpcClient(address) {
  const hekta = loadHekta({ defaults: true });
  const client = new hekta.HektaService(address, grpc.credentials.createInsecure());

  const call = (method, request, map) =>
    new Promise((resolve) => {
      client[method](request, (err, response) => {
        if (err) {
          const meta = err.metadata?.getMap() ?? {};
          resolve({
            error: { code: meta["error-code"] ?? null, message: err.details, field: meta["error-field"] ?? null },
            status: HTTP_BY_STATUS[err.code] ?? 500,
            grpcStatus: err.code,
          });
        } else {
          resolve({ data: map(stripVirtual(response)) });
        }
      });
    });

  return {
    client,
    close: () => client.close(),
    listCards: (req) => call("ListCards", req, (r) => r.cards.map(card)),
    getCard: (req) => call("GetCard", req, card),
    listSpreads: (req) => call("ListSpreads", req, (r) => r.spreads),
    createReading: (req) => call("CreateReading", req, reading),
    getReading: (req) => call("GetReading", req, reading),
    cutDeck: (req) => call("CutDeck", req, reading),
    pickCard: (req) => call("PickCard", req, (r) => ({ ...r, pick: pick(r.pick) })),
    deleteReading: (req) => call("DeleteReading", req, (r) => r.deleted),
    moon: (req) => call("GetMoon", req, (r) => r),
  };
}
