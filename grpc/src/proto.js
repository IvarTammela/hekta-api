import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import { fileURLToPath } from "node:url";

export const PROTO_PATH = fileURLToPath(new URL("../proto/hekta.proto", import.meta.url));

// Server: defaults=false, et puuduv `optional` väli jääks undefined'iks (äriloogika annab siis sama vea mis REST).
// Klient: defaults=true, et tühjad listid ja false/0 väärtused oleksid vastuses olemas.
export function loadHekta({ defaults }) {
  const definition = protoLoader.loadSync(PROTO_PATH, { keepCase: false, longs: Number, enums: String, defaults, oneofs: true });
  return grpc.loadPackageDefinition(definition).hekta.v1;
}

export { grpc };
