// REST vs SOAP: sama stsenaarium mõlema vastu (core/testing/scenario.js), vastused peavad ühtima.
import { runComparison } from "@hekta/core/testing/compare";
import { restClient } from "@hekta/core/testing/rest-client";
import { soapClient } from "./soap-client.mjs";

const [restUrl, soapUrl] = process.argv.slice(2);
const ok = await runComparison(restClient(restUrl), await soapClient(soapUrl), "SOAP");
process.exit(ok ? 0 : 1);
