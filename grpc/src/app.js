// Hekta gRPC server: @grpc/grpc-js. Iga RPC kutsub sama HektaService'i mis REST.
import { ApiError, ErrorCode, HektaService } from "@hekta/core";
import { grpc, loadHekta } from "./proto.js";

export const STATUS_BY_CODE = {
  [ErrorCode.VALIDATION_ERROR]: grpc.status.INVALID_ARGUMENT,
  [ErrorCode.NOT_FOUND]: grpc.status.NOT_FOUND,
  [ErrorCode.CONFLICT]: grpc.status.FAILED_PRECONDITION,
};

function toGrpcError(err) {
  if (!(err instanceof ApiError)) {
    console.error(err);
    return { code: grpc.status.INTERNAL, details: "Serveri sisemine viga" };
  }
  const metadata = new grpc.Metadata();
  metadata.set("error-code", err.code);
  if (err.field) metadata.set("error-field", err.field);
  return { code: STATUS_BY_CODE[err.code], details: err.message, metadata };
}

// Unary RPC → äriloogika kutse; ApiError → gRPC staatus
const unary = (fn) => (call, callback) => {
  try {
    callback(null, fn(call.request));
  } catch (err) {
    callback(toGrpcError(err));
  }
};

// Äriloogika tagastab null-väärtusi (suit, astro); protobuf jätab need lihtsalt saatmata (optional väli puudub)
export function createImplementation(service) {
  return {
    ListCards: unary(({ arcana, suit, lang }) => ({ cards: service.listCards({ arcana, suit, lang }) })),
    GetCard: unary(({ id, lang }) => service.getCard(id, lang)),
    ListSpreads: unary(({ lang }) => ({ spreads: service.listSpreads(lang) })),
    CreateReading: unary(({ topic, lang, question, seed }) => service.createReading({ topic, lang, question, seed })),
    GetReading: unary(({ id }) => service.getReading(id)),
    CutDeck: unary(({ id, pile }) => service.cutDeck(id, pile)),
    PickCard: unary(({ id, index }) => service.pickCard(id, index)),
    DeleteReading: unary(({ id }) => ({ deleted: service.deleteReading(id) })),
    GetMoon: unary(({ date, lang }) => service.moon({ date, lang })),
  };
}

export function createGrpcServer({ service = new HektaService() } = {}) {
  const hekta = loadHekta({ defaults: false });
  const server = new grpc.Server();
  server.addService(hekta.HektaService.service, createImplementation(service));
  return server;
}

export function listen(server, port) {
  return new Promise((resolve, reject) => {
    server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(), (err, bound) => (err ? reject(err) : resolve(bound)));
  });
}
