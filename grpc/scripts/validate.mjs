// Proto valideerimine: protobufjs parsib faili ja lahendab kõik tüübid (vigane süntaks või tundmatu tüüp → viga).
import protobuf from "protobufjs";
import { PROTO_PATH } from "../src/proto.js";

const root = await protobuf.load(PROTO_PATH);
root.resolveAll();
const service = root.lookupService("hekta.v1.HektaService");
const messages = root.lookup("hekta.v1").nestedArray.filter((t) => t instanceof protobuf.Type).map((t) => t.name);
console.log(`OK: proto/hekta.proto on korrektne (${messages.length} sõnumit)`);
console.log(`    RPC-d: ${Object.keys(service.methods).join(", ")}`);
