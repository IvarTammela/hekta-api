// Laotused teemade kaupa (Hekta reading.js SPREADS, TOPIC_NAME ja DEFAULT_QUESTIONS).
// Iga laotus on kolm kaarti; viimane positsioon on alati nõuanne või suund.

export const SPREADS = {
  too: [
    { label: { et: "Praegune olukord", ru: "Текущая ситуация", en: "Where you stand" }, meaning: "praegune olukord tööl" },
    { label: { et: "Mida teha", ru: "Что делать", en: "What to do" }, meaning: "tegevus või lähenemine, mida võtta" },
    { label: { et: "Kuhu see viib", ru: "К чему это ведёт", en: "Where it leads" }, meaning: "tõenäoline tulemus, kui nii toimida" },
  ],
  tervis: [
    { label: { et: "Mõistus", ru: "Разум", en: "Mind" }, meaning: "mõttemustrid ja vaimne pinge" },
    { label: { et: "Keha", ru: "Тело", en: "Body" }, meaning: "füüsiline energia ja keha vajadused (mitte diagnoos)" },
    { label: { et: "Hing", ru: "Дух", en: "Spirit" }, meaning: "mis inimest toidab ja taastab" },
  ],
  perekond: [
    { label: { et: "Mis teid ühendab", ru: "Что вас объединяет", en: "What brings you together" }, meaning: "mis perekonda ühendab" },
    { label: { et: "Mis teid lahutab", ru: "Что вас разделяет", en: "What pulls you apart" }, meaning: "mis perekonnas lahutab või tekitab pinget" },
    { label: { et: "Mis vajab tähelepanu", ru: "Что требует внимания", en: "What needs attention" }, meaning: "mis vajab inimese tähelepanu (nõuanne)" },
  ],
  "armastus-suhtes": [
    { label: { et: "Sina", ru: "Ты", en: "You" }, meaning: "inimene ise suhtes" },
    { label: { et: "Partner", ru: "Партнёр", en: "Your partner" }, meaning: "partner nii, nagu inimene teda kogeb (mitte tema mõtted)" },
    { label: { et: "Suhe ja suund", ru: "Отношения и их путь", en: "The relationship" }, meaning: "suhe ise ja suund, kuhu see liigub" },
  ],
  "armastus-uksi": [
    { label: { et: "Sinu armuelu praegu", ru: "Твоя любовь сейчас", en: "Your love life now" }, meaning: "armuelu praegune olukord" },
    { label: { et: "Mis takistab", ru: "Что мешает", en: "What stands in the way" }, meaning: "mis takistab" },
    { label: { et: "Nõuanne", ru: "Совет", en: "Advice" }, meaning: "nõuanne" },
  ],
  muu: [
    { label: { et: "Olukord", ru: "Ситуация", en: "The situation" }, meaning: "küsimuse praegune olukord" },
    { label: { et: "Mida teha", ru: "Что делать", en: "What to do" }, meaning: "tegevus või lähenemine, mis aitab" },
    { label: { et: "Kuhu see viib", ru: "К чему это ведёт", en: "Where it leads" }, meaning: "tõenäoline suund, kui nii toimida" },
  ],
};

export const TOPIC_NAME = {
  too: "töö ja karjäär",
  tervis: "tervis ja heaolu",
  perekond: "perekondlikud suhted",
  "armastus-suhtes": "armastus (inimene on suhtes)",
  "armastus-uksi": "armastus (inimene on üksi)",
  muu: "muu teema",
};

export const DEFAULT_QUESTIONS = {
  too: { et: "Mida mul on vaja teada oma töö ja karjääri kohta praegu?", ru: "Что мне нужно знать о моей работе и карьере сейчас?", en: "What do I need to know about my work and career right now?" },
  tervis: { et: "Mis aitaks mul praegu oma heaolu eest paremini hoolitseda?", ru: "Что поможет мне сейчас лучше заботиться о своём благополучии?", en: "What would help me care for my wellbeing right now?" },
  perekond: { et: "Mida mul on vaja teada oma perekondlike suhete kohta?", ru: "Что мне нужно знать о моих семейных отношениях?", en: "What do I need to know about my family relationships?" },
  "armastus-suhtes": { et: "Mida mul on vaja teada oma suhte kohta praegu?", ru: "Что мне нужно знать о моих отношениях сейчас?", en: "What do I need to know about my relationship right now?" },
  "armastus-uksi": { et: "Mida mul on vaja teada oma armuelu kohta praegu?", ru: "Что мне нужно знать о моей личной жизни сейчас?", en: "What do I need to know about my love life right now?" },
  muu: { et: "Mida mul on vaja praegu teada?", ru: "Что мне нужно знать сейчас?", en: "What do I need to know right now?" },
};

export const TOPICS = Object.keys(SPREADS);
