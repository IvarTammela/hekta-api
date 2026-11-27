// Kaardipaki andmed on võetud Hekta (AI-ennustaja) failist cards.js; segamise ja tõmbamise loogika on siin projektis deck.js-is.
// Smith–Waite taro: 78 kaarti. Nimed: Eesti taroennustajate terminid (vt METOODIKA.md, osa 7).
// Astroloogilised vasted: Golden Dawn "Book T". Märksõnad: Waite 1911 + üldtunnustatud tähendused.

// [number, eesti, vene, inglise, astroloogiline vaste, element (väärikuse jaoks), otse, tagurpidi]
const MAJOR = [
  [0, "Narr", "Шут", "The Fool", "õhk", "õhk", "uus algus, spontaansus, usaldus, vabadus, hüpe tundmatusse", "hoolimatus, kõhklus, riskide eiramine, naiivsus"],
  [1, "Maag", "Маг", "The Magician", "Merkuur", "õhk", "tahtejõud, oskused, keskendumine, tegutsemine, kõik vajalik on käes", "manipuleerimine, kasutamata anded, hajameelsus, enesepettus"],
  [2, "Ülempreestrinna", "Верховная Жрица", "The High Priestess", "Kuu", "vesi", "intuitsioon, sisetunne, alateadvus, vaikne teadmine, saladus", "sisehääle eiramine, varjatud info, pealiskaudsus"],
  [3, "Keisrinna", "Императрица", "The Empress", "Veenus", "maa", "külluslikkus, hoolitsus, loovus, viljakus, loodus", "loomingu seisak, sõltuvus, enese unarusse jätmine"],
  [4, "Keiser", "Император", "The Emperor", "Jäär", "tuli", "struktuur, kord, autoriteet, stabiilsus, vastutus", "jäikus, kontrollivajadus, võimuvõitlus, distsipliini puudumine"],
  [5, "Ülempreester", "Иерофант", "The Hierophant", "Sõnn", "maa", "traditsioon, õpetaja, väärtused, kuuluvus, institutsioonid", "mäss, dogmadest vabanemine, oma tee otsimine"],
  [6, "Armastajad", "Влюблённые", "The Lovers", "Kaksikud", "õhk", "armastus, valik, harmoonia, väärtuste kooskõla, liit", "tasakaalutus, lahknevus, raske valik, vastutusest kõrvale hiilimine"],
  [7, "Kaarik", "Колесница", "The Chariot", "Vähk", "vesi", "tahtejõud, edasiliikumine, sihikindlus, võit, enesevalitsemine", "suunatus, kontrolli kaotus, takistused, agressiivsus"],
  [8, "Jõud", "Сила", "Strength", "Lõvi", "tuli", "sisemine jõud, julgus, kannatlikkus, kaastunne, enesevalitsus", "enesekahtlus, nõrkus, sisemine pinge, vihapursked"],
  [9, "Erak", "Отшельник", "The Hermit", "Neitsi", "maa", "sisekaemus, üksindus, otsimine, tarkus, sisemine juhatus", "isoleeritus, üksildus, eemaletõmbumine, eksiteel olemine"],
  [10, "Õnneratas", "Колесо Фортуны", "Wheel of Fortune", "Jupiter", "tuli", "muutus, tsüklid, saatus, pöördepunkt, õnn", "halb ajastus, vastupanu muutusele, kontrolli puudumine"],
  [11, "Õiglus", "Справедливость", "Justice", "Kaalud", "õhk", "õiglus, tõde, põhjus ja tagajärg, tasakaal, aus otsus", "ebaõiglus, vastutusest kõrvalehiilimine, ebaausus"],
  [12, "Rippuv mees", "Повешенный", "The Hanged Man", "vesi", "vesi", "paus, uus vaatenurk, lahtilaskmine, alistumine, ootamine", "venitamine, asjatu ohverdus, paigalseis"],
  [13, "Surm", "Смерть", "Death", "Skorpion", "vesi", "lõpp ja uus algus, muutumine, üleminek, lahtilaskmine", "vastupanu muutusele, kinni jäämine, aeglane lõpp"],
  [14, "Mõõdukus", "Умеренность", "Temperance", "Ambur", "tuli", "tasakaal, mõõdukus, kannatlikkus, kesktee, paranemine", "liialdus, tasakaalutus, kärsitus"],
  [15, "Saatan", "Дьявол", "The Devil", "Kaljukits", "maa", "kiindumus, sõltuvus, ihad, materialism, ise pandud ahelad", "vabanemine, ahelate katkestamine, teadvustamine"],
  [16, "Torn", "Башня", "The Tower", "Marss", "tuli", "äkiline muutus, raputus, ilmutus, valede struktuuride kokkuvarisemine", "muutuse vältimine, raputuse edasilükkamine, sisemine murrang"],
  [17, "Täht", "Звезда", "The Star", "Veevalaja", "õhk", "lootus, inspiratsioon, rahu, uuenemine, usk tulevikku", "lootusetus, usu kaotus, rahulolematus"],
  [18, "Kuu", "Луна", "The Moon", "Kalad", "vesi", "illusioonid, hirmud, alateadvus, ebakindlus, unenäod", "segaduse hajumine, tõe ilmsikstulek, hirmust vabanemine"],
  [19, "Päike", "Солнце", "The Sun", "Päike", "tuli", "rõõm, edu, elujõud, selgus, positiivsus", "ajutine pilv, ülemäärane optimism, rõõmu varjutamine"],
  [20, "Kohtumõistmine", "Суд", "Judgement", "tuli", "tuli", "ärkamine, kutsumus, andestus, ülevaatus, uuestisünd", "enesekriitika, kutsumuse eiramine, kahtlus"],
  [21, "Maailm", "Мир", "The World", "Saturn", "maa", "täitumine, terviklikkus, eesmärgi saavutamine, tsükli lõpp", "lõpetamatus, puuduv viimane samm, viivitus"],
];

