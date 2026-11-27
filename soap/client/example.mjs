// Kliendi näide: kutsub iga SOAP-operatsiooni vähemalt korra (node-soap loeb teenuse WSDL-i).
// Kasutus: node client/example.mjs [URL]   (vaikimisi http://localhost:8000/soap; server peab töötama: ./run.sh)
import soap from "soap";

const endpoint = process.argv[2] || "http://localhost:8000/soap";
const client = await soap.createClientAsync(`${endpoint}?wsdl`, { endpoint });

async function call(operation, args) {
  console.log(`### ${operation}(${JSON.stringify(args)})`);
  try {
    const [result, , , requestXml] = await client[`${operation}Async`](args);
    if (operation === "GetCard") console.log(`Päringu XML: ${requestXml}`);
    console.log(JSON.stringify(result, null, 2).slice(0, 700) + "\n");
    return result;
  } catch (err) {
    const fault = err.root?.Envelope?.Body?.Fault;
    if (!fault) throw err;
    console.log(`FAULT: ${fault.faultcode} "${fault.faultstring}" detail=${JSON.stringify(fault.detail?.HektaFault)}\n`);
    return null;
  }
}

await call("ListCards", { arcana: "MAJOR", lang: "en" });
await call("GetCard", { id: "karikad-03" });
await call("ListSpreads", { lang: "et" });
await call("GetMoon", { date: "2026-12-24" });

const { reading } = await call("CreateReading", { topic: "too", question: "Kas vahetada töökohta?", seed: 42 });
await call("CutDeck", { id: reading.id, pile: 1 });
for (const index of [10, 0, 77]) await call("PickCard", { id: reading.id, index });
await call("GetReading", { id: reading.id });
await call("DeleteReading", { id: reading.id });

// Vead
await call("GetReading", { id: reading.id });
await call("CreateReading", { topic: "loterii" });
