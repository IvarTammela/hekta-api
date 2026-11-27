// REST vs GraphQL: sama stsenaarium mõlema vastu (core/testing/scenario.js), vastused peavad ühtima.
import { runComparison } from "@hekta/core/testing/compare";
import { restClient } from "@hekta/core/testing/rest-client";
import { graphqlClient } from "./graphql-client.mjs";

const [restUrl, graphqlUrl] = process.argv.slice(2);
const ok = await runComparison(restClient(restUrl), graphqlClient(graphqlUrl), "GraphQL");
process.exit(ok ? 0 : 1);
