// Ühine testandmestik: iga samm tehakse nii REST-i kui ka klooni vastu ja vastuseid võrreldakse.
// "$R1" asendatakse selle serveri loodud ennustuse ID-ga (igal serveril on oma ID).
// Iga REST-i endpoint on kaetud nii õnnestunud päringu kui ka vähemalt ühe veaga.

const LONG = "x".repeat(301);

export const SCENARIO = [
  // Kaardid
  { name: "kõik kaardid", op: "listCards", args: {} },
  { name: "suur arkaan inglise keeles", op: "listCards", args: { arcana: "MAJOR", lang: "en" } },
  { name: "karikad vene keeles", op: "listCards", args: { suit: "karikad", lang: "ru" } },
  { name: "vigane mast", op: "listCards", args: { suit: "kivid" } },
  { name: "vigane arkaan", op: "listCards", args: { arcana: "MIDDLE" } },
  { name: "üks kaart", op: "getCard", args: { id: "m00", lang: "en" } },
  { name: "väike arkaan", op: "getCard", args: { id: "moogad-14" } },
  { name: "tundmatu kaart", op: "getCard", args: { id: "puudub" } },
  { name: "vigane keel", op: "getCard", args: { id: "m01", lang: "de" } },
  { name: "laotused", op: "listSpreads", args: {} },
  { name: "laotused vene keeles", op: "listSpreads", args: { lang: "ru" } },

  // Ennustuse käik
  { name: "loo ennustus", op: "createReading", args: { topic: "too", question: "  Kas vahetada töökohta?  ", seed: 42 }, save: "$R1" },
  { name: "vaikeküsimusega ennustus", op: "createReading", args: { topic: "armastus-uksi", lang: "en", seed: 7 }, save: "$R2" },
  { name: "tundmatu teema", op: "createReading", args: { topic: "loterii", seed: 1 } },
  { name: "teema puudub", op: "createReading", args: { seed: 1 } },
  { name: "liiga pikk küsimus", op: "createReading", args: { topic: "muu", question: LONG } },
  { name: "negatiivne seeme", op: "createReading", args: { topic: "too", seed: -1 } },
  { name: "ennustuse seis", op: "getReading", args: { id: "$R1" } },
  { name: "lõika pakk", op: "cutDeck", args: { id: "$R1", pile: 1 } },
  { name: "vigane hunnik", op: "cutDeck", args: { id: "$R1", pile: 3 } },
  { name: "lõika olematut", op: "cutDeck", args: { id: "olematu", pile: 0 } },
  { name: "vali 1. kaart", op: "pickCard", args: { id: "$R1", index: 10 } },
  { name: "sama kaart uuesti", op: "pickCard", args: { id: "$R1", index: 10 } },
  { name: "kaart väljaspool pakki", op: "pickCard", args: { id: "$R1", index: 78 } },
  { name: "lõikamine pärast valikut", op: "cutDeck", args: { id: "$R1", pile: 0 } },
  { name: "vali 2. kaart", op: "pickCard", args: { id: "$R1", index: 0 } },
  { name: "vali 3. kaart", op: "pickCard", args: { id: "$R1", index: 77 } },
  { name: "neljas kaart", op: "pickCard", args: { id: "$R1", index: 40 } },
  { name: "valmis ennustus", op: "getReading", args: { id: "$R1" } },
  { name: "teine ennustus lõikamata", op: "pickCard", args: { id: "$R2", index: 3 } },
  { name: "kustuta", op: "deleteReading", args: { id: "$R1" } },
  { name: "kustutatud ennustus", op: "getReading", args: { id: "$R1" } },
  { name: "kustuta uuesti", op: "deleteReading", args: { id: "$R1" } },

  // Kuu
  { name: "kuu jõululaupäeval", op: "moon", args: { date: "2026-12-24", lang: "en" } },
  { name: "kuu ajavööndiga", op: "moon", args: { date: "2026-06-21T03:30:00+03:00" } },
  { name: "olematu kuupäev", op: "moon", args: { date: "2026-02-31" } },
  { name: "vigane kuupäev", op: "moon", args: { date: "eile" } },
];

export const OPERATIONS = [...new Set(SCENARIO.map((s) => s.op))];
