// Võrdlustest: sama stsenaarium REST-i ja klooni vastu, vastused peavad olema loogiliselt identsed.
// Erinevad tohivad olla ainult serveri genereeritud väärtused (ennustuse ID ja loomise aeg).
import { isDeepStrictEqual } from "node:util";
import { SCENARIO } from "./scenario.js";

const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function normalize(value, ids) {
  if (Array.isArray(value)) return value.map((v) => normalize(v, ids));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, k === "createdAt" && ISO_TIME.test(v) ? "<aeg>" : normalize(v, ids)]),
    );
  }
  if (typeof value === "string") {
    let out = value;
    for (const [placeholder, real] of Object.entries(ids)) out = out.replaceAll(real, placeholder);
    return out;
  }
  return value;
}

function resolve(args, ids) {
  return Object.fromEntries(Object.entries(args).map(([k, v]) => [k, typeof v === "string" && v in ids ? ids[v] : v]));
}

function firstDifference(a, b, path = "") {
  if (isDeepStrictEqual(a, b)) return null;
  if (a && b && typeof a === "object" && typeof b === "object") {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const diff = firstDifference(a[key], b[key], `${path}.${key}`);
      if (diff) return diff;
    }
  }
  return `${path || "(juur)"}: REST=${JSON.stringify(a)?.slice(0, 120)} klooni=${JSON.stringify(b)?.slice(0, 120)}`;
}

/**
 * @param {object} rest     REST-i klient (rest-client.js)
 * @param {object} clone    klooni klient, samade meetoditega ja sama tagastuskujuga
 * @param {string} label    klooni nimi väljundis
 * @returns {Promise<boolean>} kas kõik sammud läbisid
 */
export async function runComparison(rest, clone, label) {
  const restIds = {};
  const cloneIds = {};
  let failed = 0;

  for (const step of SCENARIO) {
    const a = await rest[step.op](resolve(step.args, restIds));
    const b = await clone[step.op](resolve(step.args, cloneIds));
    if (step.save) {
      if (a.data) restIds[step.save] = a.data.id;
      if (b.data) cloneIds[step.save] = b.data.id;
    }
    // Vea korral võrreldakse ka staatust: kloon teisendab oma veakoodi (GraphQL extensions.httpStatus,
    // gRPC status code, SOAP Fault) HTTP vasteks ja see peab olema sama, mis REST tegelikult tagastas.
    const errorOf = (r) => (r.error ? { ...r.error, status: r.status } : null);
    const left = normalize({ data: a.data ?? null, error: errorOf(a) }, restIds);
    const right = normalize({ data: b.data ?? null, error: errorOf(b) }, cloneIds);
    const diff = firstDifference(left, right);
    const outcome = a.error ? `viga ${a.error.code}` : "ok";
    if (diff) {
      failed++;
      console.log(`FAIL  ${step.op.padEnd(14)} ${step.name}\n      ${diff}`);
    } else {
      console.log(`PASS  ${step.op.padEnd(14)} ${step.name} (${outcome})`);
    }
  }

  console.log(`\nREST vs ${label}: ${SCENARIO.length - failed}/${SCENARIO.length} sammu identsed`);
  return failed === 0;
}
