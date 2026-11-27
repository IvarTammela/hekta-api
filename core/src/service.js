// Hekta äriloogika. REST, GraphQL, gRPC ja SOAP kutsuvad kõik sama teenust,
// seega reeglid ja veateated on igas protokollis samad. Protokollikiht teeb ainult teisendust.
import { randomUUID } from "node:crypto";
import { DECK, SUITS, cardById } from "./cards-data.js";
import { DECK_SIZE, cutDeck, shuffledDeck } from "./deck.js";
import { conflict, notFound, validationError } from "./errors.js";
import { moonAt } from "./moon.js";
import { DEFAULT_QUESTIONS, SPREADS, TOPICS, TOPIC_NAME } from "./spreads.js";

export const LANGS = ["et", "ru", "en"];
export const ARCANA = ["MAJOR", "MINOR"];
export const SUIT_IDS = Object.keys(SUITS);
export const MAX_QUESTION_LENGTH = 300;
const MAX_SEED = 2147483647; // int32: sama piir kehtib GraphQL Int ja protobuf int32 puhul
const PILES = 3;

const isBlank = (v) => v === undefined || v === null || v === "";

function requireInt(value, field, min, max) {
  if (isBlank(value)) throw validationError(`Väli "${field}" on kohustuslik`, field);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw validationError(`Väli "${field}" peab olema täisarv vahemikus ${min}–${max}`, field);
  }
  return value;
}

function oneOf(value, allowed, field, fallback) {
  if (isBlank(value)) {
    if (fallback !== undefined) return fallback;
    throw validationError(`Väli "${field}" on kohustuslik`, field);
  }
  if (!allowed.includes(value)) {
    throw validationError(`Väli "${field}" peab olema üks järgmistest: ${allowed.join(", ")}`, field);
  }
  return value;
}

const normLang = (lang) => oneOf(lang, LANGS, "lang", "et");

function cardView(card, lang) {
  return {
    id: card.id,
    name: card.names[lang],
    names: { ...card.names },
    arcana: card.arcana === "suur" ? "MAJOR" : "MINOR",
    number: card.number,
    numeral: card.numeral,
    suit: card.suit,
    court: Boolean(card.court),
    element: card.element,
    astro: card.astro,
    uprightMeaning: card.upright,
    reversedMeaning: card.reversed,
  };
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

// Kuupäev "AAAA-KK-PP" (selle päeva keskpäev UTC) või ISO 8601 aeg ajavööndiga
function parseMoment(value, now) {
  if (isBlank(value)) return now();
  const invalid = () => validationError('Väli "date" peab olema kuupäev (AAAA-KK-PP) või ISO 8601 aeg ajavööndiga', "date");
  if (typeof value !== "string") throw invalid();
  if (!DATE_ONLY.test(value) && !DATE_TIME.test(value)) throw invalid();
  // Päris kalendripäev: 2026-02-31 ei tohi vaikselt muutuda 3. märtsiks
  const day = value.slice(0, 10);
  const noon = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(noon.getTime()) || noon.toISOString().slice(0, 10) !== day) throw invalid();
  const date = DATE_ONLY.test(value) ? noon : new Date(value);
  if (Number.isNaN(date.getTime())) throw invalid();
  const year = date.getUTCFullYear();
  if (year < 1900 || year > 2100) throw validationError('Väli "date" peab olema vahemikus 1900–2100', "date");
  return date;
}

export class HektaService {
  constructor({ now = () => new Date(), ids = randomUUID } = {}) {
    this.now = now;
    this.ids = ids;
    this.readings = new Map();
  }

  // ---------- Kaardid ja laotused ----------

  listCards({ arcana, suit, lang } = {}) {
    lang = normLang(lang);
    arcana = isBlank(arcana) ? null : oneOf(arcana, ARCANA, "arcana");
    suit = isBlank(suit) ? null : oneOf(suit, SUIT_IDS, "suit");
    return DECK.map((c) => cardView(c, lang)).filter(
      (c) => (!arcana || c.arcana === arcana) && (!suit || c.suit === suit),
    );
  }

