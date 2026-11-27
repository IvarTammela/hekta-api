// SOAP-klient võrdlustesti jaoks (node-soap, loeb teenuse WSDL-i). Samad meetodid ja tagastuskuju mis
// core/testing/rest-client.js: XML-i konteinerid → massiivid, puuduvad valikulised elemendid → null.
import soap from "soap";

const list = (v) => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]);
const card = (c) => ({ ...c, suit: c.suit ?? null, astro: c.astro ?? null });
const pick = (p) => ({ ...p, card: card(p.card) });
const positions = (container) => list(container?.position);
const reading = (r) => ({ ...r, positions: positions(r.positions), picks: list(r.picks?.pick).map(pick) });
const spread = (s) => ({ ...s, positions: positions(s.positions) });

// Fault → { code, message, field }; HTTP vaste tuleb detail/HektaFault/httpStatus väljalt
function faultOf(err) {
  const fault = err.root?.Envelope?.Body?.Fault;
  if (!fault) throw err;
  const d = fault.detail?.HektaFault ?? {};
  return { error: { code: d.code ?? null, message: fault.faultstring, field: d.field ?? null }, status: Number(d.httpStatus), fault };
}

// node-soap jätab undefined väljad päringust välja (minOccurs="0" element puudub)
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

export async function soapClient(endpoint) {
  const client = await soap.createClientAsync(`${endpoint}?wsdl`, { endpoint });

  const call = async (operation, args, map) => {
    try {
      const [result] = await client[`${operation}Async`](clean(args));
      return { data: map(result ?? {}) };
    } catch (err) {
      return faultOf(err);
    }
  };

  return {
    client,
    listCards: (a) => call("ListCards", a, (r) => list(r.card).map(card)),
    getCard: (a) => call("GetCard", a, (r) => card(r.card)),
    listSpreads: (a) => call("ListSpreads", a, (r) => list(r.spread).map(spread)),
    createReading: (a) => call("CreateReading", a, (r) => reading(r.reading)),
    getReading: (a) => call("GetReading", a, (r) => reading(r.reading)),
    cutDeck: (a) => call("CutDeck", a, (r) => reading(r.reading)),
    pickCard: (a) => call("PickCard", a, (r) => ({ pick: pick(r.pick), complete: r.complete })),
    deleteReading: (a) => call("DeleteReading", a, (r) => r.deleted),
    moon: (a) => call("GetMoon", a, (r) => r.moon),
  };
}