export const SUITS = {
  sauad: { et: "Sauad", etGen: "Sauade", ru: "Жезлы", ruGen: "Жезлов", en: "Wands", element: "tuli", domain: "tegevus, kirg, ambitsioon, loovus" },
  karikad: { et: "Karikad", etGen: "Karikate", ru: "Кубки", ruGen: "Кубков", en: "Cups", element: "vesi", domain: "tunded, suhted, intuitsioon" },
  moogad: { et: "Mõõgad", etGen: "Mõõkade", ru: "Мечи", ruGen: "Мечей", en: "Swords", element: "õhk", domain: "mõtted, suhtlus, konflikt, otsused" },
  mundid: { et: "Mündid", etGen: "Müntide", ru: "Пентакли", ruGen: "Пентаклей", en: "Pentacles", element: "maa", domain: "raha, keha, töö, turvalisus" },
};

const RANKS = [
  { n: 1, et: "Äss", ru: "Туз", en: "Ace", theme: "algus" },
  { n: 2, et: "Kaks", ru: "Двойка", en: "Two", theme: "valik, tasakaal" },
  { n: 3, et: "Kolm", ru: "Тройка", en: "Three", theme: "kasv, koostöö" },
  { n: 4, et: "Neli", ru: "Четвёрка", en: "Four", theme: "stabiilsus või seisak" },
  { n: 5, et: "Viis", ru: "Пятёрка", en: "Five", theme: "konflikt, muutus" },
  { n: 6, et: "Kuus", ru: "Шестёрка", en: "Six", theme: "harmoonia, taastumine" },
  { n: 7, et: "Seitse", ru: "Семёрка", en: "Seven", theme: "proovikivi, hindamine" },
  { n: 8, et: "Kaheksa", ru: "Восьмёрка", en: "Eight", theme: "liikumine, meisterlikkus" },
  { n: 9, et: "Üheksa", ru: "Девятка", en: "Nine", theme: "peaaegu valmis" },
  { n: 10, et: "Kümme", ru: "Десятка", en: "Ten", theme: "lõpp, kulminatsioon" },
  { n: 11, et: "Paaž", ru: "Паж", en: "Page", theme: "sõnum, õppimine", court: true },
  { n: 12, et: "Rüütel", ru: "Рыцарь", en: "Knight", theme: "liikumine, püüdlus", court: true },
  { n: 13, et: "Kuninganna", ru: "Королева", en: "Queen", theme: "sisemine meisterlikkus, hoolivus", court: true },
  { n: 14, et: "Kuningas", ru: "Король", en: "King", theme: "väline võim, kontroll", court: true },
];

