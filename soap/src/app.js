// Hekta SOAP server: node-soap + node:http. Iga operatsioon kutsub sama HektaService'i mis REST.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { ApiError, HTTP_STATUS, HektaService } from "@hekta/core";
import soap from "soap";

export const WSDL_PATH = new URL("../wsdl/hekta.wsdl", import.meta.url);
const WSDL = readFileSync(WSDL_PATH, "utf8");

// ApiError → soap:Fault. SOAP 1.1 järgi on Fault'i HTTP staatus alati 500; REST-i staatus on detail'is.
function toFault(err) {
  if (!(err instanceof ApiError)) {
    console.error(err);
    return { Fault: { faultcode: "soap:Server", faultstring: "Serveri sisemine viga", statusCode: 500 } };
  }
  const detail = { code: err.code, message: err.message, httpStatus: HTTP_STATUS[err.code] };
  if (err.field) detail.field = err.field;
  return {
    Fault: {
      faultcode: "soap:Client",
      faultstring: err.message,
      detail: { HektaFault: { attributes: { xmlns: "urn:hekta:api:v1" }, ...orderFault(detail) } },
      statusCode: 500,
    },
  };
}
// Elementide järjekord peab vastama XSD sequence'ile: code, message, field, httpStatus
const orderFault = ({ code, message, field, httpStatus }) => ({ code, message, ...(field ? { field } : {}), httpStatus });

// XML-is pole null-väärtust: puuduv valikuline element jäetakse välja
function dropNulls(value) {
  if (Array.isArray(value)) return value.map(dropNulls);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== null && v !== undefined).map(([k, v]) => [k, dropNulls(v)]));
  }
  return value;
}

// Listid on XML-is korduvad elemendid konteineri sees (<positions><position/>...</positions>)
const readingXml = (r) => ({ ...r, positions: { position: r.positions }, picks: { pick: r.picks } });
const spreadXml = (s) => ({ ...s, positions: { position: s.positions } });

// node-soap annab sisendi juba WSDL-i tüüpide järgi (xs:int → number); tühi element tuleb tühja stringina
const arg = (v) => (v === "" ? undefined : v);

const op = (fn) => (args) => {
  try {
    return dropNulls(fn(args ?? {}));
  } catch (err) {
    throw toFault(err);
  }
};

export function createImplementation(service) {
  return {
    HektaService: {
      HektaPort: {
        ListCards: op((a) => ({ card: service.listCards({ arcana: arg(a.arcana), suit: arg(a.suit), lang: arg(a.lang) }) })),
        GetCard: op((a) => ({ card: service.getCard(a.id, arg(a.lang)) })),
        ListSpreads: op((a) => ({ spread: service.listSpreads(arg(a.lang)).map(spreadXml) })),
        CreateReading: op((a) => ({
          reading: readingXml(service.createReading({ topic: arg(a.topic), lang: arg(a.lang), question: arg(a.question), seed: arg(a.seed) })),
        })),
        GetReading: op((a) => ({ reading: readingXml(service.getReading(a.id)) })),
        CutDeck: op((a) => ({ reading: readingXml(service.cutDeck(a.id, arg(a.pile))) })),
        PickCard: op((a) => service.pickCard(a.id, arg(a.index))),
        DeleteReading: op((a) => ({ deleted: service.deleteReading(a.id) })),
        GetMoon: op((a) => ({ moon: service.moon({ date: arg(a.date), lang: arg(a.lang) }) })),
      },
    },
  };
}

export function createApp({ service = new HektaService() } = {}) {
  const server = createServer((req, res) => {
    // node-soap käsitleb /soap aadressi (POST ja ?wsdl); siia jõuavad ainult muud päringud
    if (req.url === "/health") return res.writeHead(200, { "Content-Type": "application/json" }).end('{"status":"ok"}');
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("SOAP teenus on aadressil /soap (WSDL: /soap?wsdl)");
  });
  const soapServer = soap.listen(server, { path: "/soap", services: createImplementation(service), xml: WSDL });
  soapServer.log = () => {};
  return server;
}
