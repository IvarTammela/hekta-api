// Kuu faas ja märk antud hetkel (Hekta astro.js moonToday põhjal).
import * as A from "astronomy-engine";

const SIGNS = [
  { id: "jaar", et: "Jäär", ru: "Овен", en: "Aries" },
  { id: "sonn", et: "Sõnn", ru: "Телец", en: "Taurus" },
  { id: "kaksikud", et: "Kaksikud", ru: "Близнецы", en: "Gemini" },
  { id: "vahk", et: "Vähk", ru: "Рак", en: "Cancer" },
  { id: "lovi", et: "Lõvi", ru: "Лев", en: "Leo" },
  { id: "neitsi", et: "Neitsi", ru: "Дева", en: "Virgo" },
  { id: "kaalud", et: "Kaalud", ru: "Весы", en: "Libra" },
  { id: "skorpion", et: "Skorpion", ru: "Скорпион", en: "Scorpio" },
  { id: "ambur", et: "Ambur", ru: "Стрелец", en: "Sagittarius" },
  { id: "kaljukits", et: "Kaljukits", ru: "Козерог", en: "Capricorn" },
  { id: "veevalaja", et: "Veevalaja", ru: "Водолей", en: "Aquarius" },
  { id: "kalad", et: "Kalad", ru: "Рыбы", en: "Pisces" },
];
const SIGN_SYMBOLS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

// 0 noorkuu, 180 täiskuu; iga faas on 45° lai ja keskendatud oma nurgale
const PHASES = ["noorkuu", "kasvav_sirp", "esimene_veerand", "kasvav_kuu", "taiskuu", "kahanev_kuu", "viimane_veerand", "kahanev_sirp"];

const norm = (deg) => ((deg % 360) + 360) % 360;
const round = (x, digits) => Math.round(x * 10 ** digits) / 10 ** digits;

export function moonAt(date, lang) {
  const angle = A.MoonPhase(date);
  const illumination = A.Illumination("Moon", date).phase_fraction;
  const longitude = norm(A.Ecliptic(A.GeoVector("Moon", date, true)).elon);
  const index = Math.floor(longitude / 30);
  const sign = SIGNS[index];
  return {
    at: date.toISOString(),
    angle: round(angle, 1),
    illumination: round(illumination, 2),
    phase: PHASES[Math.floor(((angle + 22.5) % 360) / 45)],
    sign: { index, id: sign.id, name: sign[lang], symbol: SIGN_SYMBOLS[index] },
  };
}