// Märksõnad [otse, tagurpidi] masti ja numbri järgi (1 = Äss ... 14 = Kuningas)
const MINOR_KEYWORDS = {
  sauad: [
    ["inspiratsioon, uus projekt, loominguline säde, potentsiaal", "viivitus, motivatsiooni puudus, ebaselge suund"],
    ["planeerimine, tulevikuotsused, avastamine, isiklik jõud", "otsustamatus, hirm tundmatu ees, plaani puudumine"],
    ["laienemine, ettenägelikkus, esimesed tulemused, kaugemale vaatamine", "takistused, viivitused, pettumus tulemustes"],
    ["tähistamine, kodu, harmoonia, verstapost, kogukond", "ebakindlus kodus, ülemineku raskused, edasilükatud rõõm"],
    ["konkurents, erimeelsused, pinge, jõudude katsumine", "konflikti vältimine, kokkulepe, sisemine võitlus"],
    ["võit, tunnustus, edu, enesekindlus", "edevus, tunnustuse puudumine, langus"],
    ["oma positsiooni kaitsmine, vastupidavus, väljakutse", "ülekoormus, alla andmine, pidev kaitseasend"],
    ["kiirus, liikumine, sõnumid, kiired arengud", "viivitused, kärsitus, vale ajastus"],
    ["sitkus, vastupidavus, viimane pingutus, piirid", "kurnatus, umbusk, kahtlus"],
    ["koorem, vastutus, ülekoormus, raske töö", "koormast vabanemine, delegeerimine, läbipõlemise oht"],
    ["entusiasm, avastamine, uudis, vabameelsus", "rahutus, plaanide puudumine, halvad uudised"],
    ["tegutsemine, seiklus, kirg, impulsiivsus", "kärsitus, rabelemine, pooleli jäetud asjad"],
    ["enesekindlus, soojus, sihikindlus, karisma", "armukadedus, ebakindlus, nõudlikkus"],
    ["juhtimine, visioon, ettevõtlikkus, au", "domineerimine, kannatamatus, liiga kõrged ootused"],
  ],
  karikad: [
    ["uus tunne, armastus, kaastunne, emotsionaalne algus", "tunnete allasurumine, tühjus, blokeeritud emotsioonid"],
    ["partnerlus, vastastikune tõmme, liit, harmoonia", "lahkhelid, tasakaalutus suhtes, eemaldumine"],
    ["sõprus, tähistamine, kogukond, rõõm", "liialdus, kolmnurk, eraldatus"],
    ["apaatia, rahulolematus, sisekaemus, kasutamata võimalus", "uus huvi, sisekaemusest väljumine, võimaluse märkamine"],
    ["kaotus, kahetsus, pettumus, lein", "leppimine, edasiliikumine, andestus"],
    ["mälestused, lapsepõlv, nostalgia, süütus", "minevikku kinni jäämine, ebarealistlik nostalgia"],
    ["valikud, unistused, illusioonid, fantaasia", "selgus, otsus, illusioonidest vabanemine"],
    ["lahkumine, otsing, pettumusest edasi minek", "hirm lahkuda, sihitu ekslemine, tagasipöördumine"],
    ["rahulolu, soovide täitumine, tänulikkus", "rahulolematus, edevus, pinnapealne nauding"],
    ["perekondlik õnn, harmoonia, kodu, täitumine", "lahkhelid perekonnas, ebarealistlikud ootused"],
    ["loominguline sõnum, tundlikkus, intuitsioon, uus tunne", "emotsionaalne ebaküpsus, loominguline blokk"],
    ["romantika, võlu, kutse, idealism", "meeleolukõikumised, ebarealistlikkus, armukadedus"],
    ["kaastunne, hoolivus, intuitsioon, emotsionaalne turvalisus", "sõltuvus, ülitundlikkus, enese unustamine"],
    ["emotsionaalne tasakaal, diplomaatia, rahulikkus", "tujukus, tunnete allasurumine, emotsionaalne manipuleerimine"],
  ],
  moogad: [
    ["selgus, läbimurre, tõde, uus idee", "segadus, ebaselgus, vale info"],
    ["raske otsus, ummik, vältimine, habras tasakaal", "otsustamatus, infoüleküllus, tõe ilmsikstulek"],
    ["südamevalu, lein, valus tõde", "paranemine, andestus, valu lahtilaskmine"],
    ["puhkus, taastumine, mõtisklus, vaikus", "rahutus, läbipõlemine, ärkamine"],
    ["konflikt, kaotus, võit iga hinna eest, pinged", "leppimine, kahetsus, konfliktist edasi minek"],
    ["üleminek, muutus, edasiliikumine, rahulikumad veed", "lõpetamata asjad, vastupanu muutusele"],
    ["kavalus, strateegia, salastatus, enesepettus", "ülestunnistus, südametunnistus, plaani muutmine"],
    ["piiratus, lõksus olemine, ise seatud piirangud", "vabanemine, uus vaatenurk, enesekindluse taastumine"],
    ["ärevus, mure, unetus, hirmud", "lootus, mure vähenemine, abi otsimine"],
    ["valus lõpp, põhja jõudmine, kaotus, aga ka koidik", "taastumine, ellujäämine, vältimatu lõpu edasilükkamine"],
    ["uudishimu, uued ideed, valvsus, õppimine", "kuulujutud, kärsitus, pealiskaudsus"],
    ["kiire tegutsemine, otsekohesus, ambitsioon", "rapsimine, kärsitus, mõtlematus"],
    ["selge mõtlemine, iseseisvus, ausus, piirid", "külmus, kibestumine, karmus"],
    ["intellekt, autoriteet, tõde, õiglane otsus", "manipuleerimine, võimu kuritarvitamine, jäikus"],
  ],
  mundid: [
    ["uus rahaline võimalus, jõukus, kindel algus", "kasutamata võimalus, halb planeerimine"],
    ["tasakaalu hoidmine, paindlikkus, mitme asja korraga ajamine, prioriteedid", "ülekoormus, rahaline segadus, tasakaalu kaotus"],
    ["koostöö, meisterlikkus, meeskonnatöö, õppimine", "koostöö puudumine, halb kvaliteet, tunnustuseta töö"],
    ["turvalisus, säästmine, kontroll, hoidmine", "ihnus, liigne kontroll, kaotusehirm"],
    ["raskused, puudus, väljajäetus, mure", "taastumine, abi vastuvõtmine, paremad ajad"],
    ["suuremeelsus, andmine ja saamine, jagamine", "võlg, ebavõrdsus, tingimustega abi"],
    ["kannatlikkus, investeering, pikaajaline vaade, hindamine", "kärsitus, vähene tasu, kahtlus"],
    ["pühendumus, oskuste lihvimine, töökus, meisterlikkus", "perfektsionism, motivatsiooni puudus, rutiin"],
    ["iseseisvus, külluslikkus, eneseväärtus, mugavus", "rahaline sõltuvus, ületöötamine, pinnapealne edu"],
    ["jõukus, perekond, pärand, pikaajaline turvalisus", "rahalised tülid, ebastabiilsus, pärandiga seotud mured"],
    ["uus oskus, õppimine, praktiline võimalus", "edasilükkamine, õppimata õppetund"],
    ["töökus, järjekindlus, usaldusväärsus, rutiin", "igavus, laiskus, paigalseis"],
    ["praktilisus, hoolitsus, mugavus, rahaline turvalisus", "töö ja kodu tasakaalutus, ülehoolitsemine"],
    ["jõukus, ettevõtlus, stabiilsus, distsipliin", "ahnus, liigne kontroll, materialism"],
  ],
};

