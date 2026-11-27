// REST-i klient võrdlustestide jaoks. Iga meetod tagastab { data } või { error: { code, message, field } }.

export function restClient(baseUrl) {
  async function call(method, path, body) {
    const res = await fetch(baseUrl + path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 204) return { data: true };
    const json = await res.json();
    if (!res.ok) return { error: json.error, status: res.status };
    return { data: json };
  }

  const query = (params) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined));
    return q.size ? `?${q}` : "";
  };
  const id = (v) => encodeURIComponent(v);

  return {
    listCards: ({ arcana, suit, lang }) => call("GET", `/cards${query({ arcana, suit, lang })}`),
    getCard: ({ id: cardId, lang }) => call("GET", `/cards/${id(cardId)}${query({ lang })}`),
    listSpreads: ({ lang }) => call("GET", `/spreads${query({ lang })}`),
    createReading: (input) => call("POST", "/readings", input),
    getReading: ({ id: rid }) => call("GET", `/readings/${id(rid)}`),
    cutDeck: ({ id: rid, pile }) => call("POST", `/readings/${id(rid)}/cut`, { pile }),
    pickCard: ({ id: rid, index }) => call("POST", `/readings/${id(rid)}/picks`, { index }),
    deleteReading: ({ id: rid }) => call("DELETE", `/readings/${id(rid)}`),
    moon: ({ date, lang }) => call("GET", `/moon${query({ date, lang })}`),
  };
}
