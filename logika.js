'use strict';
// Čista logika (datumi, XP, nivoi, vreme) – koristi je aplikacija i test.js.

const XP_STAVKA = 10;
const XP_USPEH = 25;
const DAN_MIN = 24 * 60;

// Redosled boja je i redosled u grafikonu (razlikuju se i kod daltonizma).
const KATEGORIJE = [
  { id: 'san', ime: 'San', boja: '#338ced' },
  { id: 'trening', ime: 'Trening', boja: '#e76624' },
  { id: 'ucenje', ime: 'Učenje', boja: '#00a888' },
  { id: 'posao', ime: 'Posao / škola', boja: '#d28e05' },
  { id: 'skrol', ime: 'Skrolovanje', boja: '#e24d8b' },
  { id: 'razonoda', ime: 'Razonoda', boja: '#0aac23' },
];
// Svoje aktivnosti: najviše dve, jer bi deveta boja u grafikonu ličila na neku od ovih.
const DODATNE_BOJE = ['#9887ef', '#eb6263'];
const novaAktivnost = (aktivnosti, ime, id) => {
  const boja = DODATNE_BOJE.find((b) => !aktivnosti.some((a) => a.boja === b));
  return boja ? { id, ime, boja } : null;
};

// oprema: šta tvoj teniser dobija na tom nivou (crta se u Karijeri i na terenu, ostaje i posle)
const NIVOI = [
  { xp: 0, ime: 'Početnik', opis: 'Svaki šampion je krenuo od nule.', oprema: 'reket' },
  { xp: 60, ime: 'Nikola Tesla', opis: 'Radoznalost i upornost.', oprema: 'traka za glavu' },
  { xp: 150, ime: 'Brus Li', opis: 'Disciplina tela i uma.', oprema: 'znojnica' },
  { xp: 300, ime: 'Marija Kiri', opis: 'Strpljenje i istraživanje.', oprema: 'majica sa prugom' },
  { xp: 500, ime: 'Novak Đoković', opis: 'Mirna glava kad je najteže.', oprema: 'patike' },
  { xp: 800, ime: 'Muhamed Ali', opis: 'Vera u sebe.', oprema: 'kačket' },
  { xp: 1200, ime: 'Kobi Brajant', opis: 'Rad kad niko ne gleda.', oprema: 'naočare za sunce' },
  { xp: 1700, ime: 'Leonardo da Vinči', opis: 'Učenje bez granica.', oprema: 'torba za rekete' },
  { xp: 2500, ime: 'Marko Aurelije', opis: 'Vlast nad samim sobom.', oprema: 'rezervna loptica' },
  { xp: 3500, ime: 'Legenda', opis: 'Tvoj sopstveni nivo.', oprema: 'pehar' },
];

// "Umesto skrola": kratko, bez telefona, može odmah. Poređano izmešano (vežba, telo, glava, kuća), da trojke budu raznolike.
const PREDLOZI = [
  '10 sklekova', 'Čaša vode', 'Pročitaj 10 strana', 'Pospremi krevet', 'Prošetaj 10 minuta',
  '20 čučnjeva', 'Pojedi voćku', 'Nauči 5 novih reči', 'Sredi radni sto', 'Izađi na vazduh 5 minuta',
  'Plank 45 sekundi', 'Skuvaj čaj', 'Napiši plan za sutra', 'Operi sudove', 'Popni se uz stepenice',
  '30 forhenda u prazno', 'Umij se hladnom vodom', 'Zapiši 3 dobre stvari od danas', 'Sredi jednu fioku', 'Pozovi nekog dragog',
  'Vijača 3 minuta', '10 dubokih udaha', 'Uči 15 minuta', 'Iznesi smeće', 'Gledaj kroz prozor 2 minuta',
  '30 trbušnjaka', 'Masiraj vrat i ramena', 'Nacrtaj nešto što vidiš', 'Zalij cveće', 'Pusti album i samo slušaj',
  '50 udaraca loptom o zid', 'Istezanje 5 minuta', 'Napiši 5 rečenica u dnevnik', 'Složi garderobu', 'Spremi torbu za sutra',
  '15 iskoraka po nozi', 'Minut na jednoj nozi', '30 bekhenda u prazno', 'Očisti patike', '15 minuta posla koji odlažeš',
];

// n predloga od mesta `krug`, bez onih koji su već na listi; isti krug daje iste predloge (ne skaču pri svakom crtanju).
const izborPredloga = (zauzeto, krug, n = 3) => {
  const slobodni = PREDLOZI.filter((t) => !zauzeto.includes(t));
  return Array.from({ length: Math.min(n, slobodni.length) }, (_, i) => slobodni[(krug + i) % slobodni.length]);
};