// Dekaadid (Golden Dawn): masti kaardid 2–10 → märk ja dekaadi planeet
const DECANS = {
  sauad: { 2: "Jäär / Marss", 3: "Jäär / Päike", 4: "Jäär / Veenus", 5: "Lõvi / Saturn", 6: "Lõvi / Jupiter", 7: "Lõvi / Marss", 8: "Ambur / Merkuur", 9: "Ambur / Kuu", 10: "Ambur / Saturn" },
  karikad: { 2: "Vähk / Veenus", 3: "Vähk / Merkuur", 4: "Vähk / Kuu", 5: "Skorpion / Marss", 6: "Skorpion / Päike", 7: "Skorpion / Veenus", 8: "Kalad / Saturn", 9: "Kalad / Jupiter", 10: "Kalad / Marss" },
  moogad: { 2: "Kaalud / Kuu", 3: "Kaalud / Saturn", 4: "Kaalud / Jupiter", 5: "Veevalaja / Veenus", 6: "Veevalaja / Merkuur", 7: "Veevalaja / Kuu", 8: "Kaksikud / Jupiter", 9: "Kaksikud / Marss", 10: "Kaksikud / Päike" },
  mundid: { 2: "Kaljukits / Jupiter", 3: "Kaljukits / Marss", 4: "Kaljukits / Päike", 5: "Sõnn / Merkuur", 6: "Sõnn / Kuu", 7: "Sõnn / Saturn", 8: "Neitsi / Päike", 9: "Neitsi / Veenus", 10: "Neitsi / Merkuur" },
};