  getCard(id, lang) {
    lang = normLang(lang);
    const card = typeof id === "string" ? cardById(id) : undefined;
    if (!card) throw notFound(`Kaarti "${id}" ei leitud`);
    return cardView(card, lang);
  }

  listSpreads(lang) {
    lang = normLang(lang);
    return TOPICS.map((topic) => ({
      topic,
      name: TOPIC_NAME[topic],
      defaultQuestion: DEFAULT_QUESTIONS[topic][lang],
      positions: this.#positions(topic, lang),
    }));
  }

  // ---------- Ennustused ----------

  createReading({ topic, lang, question, seed } = {}) {
    topic = oneOf(topic, TOPICS, "topic");
    lang = normLang(lang);
    if (!isBlank(question) && typeof question !== "string") throw validationError('Väli "question" peab olema tekst', "question");
    const own = (question ?? "").trim();
    if (own.length > MAX_QUESTION_LENGTH) {
      throw validationError(`Küsimus võib olla kuni ${MAX_QUESTION_LENGTH} märki`, "question");
    }
    if (!isBlank(seed)) requireInt(seed, "seed", 0, MAX_SEED);

    const reading = {
      id: this.ids(),
      topic,
      lang,
      question: own || DEFAULT_QUESTIONS[topic][lang],
      deck: shuffledDeck(isBlank(seed) ? null : seed),
      cut: false,
      picks: [],
      createdAt: this.now().toISOString(),
    };
    this.readings.set(reading.id, reading);
    return this.#readingView(reading);
  }

  getReading(id) {
    return this.#readingView(this.#find(id));
  }

  cutDeck(id, pile) {
    const reading = this.#find(id);
    requireInt(pile, "pile", 0, PILES - 1);
    if (reading.picks.length) throw conflict("Pakki ei saa pärast kaartide valimist lõigata");
    reading.deck = cutDeck(reading.deck, pile);
    reading.cut = true;
    return this.#readingView(reading);
  }

  pickCard(id, index) {
    const reading = this.#find(id);
    requireInt(index, "index", 0, DECK_SIZE - 1);
    const total = SPREADS[reading.topic].length;
    if (reading.picks.length >= total) throw conflict("Kõik kaardid on juba valitud");
    if (reading.picks.some((p) => p.deckIndex === index)) throw conflict("See kaart on juba valitud");

    const { id: cardId, reversed } = reading.deck[index];
    reading.picks.push({ deckIndex: index, cardId, reversed });
    const pick = this.#pickView(reading, reading.picks.length - 1);
    return { pick, complete: reading.picks.length === total };
  }

  deleteReading(id) {
    this.#find(id);
    this.readings.delete(id);
    return true;
  }

  // ---------- Kuu ----------

  moon({ date, lang } = {}) {
    lang = normLang(lang);
    return moonAt(parseMoment(date, this.now), lang);
  }

  // ---------- Abifunktsioonid ----------

  #find(id) {
    const reading = typeof id === "string" ? this.readings.get(id) : undefined;
    if (!reading) throw notFound(`Ennustust "${id}" ei leitud`);
    return reading;
  }

  #positions(topic, lang) {
    return SPREADS[topic].map((p, index) => ({ index, label: p.label[lang], meaning: p.meaning }));
  }

  #pickView(reading, position) {
    const p = reading.picks[position];
    const card = cardById(p.cardId);
    return {
      position,
      label: SPREADS[reading.topic][position].label[reading.lang],
      deckIndex: p.deckIndex,
      reversed: p.reversed,
      meaning: p.reversed ? card.reversed : card.upright,
      card: cardView(card, reading.lang),
    };
  }

  #readingView(reading) {
    const total = SPREADS[reading.topic].length;
    const picked = reading.picks.length;
    return {
      id: reading.id,
      topic: reading.topic,
      lang: reading.lang,
      question: reading.question,
      status: picked === 0 ? "NEW" : picked < total ? "IN_PROGRESS" : "COMPLETE",
      cut: reading.cut,
      deckSize: DECK_SIZE,
      remaining: DECK_SIZE - picked,
      positions: this.#positions(reading.topic, reading.lang),
      picks: reading.picks.map((_, i) => this.#pickView(reading, i)),
      createdAt: reading.createdAt,
    };
  }
}
