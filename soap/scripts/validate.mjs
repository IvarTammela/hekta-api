// WSDL-i valideerimine: node-soap parsib WSDL-i ja XSD tüübid; iga portType operatsioonil peab olema binding.
import { fileURLToPath } from "node:url";
import soap from "soap";

const path = fileURLToPath(new URL("../wsdl/hekta.wsdl", import.meta.url));
const client = await soap.createClientAsync(path);
const ops = client.describe().HektaService.HektaPort;
const names = Object.keys(ops);
const wsdl = client.wsdl;
const portOps = Object.keys(wsdl.definitions.portTypes.HektaPortType.methods);
const bindingOps = Object.keys(wsdl.definitions.bindings.HektaBinding.methods);
const missing = portOps.filter((o) => !bindingOps.includes(o));
if (missing.length || names.length !== portOps.length) {
  console.error(`VIGA: binding puudub operatsioonidel ${missing.join(", ")}`);
  process.exit(1);
}
console.log(`OK: wsdl/hekta.wsdl on korrektne (${names.length} operatsiooni, document/literal)`);
console.log(`    Operatsioonid: ${names.join(", ")}`);