const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

export const DECK = [
  ...MAJOR.map(([n, et, ru, en, astro, element, upright, reversed]) => ({
    id: `m${String(n).padStart(2, "0")}`,
    arcana: "suur",
    number: n,
    numeral: ROMAN[n],
    names: { et, ru, en },
    name: et,
    suit: null,
    element,
    astro,
    upright,
    reversed,
  })),
  ...Object.entries(SUITS).flatMap(([suitId, s]) =>
    RANKS.map((r, i) => ({
      id: `${suitId}-${String(r.n).padStart(2, "0")}`,
      arcana: "väike",
      number: r.n,
      numeral: r.n <= 10 ? (r.n === 1 ? "Äss" : String(r.n)) : r.et,
      names: { et: `${s.etGen} ${r.et}`, ru: `${r.ru} ${s.ruGen}`, en: `${r.en} of ${s.en}` },
      name: `${s.etGen} ${r.et}`,
      suit: suitId,
      court: Boolean(r.court),
      rankTheme: r.theme,
      element: s.element,
      astro: DECANS[suitId][r.n] || (r.n === 1 ? `${s.element} (elemendi juur)` : null),
      upright: MINOR_KEYWORDS[suitId][i][0],
      reversed: MINOR_KEYWORDS[suitId][i][1],
    }))
  ),
];

const BY_ID = new Map(DECK.map((c) => [c.id, c]));
export const cardById = (id) => BY_ID.get(id);
export const majorByNumber = (n) => BY_ID.get(`m${String(n).padStart(2, "0")}`);
