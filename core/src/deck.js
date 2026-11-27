// Paki segamine ja lõikamine (Hekta reading.js / cards.js loogika).
// Erinevus Hektast: segamisele saab anda seemne (seed). Sama seemnega on pakk alati sama,
// nii saavad testid võrrelda REST-i ja kloonide vastuseid kaart-kaardilt.
import { randomInt as cryptoRandomInt } from "node:crypto";
import { DECK } from "./cards-data.js";

// mulberry32: väike ja kiire deterministlik PRNG (32-bitine olek)
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomSource(seed) {
  if (seed === null || seed === undefined) return (n) => cryptoRandomInt(n);
  const next = mulberry32(seed);
  return (n) => Math.floor(next() * n);
}

// Fisher–Yates, umbes kolmandik kaartidest tagurpidi (nagu Hektas)
export function shuffledDeck(seed) {
  const random = randomSource(seed);
  const deck = DECK.map((c) => ({ id: c.id, reversed: random(3) === 0 }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Lõikamine: pakk jagatakse kolmeks hunnikuks ja valitud hunnik tõstetakse peale
export function cutDeck(deck, pile) {
  const a = Math.floor(deck.length / 3);
  const b = Math.floor((deck.length * 2) / 3);
  const piles = [deck.slice(0, a), deck.slice(a, b), deck.slice(b)];
  const chosen = piles.splice(pile, 1)[0];
  return [...chosen, ...piles.flat()];
}

export const DECK_SIZE = DECK.length;
