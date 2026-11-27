// REST vs gRPC: sama stsenaarium mõlema vastu (core/testing/scenario.js), vastused peavad ühtima.
import { runComparison } from "@hekta/core/testing/compare";
import { restClient } from "@hekta/core/testing/rest-client";
import { grpcClient } from "./grpc-client.mjs";

const [restUrl, grpcAddress] = process.argv.slice(2);
const grpc = grpcClient(grpcAddress);
const ok = await runComparison(restClient(restUrl), grpc, "gRPC");
grpc.close();
process.exit(ok ? 0 : 1);
