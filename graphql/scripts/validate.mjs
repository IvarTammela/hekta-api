// "graphql validate": SDL peab olema süntaktiliselt korrektne ja kehtiv skeem ning introspektsioon peab töötama.
import { readFileSync } from "node:fs";
import { buildSchema, getIntrospectionQuery, graphqlSync, validateSchema } from "graphql";

const file = new URL("../schema/hekta.graphql", import.meta.url);
const schema = buildSchema(readFileSync(file, "utf8")); // viskab süntaksivea korral
const problems = validateSchema(schema);
if (problems.length) {
  for (const p of problems) console.error(`VIGA: ${p.message}`);
  process.exit(1);
}
const introspection = graphqlSync({ schema, source: getIntrospectionQuery() });
if (introspection.errors) {
  console.error(introspection.errors);
  process.exit(1);
}
const types = introspection.data.__schema.types.filter((t) => !t.name.startsWith("__"));
const fields = (name) => schema.getType(name).getFields();
console.log(`OK: schema/hekta.graphql on kehtiv (${types.length} tüüpi)`);
console.log(`    Query:    ${Object.keys(fields("Query")).join(", ")}`);
console.log(`    Mutation: ${Object.keys(fields("Mutation")).join(", ")}`);
