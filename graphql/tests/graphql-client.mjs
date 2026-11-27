// GraphQL-klient võrdlustesti jaoks: samad meetodid ja tagastuskuju mis core/testing/rest-client.js.
const CARD = "id name names { et ru en } arcana number numeral suit court element astro uprightMeaning reversedMeaning";
const PICK = `position label deckIndex reversed meaning card { ${CARD} }`;
const READING = `id topic lang question status cut deckSize remaining positions { index label meaning } picks { ${PICK} } createdAt`;

export function graphqlClient(url) {
  async function call(query, variables, field) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const json = await res.json();
    if (json.errors?.length) {
      const [e] = json.errors;
      return { error: { code: e.extensions.code, message: e.message, field: e.extensions.field }, status: e.extensions.httpStatus };
    }
    return { data: json.data[field] };
  }

  return {
    listCards: (v) => call(`query($arcana: String, $suit: String, $lang: String) { cards(arcana: $arcana, suit: $suit, lang: $lang) { ${CARD} } }`, v, "cards"),
    getCard: (v) => call(`query($id: ID!, $lang: String) { card(id: $id, lang: $lang) { ${CARD} } }`, v, "card"),
    listSpreads: (v) => call(`query($lang: String) { spreads(lang: $lang) { topic name defaultQuestion positions { index label meaning } } }`, v, "spreads"),
    createReading: (input) => call(`mutation($input: CreateReadingInput!) { createReading(input: $input) { ${READING} } }`, { input }, "createReading"),
    getReading: (v) => call(`query($id: ID!) { reading(id: $id) { ${READING} } }`, v, "reading"),
    cutDeck: (v) => call(`mutation($id: ID!, $pile: Int!) { cutDeck(id: $id, pile: $pile) { ${READING} } }`, v, "cutDeck"),
    pickCard: (v) => call(`mutation($id: ID!, $index: Int!) { pickCard(id: $id, index: $index) { pick { ${PICK} } complete } }`, v, "pickCard"),
    deleteReading: (v) => call(`mutation($id: ID!) { deleteReading(id: $id) }`, v, "deleteReading"),
    moon: (v) => call(`query($date: String, $lang: String) { moon(date: $date, lang: $lang) { at angle illumination phase sign { index id name symbol } } }`, v, "moon"),
  };
}
