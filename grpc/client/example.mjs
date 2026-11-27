// Kliendi näide: kutsub iga RPC-d vähemalt korra.
// Kasutus: node client/example.mjs [aadress]   (vaikimisi localhost:50051; server peab töötama: ./run.sh)
import { grpc, loadHekta } from "../src/proto.js";

const address = process.argv[2] || "localhost:50051";
const hekta = loadHekta({ defaults: true });
const client = new hekta.HektaService(address, grpc.credentials.createInsecure());

function rpc(method, request) {
  return new Promise((resolve) => {
    client[method](request, (err, response) => {
      console.log(`### ${method}(${JSON.stringify(request)})`);
      if (err) {
        const meta = err.metadata.getMap();
        console.log(`VIGA: ${grpc.status[err.code]} (${err.code}) "${err.details}" error-code=${meta["error-code"]} error-field=${meta["error-field"] ?? "-"}\n`);
      } else {
        console.log(JSON.stringify(response, null, 2).slice(0, 700) + "\n");
      }
      resolve(response);
    });
  });
}

await rpc("ListCards", { arcana: "MAJOR", lang: "en" });
await rpc("GetCard", { id: "karikad-03" });
await rpc("ListSpreads", { lang: "et" });
await rpc("GetMoon", { date: "2026-12-24" });

const reading = await rpc("CreateReading", { topic: "too", question: "Kas vahetada töökohta?", seed: 42 });
if (!reading) {
  console.error(`Serveriga ${address} ei saanud ühendust. Kas ./run.sh töötab?`);
  process.exit(1);
}
await rpc("CutDeck", { id: reading.id, pile: 1 });
for (const index of [10, 0, 77]) await rpc("PickCard", { id: reading.id, index });
await rpc("GetReading", { id: reading.id });
await rpc("DeleteReading", { id: reading.id });

// Vead
await rpc("GetReading", { id: reading.id });
await rpc("CreateReading", { topic: "loterii" });
client.close();