// Narodne poslovice i naše rečenice – bez citata pripisanih stvarnim ljudima.
const PORUKE = [
  'Zrno po zrno – pogača.',
  'Kap po kap kamen dube.',
  'Bez muke nema nauke.',
  'Ko rano rani, dve sreće grabi.',
  'Telefon može da čeka. Tvoj život ne.',
  'Urađeno je bolje od savršenog.',
  'Mali korak danas, navika sutra.',
  'Skrol 0 : 1 Ti.',
  'Još jedna manje, još jedan korak više.',
  'Teško na treningu, lako na utakmici.',
  // ko postaješ, ne samo šta si uradio
  'Svaka kvačica je glas za novog tebe.',
  'Stari ja bi odložio. Ti nisi.',
  'Ovako izgleda neko ko drži reč.',
];

const dva = (n) => String(n).padStart(2, '0');
const kljuc = (d) => `${d.getFullYear()}-${dva(d.getMonth() + 1)}-${dva(d.getDate())}`;
const uDatum = (k) => {
  const [g, m, d] = k.split('-').map(Number);
  return new Date(g, m - 1, d);
};
const pomeri = (k, n) => {
  const d = uDatum(k);
  d.setDate(d.getDate() + n);
  return kljuc(d);
};
const danUNedelji = (k) => (uDatum(k).getDay() + 6) % 7; // 0 = ponedeljak

// Obrisana stavka (to) nestaje od tog dana, ali ostaje u istoriji.
const vidljive = (stavke, k, uradjeno = {}) =>
  stavke.filter((s) => (s.from <= k && (!s.to || k < s.to)) || s.id in uradjeno);

// XP se broji od početka (pocetak); ranije kvačice i uspesi ostaju samo u istoriji.
const ukupnoXp = (s) => {
  const od = s.pocetak || '';
  return Object.entries(s.done).reduce((n, [k, dan]) => (k >= od ? n + Object.keys(dan).length : n), 0) * XP_STAVKA +
    s.wins.filter((w) => !od || w.date >= od).length * XP_USPEH;
};

const nivoZa = (xp) => {
  const i = NIVOI.findLastIndex((n) => xp >= n.xp);
  return { ...NIVOI[i], i, sledeci: NIVOI[i + 1] || null };
};

// Zbir svih kategorija ne može preko 24 h, a nijedna ispod nule.
const dodajMinute = (dan, kat, delta) => {
  const ostalo = Object.entries(dan).reduce((n, [k, v]) => (k === kat ? n : n + v), 0);
  const novo = Math.max(0, Math.min((dan[kat] || 0) + delta, DAN_MIN - ostalo));
  return { ...dan, [kat]: novo };
};

const trajanje = (min) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
};

// Faze se smenjuju same, preko from/to datuma vežbi. Nedelje se broje od prvog ponedeljka.
const planStavke = (faze, danas, oznaka) => {
  const planOd = pomeri(danas, (7 - danUNedelji(danas)) % 7);
  let kraj = planOd;
  const stavke = faze.flatMap((f, fi) => {
    const from = fi ? kraj : danas;
    const to = f.dana ? (kraj = pomeri(kraj, f.dana)) : undefined;
    return Object.entries(f.dani).flatMap(([day, vezbe]) =>
      vezbe.map((text, i) => ({ id: `plan-${oznaka}-${fi}-${day}-${i}`, text, day: Number(day), from, ...(to && { to }) })));
  });
  return { planOd, stavke };
};

const fazaZa = (faze, planOd, k) => {
  let kraj = planOd;
  return faze.find((f) => !f.dana || k < (kraj = pomeri(kraj, f.dana)));
};

const novoStanje = (danas) => ({
  v: 1,
  pocetak: danas,
  habits: ['Čitaj 20 minuta', 'Prošetaj 30 minuta', 'Nauči jednu novu stvar'].map((text, i) => ({
    id: `h${i}`,
    text,
    from: danas,
  })),
  training: [],
  tasks: {},
  done: {},
  time: {},
  timer: null,
  notes: [],
  wins: [],
  igra: {},
  rekord: 0,
});

// ---------- meč protiv „Starog ja“: ko prvi do 100 osvaja turnir ----------
const CILJ = 100;
const TERENI = ['beton', 'trava', 'dvorana', 'sljaka'];
const IME_TERENA = { beton: 'Beton', trava: 'Trava', dvorana: 'Dvorana', sljaka: 'Šljaka' };
const BODOVI = { tik: 1, rekord: 3, uspeh: 3 };

const noviMec = (danas) => ({ ti: 0, pro: 0, od: danas, zatvoren: pomeri(danas, -1) });
const poeniSkrola = (min) => Math.floor((min || 0) / 15); // svakih 15 min skrola = poen za Starog ja
const dodajPoene = (m, ti, pro) => ({ ...m, ti: Math.max(0, m.ti + ti), pro: Math.max(0, m.pro + pro) });
const pobednik = (m) => (m.ti >= CILJ && m.ti >= m.pro ? 'ti' : m.pro >= CILJ ? 'pro' : null);
const terenZa = (turniri = []) => TERENI[turniri.filter((t) => t.pobeda).length % TERENI.length];

