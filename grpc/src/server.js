import { createGrpcServer, listen } from "./app.js";

const port = Number(process.env.PORT || 50051);
const bound = await listen(createGrpcServer(), port);
console.log(`Hekta gRPC: localhost:${bound} (teenus hekta.v1.HektaService, proto/hekta.proto)`);