// Nov početak: meč, turniri i XP kreću od dana `od`; kvačice, vreme i dnevnik ostaju u istoriji.
const kreniOd = (s, od) => ({ ...s, pocetak: od, mec: noviMec(od), kazne: {}, turniri: (s.turniri || []).filter((t) => t.datum >= od) });

// Završen dan: nedovršeno ide Starom ja (2 po stavci, 10 za preskočen trening), dan bez ijedne kvačice ti oduzima 10.
const kaznaDana = ({ stavki, stavkiUradjeno, trening, treningUradjeno }) => ({
  ti: stavki + trening > 0 && stavkiUradjeno + treningUradjeno === 0 ? -10 : 0,
  pro: 2 * (stavki - stavkiUradjeno) + (trening > 0 && treningUradjeno === 0 ? 10 : 0),
});

// shortcut: kažnjava najviše 7 poslednjih dana, da povratak posle duge pauze ne bude nemoguć.
const daniZaZatvaranje = (zatvoren, od, danas) => {
  const dani = [];
  for (let k = [pomeri(zatvoren, 1), od, pomeri(danas, -7)].sort().at(-1); k < danas; k = pomeri(k, 1)) dani.push(k);
  return dani;
};

// Provera uvezene/učitane kopije pre nego što zameni podatke.
const ispravnoStanje = (s) => {
  const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const stavke = (a) =>
    Array.isArray(a) && a.every((x) => obj(x) && typeof x.id === 'string' && typeof x.text === 'string');
  const brojevi = (o) => obj(o) && Object.values(o).every(Number.isFinite);
  const zapis = (z) =>
    obj(z) && typeof z.ime === 'string' && obj(z.cilj) && brojevi({ a: z.cilj.serije, b: z.cilj.pon }) &&
    Array.isArray(z.sets) && z.sets.length > 0 && z.sets.every((x) => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite));
  return (
    obj(s) &&
    s.v === 1 &&
    [s.habits, s.training, s.notes, s.wins].every(stavke) &&
    obj(s.tasks) && Object.values(s.tasks).every(stavke) &&
    obj(s.done) && Object.values(s.done).every(obj) &&
    obj(s.time) && Object.values(s.time).every(brojevi) &&
    (s.timer === null || (obj(s.timer) && typeof s.timer.kat === 'string' && Number.isFinite(s.timer.start))) &&
    brojevi(s.igra) &&
    Number.isFinite(s.rekord) &&
    (s.planOd === undefined || /^\d{4}-\d{2}-\d{2}$/.test(s.planOd)) &&
    (s.pocetak === undefined || /^\d{4}-\d{2}-\d{2}$/.test(s.pocetak)) &&
    (s.aktivnosti === undefined || (Array.isArray(s.aktivnosti) && s.aktivnosti.length <= DODATNE_BOJE.length &&
      s.aktivnosti.every((a) => obj(a) && /^a-[a-z0-9]+$/.test(a.id) && typeof a.ime === 'string' && DODATNE_BOJE.includes(a.boja)))) &&
    (s.zamene === undefined || (obj(s.zamene) && Object.values(s.zamene).every(obj))) &&
    (s.stalne === undefined || obj(s.stalne)) &&
    (s.mec === undefined || (obj(s.mec) && brojevi({ a: s.mec.ti, b: s.mec.pro }) && [s.mec.od, s.mec.zatvoren].every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) &&
      (s.mec.baza === undefined || (obj(s.mec.baza) && brojevi({ a: s.mec.baza.ti, b: s.mec.baza.pro }))))) &&
    (s.turniri === undefined || (Array.isArray(s.turniri) && s.turniri.every((t) => obj(t) && TERENI.includes(t.teren) && brojevi({ a: t.ti, b: t.pro }) && /^\d{4}-\d{2}-\d{2}$/.test(t.datum) && typeof t.pobeda === 'boolean'))) &&
    (s.kazne === undefined || (obj(s.kazne) && Object.values(s.kazne).every(brojevi))) &&
    (s.log === undefined || (obj(s.log) && Object.values(s.log).every((dan) => obj(dan) && Object.values(dan).every(zapis))))
  );
};

if (typeof module !== 'undefined') {
  module.exports = {
    KATEGORIJE, DODATNE_BOJE, novaAktivnost, NIVOI, PREDLOZI, izborPredloga, kljuc, pomeri, danUNedelji, vidljive, ukupnoXp, nivoZa,
    dodajMinute, trajanje, novoStanje, ispravnoStanje,
    planStavke, fazaZa, CILJ, TERENI, noviMec, poeniSkrola, dodajPoene, pobednik, terenZa, kreniOd, kaznaDana, daniZaZatvaranje,
  };
}
