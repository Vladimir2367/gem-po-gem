'use strict';
// ishrana.js, ormar.js, sala.js i obim.js se u pregledaču učitavaju pre ovog fajla; u testovima ih učitava require.
const ISH = typeof module !== 'undefined' ? require('./ishrana.js') : ISHRANA;
const ORM = typeof module !== 'undefined' ? require('./ormar.js') : ORMAR;
const SAL = typeof module !== 'undefined' ? require('./sala.js') : SALA;
const OBI = typeof module !== 'undefined' ? require('./obim.js') : OBIM;
const SEZ = typeof module !== 'undefined' ? require('./sezona.js') : SEZONA;
const FOK = typeof module !== 'undefined' ? require('./fokus.js') : FOKUS;
const GOD = typeof module !== 'undefined' ? require('./godina.js') : GODINA;
const PAR = typeof module !== 'undefined' ? require('./pare.js') : PARE;
const LJU = typeof module !== 'undefined' ? require('./ljudi.js') : LJUDI;
// Čista logika (datumi, XP, nivoi, vreme) – koristi je aplikacija i test.js.

const XP_STAVKA = 10;
const XP_USPEH = 25;
const DAN_MIN = 24 * 60;
const USPEHA_DNEVNO = 3; // više uspeha se upisuje, ali ne donosi ni poene ni XP
const SAN_CILJ = 7 * 60;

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

// oprema: komplet koji nivo donosi u ormar (ORMAR.KOMPLETI, isti redosled)
const NIVOI = [
  { xp: 0, ime: 'Početnik', opis: 'Svaki šampion je krenuo od nule.', oprema: 'početni komplet' },
  { xp: 60, ime: 'Nikola Tesla', opis: 'Radoznalost i upornost.', oprema: 'majica bez rukava i bela traka' },
  { xp: 150, ime: 'Brus Li', opis: 'Disciplina tela i uma.', oprema: 'plavi komplet' },
  { xp: 300, ime: 'Marija Kiri', opis: 'Strpljenje i istraživanje.', oprema: 'komplet za travu' },
  { xp: 500, ime: 'Novak Đoković', opis: 'Mirna glava kad je najteže.', oprema: 'krem komplet' },
  { xp: 800, ime: 'Muhamed Ali', opis: 'Vera u sebe.', oprema: 'crveni komplet' },
  { xp: 1200, ime: 'Kobi Brajant', opis: 'Rad kad niko ne gleda.', oprema: 'komplet „Loptica“' },
  { xp: 1700, ime: 'Leonardo da Vinči', opis: 'Učenje bez granica.', oprema: 'komplet „Suton“' },
  { xp: 2500, ime: 'Marko Aurelije', opis: 'Vlast nad samim sobom.', oprema: 'komplet „Ponoć“' },
  { xp: 3500, ime: 'Legenda', opis: 'Tvoj sopstveni nivo.', oprema: 'zlatni komplet' },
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
  'Sedi uz zid 45 sekundi', 'Istuširaj se', 'Ponovi gradivo od juče', 'Usisaj sobu', 'Idi peške do prodavnice',
  'Vis na šipki 30 sekundi', 'Pojedi nešto sa proteinom', 'Pročitaj jedan članak do kraja', 'Operi veš', 'Prošetaj bez slušalica',
  'Boks u prazno 2 minuta', 'Pripremi užinu za sutra', 'Skiciraj jedan dizajn duksa', 'Obriši prašinu', 'Pogledaj nebo 3 minuta',
  '40 skokova u mestu', 'Istegni kukove 3 minuta', 'Pročitaj stranu na engleskom', 'Odnesi nešto što ne koristiš', 'Porazgovaraj sa ukućanima',
  '5 sporih zgibova', 'Legni na pod i diši 2 minuta', 'Isplaniraj sutrašnji trening', 'Zameni posteljinu', 'Uradi nešto lepo za nekog',
  'Čučanj u mestu 60 sekundi', 'Pojedi obrok bez ekrana', 'Zapiši šta te muči', 'Pripremi odeću za sutra', 'Odšetaj do kraja ulice i nazad',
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
  'Ko radi, ne boji se gladi.',
  'Polako se daleko stiže.',
  'Gvožđe se kuje dok je vruće.',
  'Vežba čini majstora.',
  'Svaki početak je težak. Ovaj je iza tebe.',
  // teniski
  'Poen po poen. Gem po gem.',
  'Čist forhend. Stari ja nije ni krenuo.',
  'Brejk! Uzeo si mu servis.',
  'Još jedan poen u tvojoj koloni.',
  'Stari ja gleda sa klupe.',
  'Ne gledaj semafor. Igraj sledeći poen.',
  'Jedan poen ne dobija meč. Sto poena da.',
  'Loptica je okrznula mrežu i prošla. Tvoj poen.',
  'Stari ja traži tajm-aut.',
  'Pogođena linija.',
  'Dobar servis. Sad drži ritam.',
  // navika i ko postaješ
  'Nije motivacija. Navika je.',
  'Danas si glasao za sebe.',
  'Lakše je nastaviti nego početi ispočetka.',
  'Uradio si ono što si rekao. To je retko.',
  'Niko ne gleda, a ti ipak radiš.',
  'Mali poeni prave veliki rezultat.',
  'Fokus. Sledeća stavka.',
  'Skrol nikad nije doneo poen.',
  'Dok drugi skroluju, ti igraš.',
  'Prst na kvačici, ne na ekranu.',
  'Umor prolazi. Kvačica ostaje.',
  'Sutrašnji ti će ti zahvaliti.',
  'Pola posla je bilo da kreneš.',
  'Bolje jedna urađena nego deset planiranih.',
  'Telefon je izgubio ovaj poen.',
  'Ritam je tvoj. Ne puštaj ga.',
];

const trajePoruka = (tekst) => Math.min(9000, 5000 + Math.max(0, tekst.length - 30) * 70);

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
  const uspehaPoDanu = {};
  s.wins.forEach((w) => { if (!od || w.date >= od) uspehaPoDanu[w.date] = (uspehaPoDanu[w.date] || 0) + 1; });
  return Object.entries(s.done).reduce((n, [k, dan]) => (k >= od ? n + Object.keys(dan).reduce((a, id) => a + (s.tez?.[k]?.[id] ?? 1), 0) : n), 0) * XP_STAVKA +
    Object.values(uspehaPoDanu).reduce((n, broj) => n + Math.min(broj, USPEHA_DNEVNO), 0) * XP_USPEH;
};

const nivoZa = (xp) => {
  const i = NIVOI.findLastIndex((n) => xp >= n.xp);
  return { ...NIVOI[i], i, sledeci: NIVOI[i + 1] || null };
};

// Tvoj teniser posle loše noći (0 = 7 h i više, 1 = 5 h i manje), po poslednjem upisanom snu (danas ili juče).
const umorLika = (s, danas) => {
  const san = s.time[danas]?.san || s.time[pomeri(danas, -1)]?.san;
  return san > 0 ? Math.min(1, Math.max(0, (SAN_CILJ - san) / 120)) : 0;
};
// San jednog dana (s.time[k].san) je noć i popodnevna dremka zajedno, pa svuda važi zbir; koliko je od toga dremka, stoji u s.dremka[k].
const dremkaDana = (s, k) => Math.min(s.dremka?.[k] || 0, s.time[k]?.san || 0);
const nocDana = (s, k) => (s.time[k]?.san || 0) - dremkaDana(s, k);
// Obična noć: sredina poslednjih sedam upisanih (bar tri u dve nedelje), na 15 min. Ujutru je to predlog za jedan dodir.
const obicnaNoc = (s, danas) => {
  const n = [];
  for (let i = 1; i <= 14 && n.length < 7; i++) { const v = nocDana(s, pomeri(danas, -i)); if (v > 0) n.push(v); }
  return n.length < 3 ? 0 : Math.round(n.sort((a, b) => a - b)[Math.floor(n.length / 2)] / 15) * 15;
};
// Dremka posle kratke noći: sat i po je pun ciklus i najviše vrati, a što je kasnije, to kraće; posle 17 h kvari noć. Kad malo fali, dosta je 25 min.
// Izvori: Lastella 2021 (20–90 min, 13–16 h), Souabni 2021 (oko 90 min kad fali sna), Mesas 2023 (bar sat pauze pre napora).
const predlogDremke = (s, danas, sat) => {
  const san = s.time[danas]?.san || 0;
  if (!(san > 0) || san >= SAN_CILJ || sat < 12 || sat >= 17) return 0;
  return SAN_CILJ - san <= 35 || sat >= 16.5 ? 25 : sat < 15.5 ? 90 : 45;
};
// Ocena dana u Kraju dana (1–5) i šta ide uz bolje dane: trening, san od 7 h, skrol do 30 min (posle 14 ocenjenih dana).
const OCENE = ['Loš', 'Slab', 'Okej', 'Dobar', 'Odličan'];
const staDize = (s) => {
  const dani = Object.entries(s.ocene || {});
  if (dani.length < 14) return null;
  const prosek = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const trening = new Set(s.training.map((t) => t.id));
  return [
    ['trening', (k) => Object.keys(s.done[k] || {}).some((id) => trening.has(id))],
    ['san od 7 sati', (k) => (s.time[k]?.san || 0) >= SAN_CILJ],
    ['skrol do 30 min', (k) => s.time[k]?.skrol !== undefined && s.time[k].skrol <= 30],
  ].flatMap(([ime, uz]) => {
    const da = dani.filter(([k]) => uz(k)).map(([, o]) => o);
    const ne = dani.filter(([k]) => !uz(k)).map(([, o]) => o);
    return da.length >= 3 && ne.length >= 3 ? [{ ime, razlika: prosek(da) - prosek(ne) }] : []; // premalo dana na jednoj strani: nema poređenja
  }).sort((a, b) => Math.abs(b.razlika) - Math.abs(a.razlika));
};

// Stari ja na terenu: kad vodiš bar 10, nervozan je; kad on vodi bar 10, zavalio se sa telefonom.
const raspolozenjeStarog = (mec) => (mec.ti - mec.pro >= 10 ? 'nervozan' : mec.pro - mec.ti >= 10 ? 'zavaljen' : 'miran');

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

// Listovi su izbačeni iz plana (2026-12-15): već učitane vežbe iz plana nestaju od danas, urađene ostaju u istoriji.
// Dira samo vežbe iz plana (id plan-…), ne one koje je korisnik sam upisao.
const bezListova = (training, danas) => training.map((t) =>
  (t.id.startsWith('plan-') && /^Listovi/.test(t.text) && !(t.to <= danas) ? { ...t, to: danas } : t));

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

// Nova verzija plana u već učitan plan: stare vežbe iz plana nestaju od `od`, nove kreću od `od`.
// Faze ostaju poravnate sa prvim učitavanjem (planOd), urađeno ostaje u istoriji, ručno upisane vežbe se ne diraju.
const zameniPlan = (training, faze, planOd, od, oznaka) => [
  ...training.map((t) => (t.id.startsWith('plan-') && !(t.to <= od) ? { ...t, to: od } : t)),
  ...planStavke(faze, planOd, oznaka).stavke.filter((t) => !(t.to <= od)).map((t) => (t.from < od ? { ...t, from: od } : t)),
];

const fazaZa = (faze, planOd, k) => {
  let kraj = planOd;
  return faze.find((f) => !f.dana || k < (kraj = pomeri(kraj, f.dana)));
};

const novoStanje = (danas) => ({
  v: 1,
  pocetak: danas,
  skrolOd: danas,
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
const BODOVI = { tik: 1, rekord: 3, uspeh: 3, san: 2, bezSkrola: 4, ceoTrening: 3, duel: 2 };

// Težina stavke: lako 1, srednje 2, teško 3 poena. Nova stavka nosi 1, a više se bira dodirom na crtice.
// Kvačica pamti težinu u trenutku štikliranja (s.tez), pa promena važi od sledeće kvačice, ne unazad.
const TEZINE = ['', 'lako', 'srednje', 'teško'];
// Jutarnja lista koju svako dobije od početka (može da se menja kao i ostale stavke). Suplemente pita Kraj dana.
const JUTRO = ['Umij se', 'Popij 500 ml vode', 'Napravi plan dana'];

// Dani između dva datuma (prelaz na letnje vreme ne smeta: zaokružuje se).
const danaIzmedju = (a, b) => Math.round((uDatum(b) - uDatum(a)) / 864e5);
// Kosa tvog tenisera: 0 odmah posle šišanja, 1 posle šest nedelja. Podsetnik da zakažeš: na svakih 12 dana.
const SISANJE_DANA = 12;
const kosaZa = (s, danas) => (s.sisanje ? Math.min(1, Math.max(0, danaIzmedju(s.sisanje, danas) / 42)) : 0);

const noviMec = (danas) => ({ ti: 0, pro: 0, od: danas, zatvoren: pomeri(danas, -1), pomak: { ti: 0, pro: 0 } });
const poeniSkrola = (min) => Math.floor((min || 0) / 15); // svakih 15 min skrola = poen za Starog ja
// Zamka za skrol: iPhone Prečica javlja svako otvaranje Instagrama, TikToka… Prva tri u danu su besplatna (poruke, posao),
// svako sledeće je poen za Starog ja, najviše 10 dnevno. Isto pravilo piše u api/zamka.mjs (tekst obaveštenja).
const ZAMKA = { slobodno: 3, najvise: 10 };
const poeniZamke = (n = 0) => Math.min(ZAMKA.najvise, Math.max(0, n - ZAMKA.slobodno));
// Plan spavanja: koliko sna (min) i kad ustaješ; krevet je ustajanje minus san, i može da padne pre ponoći.
const SAN_CILJEVI = [420, 450, 480, 510];
const uMinute = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const uSat = (m) => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
const krevetZa = (san) => uSat(uMinute(san.ustajanje) - san.cilj);
// Niz noći sa bar 7 h (san se upisuje na dan posle noći): od danas, ili od juče dok jutros još nije upisan.
const nizSna = (s, danas) => {
  let n = 0;
  let k = s.time[danas]?.san ? danas : pomeri(danas, -1);
  while ((s.time[k]?.san || 0) >= SAN_CILJ) { n++; k = pomeri(k, -1); }
  return n;
};
// Poeni iz upisanog vremena jednog dana. Na dan tajm-auta Stari ja ne dobija ništa.
const poeniVremena = (dan = {}, pauza = false) => ({
  ti: dan.san >= SAN_CILJ ? BODOVI.san : 0,
  pro: pauza ? 0 : poeniSkrola(dan.skrol),
});
const poeniUspeha = (wins, k) => BODOVI.uspeh * Math.min(wins.filter((w) => w.date === k).length, USPEHA_DNEVNO);
// Poeni jednog dana bez kazni (kazne se sabiraju kad se dan završi). Kvačica nosi zapamćenu težinu (s.tez), inače 1;
// ceo odrađen trening nosi još 3, zapamćeno u s.tez[dan]._trening kad je štiklirana poslednja vežba (kasnije dodavanje ili
// brisanje vežbe ne menja već osvojeno, pa se meč ne razilazi sa danom). Stari uspesi ostaju u istoriji, novih nema.
const poeniZaDan = (s, k) => {
  const pauza = s.tajmaut?.includes(k);
  const v = poeniVremena(s.time[k], pauza);
  const rekorda = Object.values(s.log?.[k] || {}).filter((z) => z.rekord).length;
  const u = s.done[k] || {};
  const kvacice = Object.keys(u).reduce((n, id) => n + (s.tez?.[k]?.[id] ?? BODOVI.tik), 0);
  const ceo = s.tez?.[k]?._trening ? BODOVI.ceoTrening : 0;
  const duel = s.dueli?.[k]?.pobeda ? BODOVI.duel : 0;
  const fokus = FOK.poeni(s.fokus?.dani?.[k]);
  return { ti: kvacice + duel + poeniUspeha(s.wins, k) + BODOVI.rekord * rekorda + ceo + v.ti + fokus.ti, pro: v.pro + (pauza ? 0 : poeniZamke(s.zamka?.[k]) + fokus.pro) };
};
const dodajPoene = (m, ti, pro) => ({ ...m, ti: Math.max(0, m.ti + ti), pro: Math.max(0, m.pro + pro) });
const pobednik = (m) => (m.ti >= CILJ && m.ti >= m.pro ? 'ti' : m.pro >= CILJ ? 'pro' : null);
const terenZa = (turniri = []) => TERENI[turniri.filter((t) => t.pobeda).length % TERENI.length];

// Nov početak: meč, turniri i XP kreću od dana `od`; kvačice, vreme i dnevnik ostaju u istoriji.
const kreniOd = (s, od) => ({ ...s, pocetak: od, mec: noviMec(od), kazne: {}, turniri: (s.turniri || []).filter((t) => t.datum >= od) });

// Poslednji dan niza tajm-auta koji počinje od k (bolest može da traje više dana).
const tajmautDo = (s, k) => {
  let d = k;
  while (s.tajmaut?.includes(pomeri(d, 1))) d = pomeri(d, 1);
  return d;
};
// Merenje se traži za vikend, a ostalim danima ujutru kad je prošlo bar tri dana: par merenja nedeljno je dovoljno da se kroz skokove
// vode vidi kuda težina stvarno ide (ishrana.js, izVage).
const trebaMerenje = (tezina, danas, sat = 12) => {
  const posl = Object.keys(tezina || {}).filter((k) => k <= danas).sort().at(-1);
  const proslo = posl ? danaIzmedju(posl, danas) : 99;
  return danUNedelji(danas) >= 5 ? proslo >= 2 : Boolean(posl) && sat < 11 && proslo >= 3;
};

// Završen dan: nedovršeno ide Starom ja (2 po stavci, 10 za preskočen trening, 4 za neupisan skrol),
// dan bez ijedne kvačice ti oduzima 10. Na dan tajm-auta nema kazni.
const LOS_DAN_MINIMUM = 3;
const kaznaDana = ({ stavki, stavkiUradjeno, trening, treningUradjeno, skrolUpisan = true, pauza = false, los = false }) => (pauza ? { ti: 0, pro: 0 } : los ? { ti: 0, pro: skrolUpisan ? 0 : BODOVI.bezSkrola } : {
  ti: stavki + trening > 0 && stavkiUradjeno + treningUradjeno === 0 ? -10 : 0,
  pro: 2 * (stavki - stavkiUradjeno) + (trening > 0 && treningUradjeno === 0 ? 10 : 0) + (skrolUpisan ? 0 : BODOVI.bezSkrola),
});

// Trening pomeren prevlačenjem: S.pomereno[dan iz plana] = dan kad se radi, pre ili posle njega. Dan iz plana je tada slobodan
// (nema kazne), a urađene vežbe uvek ostaju na danu kad su urađene i ne ponavljaju se.
const treninziDana = (s, k) => {
  const p = s.pomereno || {};
  const u = s.done[k] || {};
  const iz = (d, uradjeno) => vidljive(s.training.filter((t) => t.day === danUNedelji(d)), d, uradjeno);
  // već urađeno nekog dana između dana iz plana i ovog (isti dan druge nedelje ima iste oznake, pa se preskače)
  const drugde = (d, id) => {
    for (let x = d < k ? d : k; x <= (d < k ? k : d); x = pomeri(x, 1)) if (x !== k && id in (s.done[x] || {}) && (x === d || danUNedelji(x) !== danUNedelji(d))) return true;
    return false;
  };
  const lista = p[k] ? [] : iz(k, u);
  for (const d of Object.keys(p).filter((x) => p[x] === k).sort()) lista.push(...iz(d, {}).filter((t) => !lista.some((x) => x.id === t.id) && !drugde(d, t.id)));
  return [...lista, ...s.training.filter((t) => t.id in u && !lista.some((x) => x.id === t.id))];
};
const nedeljaKraj = (k) => pomeri(k, 6 - danUNedelji(k));
// Pomera trening sa dana `od` na `na`, bilo gde. Napred: ako je tamo već neurađen trening, on i svi iza njega idu dan kasnije, do kraja te
// nedelje, a ako nema mesta rade se zajedno. Unazad: zamene mesta. Vraća novo S.pomereno (staro ostaje za „Vrati“).
const pomeriTrening = (s, od, na) => {
  const p = { ...(s.pomereno || {}) };
  const plan = (k) => s.training.filter((t) => t.day === danUNedelji(k) && t.from <= k && (!t.to || k < t.to));
  const naDanu = (k) => [...(p[k] || !plan(k).length ? [] : [k]), ...Object.keys(p).filter((d) => p[d] === k)];
  const ceka = (k) => naDanu(k).filter((d) => plan(d).some((t) => !(t.id in (s.done[k] || {})) && !(t.id in (s.done[d] || {}))));
  let lanac = [[naDanu(od), na]];
  if (na < od) lanac.push([ceka(na), od]);
  else for (let tu = ceka(na), k = pomeri(na, 1); tu.length; tu = ceka(k), k = pomeri(k, 1)) {
    if (k > nedeljaKraj(na)) { lanac = lanac.slice(0, 1); break; }
    lanac.push([tu, k]);
  }
  for (const [izvori, k] of lanac) for (const d of izvori) p[d] = k;
  for (const d of Object.keys(p)) if (p[d] === d) delete p[d];
  return p;
};
// Stavke koje važe za dan k (obrisane od tog dana nestaju, urađene ostaju).
const stavkeZa = (s, k) => ({
  habits: vidljive(s.habits, k, s.done[k]),
  tasks: [...(s.tasks[k] || [])].sort((a, b) => (a.time || '99').localeCompare(b.time || '99')),
  training: treninziDana(s, k),
});

// ---------- gem dana: svaki dan je jedan gem, četiri dela dana su četiri poena (15, 30, 40, gem) ----------
const POENI_GEMA = ['0', '15', '30', '40', 'gem'];
// Delovi dana, uvek ista četiri: jutro, trening (na dan odmora oporavak), umesto skrola, plan dana. `ima` = poen je osvojen.
const deloviDana = (s, k) => {
  const { habits, tasks, training } = stavkeZa(s, k);
  const u = s.done[k] || {};
  const broj = (a) => a.filter((x) => x.id in u).length;
  const deo = (id, ime, a, cilj) => ({ id, ime, ura: broj(a), od: a.length, cilj, ima: a.length > 0 && broj(a) >= cilj });
  const jutro = habits.filter((h) => h.jutro);
  const ostale = habits.filter((h) => !h.jutro);
  const san = s.time[k]?.san || 0;
  return [
    deo('jutro', 'Jutro', jutro, jutro.length),
    training.length ? deo('trening', 'Trening', training, Math.ceil((training.length * 2) / 3)) : { id: 'oporavak', ime: 'Oporavak', ura: san, od: SAN_CILJ, cilj: SAN_CILJ, ima: san >= SAN_CILJ },
    deo('navike', 'Umesto skrola', ostale, Math.ceil(ostale.length / 2)),
    deo('plan', 'Plan dana', tasks, Math.ceil((tasks.length * 2) / 3)),
  ];
};
// Stari ja uzima poen za svakih pola sata skrola i za svaka tri kažnjena otvaranja iz zamke. Na loš dan su tri urađene stvari dovoljne.
// Vraća { ti, pro (0–4), delovi, tvoj }; tvoj = gem je osvojen. Na dan tajm-auta se ne igra (null).
const gemDana = (s, k) => {
  if (s.tajmaut?.includes(k)) return null;
  const delovi = deloviDana(s, k);
  const los = Boolean(s.losDani?.includes(k)) && Object.keys(s.done[k] || {}).length >= LOS_DAN_MINIMUM;
  const ti = los ? 4 : delovi.filter((d) => d.ima).length;
  const pro = Math.min(4, Math.floor((s.time[k]?.skrol || 0) / 30) + Math.floor(poeniZamke(s.zamka?.[k]) / 3));
  // oba na četiri: izjednačenje, a gem uzimaš ako je urađeno baš sve
  const sve = delovi.every((d) => d.ura >= d.od);
  if (ti === 4 && (pro < 4 || sve || los)) return { ti, pro: Math.min(3, pro), delovi, tvoj: true };
  return { ti: Math.min(3, ti), pro: ti === 4 ? 3 : pro, delovi, tvoj: false };
};
// Osvojeni gemovi (S.gemovi) zaredom, do danas; današnji se računa čim je osvojen, a dok nije, niz traje od juče. Tajm-aut ga ne prekida.
const nizGemova = (s, danas) => {
  const g = s.gemovi || {};
  let k = g[danas] ? danas : pomeri(danas, -1);
  let n = 0;
  for (;;) {
    if (g[k]) n++;
    else if (!s.tajmaut?.includes(k)) return n;
    k = pomeri(k, -1);
  }
};
// Set nedelje: tvoji gemovi i dani koje je uzeo Stari ja (prošli dani bez gema, od početka i bez tajm-auta).
const setNedelje = (s, danas) => {
  const pon = pomeri(danas, -danUNedelji(danas));
  let ti = 0;
  let pro = 0;
  for (let k = pon; k <= danas; k = pomeri(k, 1)) {
    if (s.gemovi?.[k]) ti++;
    else if (k < danas && k >= (s.pocetak || '') && !s.tajmaut?.includes(k)) pro++;
  }
  return { ti, pro };
};

// ---------- stadion: sunce i publika ----------
// Izlazak i zalazak sunca u Beogradu za dan `d`, u minutima po satu telefona (NOAA jednačine, tačno na par minuta).
const BEOGRAD = [44.8, 20.47];
const sunceDana = (d) => {
  const rad = Math.PI / 180;
  const g = ((2 * Math.PI) / 365) * Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5);
  const jed = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const nagib = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const [sir, duz] = BEOGRAD;
  const ugao = Math.acos(Math.cos(90.833 * rad) / (Math.cos(sir * rad) * Math.cos(nagib)) - Math.tan(sir * rad) * Math.tan(nagib)) / rad;
  const pomak = -d.getTimezoneOffset();
  return { izlazak: 720 - 4 * (duz + ugao) - jed + pomak, zalazak: 720 - 4 * (duz - ugao) - jed + pomak };
};
// 'jutro' do oko dva sata posle izlaska, 'zalazak' od sat i četvrt pre zalaska, između 'dan', ostalo 'noc'.
const dobaDana = (d) => {
  const { izlazak, zalazak } = sunceDana(d);
  const m = d.getHours() * 60 + d.getMinutes();
  return m < izlazak - 25 || m >= zalazak + 30 ? 'noc' : m < izlazak + 130 ? 'jutro' : m < zalazak - 75 ? 'dan' : 'zalazak';
};
// Koliko je stadion pun (0–1): raste sa osvojenim gemovima zaredom i posle 30 dana je pun. Kad se niz prekine, ne odu svi:
// broji se i koliko je gemova bilo u poslednjih 30 dana.
const KAPACITET = { beton: 320, sljaka: 640, trava: 4800, dvorana: 6200, noc: 14800 };
const publikaPuna = (s, danas) => {
  let mesec = 0;
  for (let i = 0; i < 30; i++) if (s.gemovi?.[pomeri(danas, -i)]) mesec++;
  const n = Math.min(30, Math.max(nizGemova(s, danas), mesec * 0.6));
  return Math.min(1, 0.04 + 0.96 * (1 - (1 - n / 30) ** 1.5));
};

// Skrol se traži tek od dana kad je pravilo stiglo (skrolOd), da stari dani ne budu kažnjeni unazad.
const skrolFali = (s, k) => Boolean(s.skrolOd) && k >= s.skrolOd && !('skrol' in (s.time[k] || {}));

const kaznaZaDan = (s, k) => {
  const { habits, tasks, training } = stavkeZa(s, k);
  const u = s.done[k] || {};
  const lista = [...habits, ...tasks];
  const uradjeno = (a) => a.filter((x) => x.id in u).length;
  return kaznaDana({
    stavki: lista.length, stavkiUradjeno: uradjeno(lista), trening: training.length, treningUradjeno: uradjeno(training),
    skrolUpisan: !skrolFali(s, k), pauza: s.tajmaut?.includes(k),
    // loš dan: tri urađene stvari su dovoljne, za ostalo Stari ja ne dobija ništa (skrol se i dalje upisuje)
    los: s.losDani?.includes(k) && uradjeno([...lista, ...training]) >= LOS_DAN_MINIMUM,
  });
};

// Rezultat meča `m` je zbir po danima do `doDana`: poeni dana i kazna ako je dan zatvoren (u `kazne`), nikad ispod nule. Uvek se računa iz
// podataka, pa naknadni upis, skinuta kvačica i „Vrati“ daju isti rezultat bez obzira na redosled. `baza` su poeni prvog dana koji pripadaju
// prethodnom turniru, a `pomak` razlika iz vremena kad se rezultat sabirao usput (saPomakom), da se pri prelasku ne promeni ni poen.
const rezultatMeca = (s, m, kazne, doDana, kazna = (k) => kaznaZaDan(s, k)) => {
  let ti = 0;
  let pro = 0;
  for (let k = m.od; k <= doDana; k = pomeri(k, 1)) {
    const p = poeniZaDan(s, k);
    if (kazne[k]) kazne[k] = kazna(k);
    const b = k === m.od && m.baza;
    ti = Math.max(0, ti + p.ti + (kazne[k]?.ti || 0) - (b?.ti || 0));
    pro = Math.max(0, pro + p.pro + (kazne[k]?.pro || 0) - (b?.pro || 0));
  }
  return { ti: Math.max(0, ti + (m.pomak?.ti || 0)), pro: Math.max(0, pro + (m.pomak?.pro || 0)) };
};
const saPomakom = (s, m, kazne, doDana) => {
  const r = rezultatMeca(s, { ...m, pomak: null }, kazne, doDana, (k) => kazne[k]);
  return { ...m, pomak: { ti: m.ti - r.ti, pro: m.pro - r.pro } };
};
// Turnir koji je uzeo Stari ja jer dani nisu bili upisani vraća se kad ih naknadno dopuniš, do nedelju dana posle kraja.
// Zato poslednji izgubljen turnir pamti svoj početak i kazne (od, kazne, baza, pomak). Vraća true ako se igra dalje.
const DOPUNA_DANA = 7;
const izgubljenTurnir = (s) => { const t = (s.turniri || []).at(-1); return t && t.kazne && !t.pobeda ? t : null; };
const zaboraviTurnir = (t) => { if (t) for (const x of ['od', 'kazne', 'baza', 'pomak']) delete t[x]; };
const vratiTurnir = (s, danas) => {
  const t = izgubljenTurnir(s);
  if (!t) return false;
  if (danaIzmedju(t.datum, danas) > DOPUNA_DANA) { zaboraviTurnir(t); return false; }
  const r = rezultatMeca(s, t, t.kazne, pomeri(t.datum, -1));
  t.ti = r.ti + (s.mec.baza?.ti || 0); // poslednji dan do trenutka kraja je baza novog meča
  t.pro = r.pro + (s.mec.baza?.pro || 0);
  if (pobednik(t) === 'pro') return false;
  s.turniri.pop();
  s.mec = { ti: t.ti, pro: t.pro, od: t.od, zatvoren: s.mec.zatvoren, pomak: t.pomak, ...(t.baza && { baza: t.baza }) };
  s.kazne = { ...t.kazne, ...s.kazne };
  return true;
};
// Dani (od navedenih) na kojima je gem osvojen, a još nije upisan: i prošli dan koji si naknadno dopunio nosi svoj gem.
const noviGemovi = (s, dani, danas) => [...new Set(dani)].filter((k) => k <= danas && k >= (s.pocetak || '') && !s.gemovi?.[k] && gemDana(s, k)?.tvoj).sort();

// Niz: dani zaredom sa bar jednom kvačicom. Danas se računa čim ima kvačicu, a dok nema, niz traje od juče; tajm-aut ga ne prekida.
const nizDana = (s, danas) => {
  let k = Object.keys(s.done[danas] || {}).length ? danas : pomeri(danas, -1);
  let n = 0;
  for (;;) {
    if (Object.keys(s.done[k] || {}).length) n++;
    else if (!s.tajmaut?.includes(k)) return n;
    k = pomeri(k, -1);
  }
};

// Izveštaj nedelje: brojevi za 7 dana od ponedeljka `pon`, najdalje do danas i ne pre početka.
const statistikaNedelje = (s, pon, danas) => {
  const dani = [...Array(7)].map((_, i) => pomeri(pon, i)).filter((k) => k <= danas && k >= (s.pocetak || ''));
  if (!dani.length) return null;
  const st = { pon, dana: dani.length, ti: 0, pro: 0, kvacice: 0, trening: 0, treningPlan: 0, san: null, skrol: null, skrolDana: 0, rekordi: 0, uspesi: 0, tezina: null };
  const san = [];
  for (const k of dani) {
    const p = poeniZaDan(s, k);
    const kz = k < danas ? kaznaZaDan(s, k) : { ti: 0, pro: 0 };
    st.ti += p.ti + kz.ti;
    st.pro += p.pro + kz.pro;
    const u = s.done[k] || {};
    st.kvacice += Object.keys(u).length;
    const trening = stavkeZa(s, k).training;
    const radjen = trening.some((t) => t.id in u);
    if (trening.length && (radjen || (k < danas && !s.tajmaut?.includes(k)))) st.treningPlan++;
    if (radjen) st.trening++;
    const dan = s.time[k] || {};
    if (dan.san > 0) san.push(dan.san);
    if ('skrol' in dan) { st.skrol = (st.skrol || 0) + dan.skrol; st.skrolDana++; }
    st.rekordi += Object.values(s.log?.[k] || {}).filter((z) => z.rekord).length;
    st.uspesi += s.wins.filter((w) => w.date === k).length;
  }
  if (san.length) st.san = Math.round(san.reduce((a, b) => a + b, 0) / san.length);
  const merenja = Object.keys(s.tezina || {}).filter((k) => k >= dani[0] && k <= dani.at(-1)).sort();
  if (merenja.length) st.tezina = s.tezina[merenja.at(-1)];
  return st;
};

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
    Array.isArray(a) && a.every((x) => obj(x) && typeof x.id === 'string' && typeof x.text === 'string' &&
      (x.tezina === undefined || [1, 2, 3].includes(x.tezina)) && (x.jutro === undefined || typeof x.jutro === 'boolean'));
  const brojevi = (o) => obj(o) && Object.values(o).every(Number.isFinite);
  const zapis = (z) =>
    obj(z) && typeof z.ime === 'string' && obj(z.cilj) && brojevi({ a: z.cilj.serije, b: z.cilj.pon }) &&
    Array.isArray(z.sets) && z.sets.length > 0 && z.sets.every((x) => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite)) &&
    (z.rez === undefined || (Array.isArray(z.rez) && z.rez.length === z.sets.length && z.rez.every((r) => r === null || (Number.isInteger(r) && r >= 0 && r <= 4))));
  const datum = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const serija = (kg, pon) => Number.isFinite(kg) && kg >= 0 && Number.isInteger(pon) && pon > 0;
  const rekord = (r) => obj(r) && /^r-[a-z0-9]+$/.test(r.id) && typeof r.ime === 'string' && r.ime.length > 0 && r.ime.length <= 60 &&
    serija(r.kg, r.pon) && (r.sada === undefined || (obj(r.sada) && serija(r.sada.kg, r.sada.pon) && datum(r.sada.datum))) &&
    (r.trofeji === undefined || (Array.isArray(r.trofeji) && r.trofeji.length <= 100 && r.trofeji.every((t) => obj(t) && datum(t.datum) && serija(t.kg, t.pon))));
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
    (s.planV === undefined || Number.isInteger(s.planV)) &&
    (s.pocetak === undefined || /^\d{4}-\d{2}-\d{2}$/.test(s.pocetak)) &&
    (s.aktivnosti === undefined || (Array.isArray(s.aktivnosti) && s.aktivnosti.length <= DODATNE_BOJE.length &&
      s.aktivnosti.every((a) => obj(a) && /^a-[a-z0-9]+$/.test(a.id) && typeof a.ime === 'string' && DODATNE_BOJE.includes(a.boja)))) &&
    (s.zamene === undefined || (obj(s.zamene) && Object.values(s.zamene).every(obj))) &&
    (s.stalne === undefined || obj(s.stalne)) &&
    (s.mec === undefined || (obj(s.mec) && brojevi({ a: s.mec.ti, b: s.mec.pro }) && [s.mec.od, s.mec.zatvoren].every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) &&
      [s.mec.baza, s.mec.pomak].every((b) => b === undefined || (obj(b) && brojevi({ a: b.ti, b: b.pro }))))) &&
    (s.turniri === undefined || (Array.isArray(s.turniri) && s.turniri.every((t) => obj(t) && TERENI.includes(t.teren) && brojevi({ a: t.ti, b: t.pro }) && /^\d{4}-\d{2}-\d{2}$/.test(t.datum) && typeof t.pobeda === 'boolean' &&
      (t.od === undefined || datum(t.od)) && (t.kazne === undefined || (obj(t.kazne) && datum(t.od) && Object.values(t.kazne).every(brojevi))) && [t.baza, t.pomak].every((b) => b === undefined || brojevi(b))))) &&
    (s.kazne === undefined || (obj(s.kazne) && Object.values(s.kazne).every(brojevi))) &&
    [s.skrolOd, s.izvestaj, s.kopija, s.bodovanjeOd, s.sisanje, s.sezonaOd].every((d) => d === undefined || datum(d)) &&
    (s.pomereno === undefined || (obj(s.pomereno) && Object.entries(s.pomereno).every((x) => x.every(datum)))) &&
    (s.gemovi === undefined || (obj(s.gemovi) && Object.entries(s.gemovi).every(([k, v]) => datum(k) && v === true))) &&
    (s.sezone === undefined || SEZ.ispravne(s.sezone)) &&
    (s.snimak === undefined || (obj(s.snimak) && typeof s.snimak.ime === 'string' && s.snimak.ime.length <= 24 && Array.isArray(s.snimak.bez) && s.snimak.bez.every((b) => typeof b === 'string'))) &&
    (s.ormar === undefined || ORM.ispravan(s.ormar)) &&
    (s.sala === undefined || SAL.ispravna(s.sala)) &&
    (s.volumen === undefined || OBI.ispravan(s.volumen)) &&
    (s.trener === undefined || OBI.ispravanTrener(s.trener)) &&
    (s.dueli === undefined || (obj(s.dueli) && Object.entries(s.dueli).every(([k, d]) => datum(k) && obj(d) && brojevi({ a: d.ti, b: d.pro }) && typeof d.pobeda === 'boolean'))) &&
    (s.tez === undefined || (obj(s.tez) && Object.entries(s.tez).every(([k, d]) => datum(k) && obj(d) && Object.values(d).every((w) => [1, 2, 3].includes(w))))) &&
    (s.jutroV === undefined || Number.isInteger(s.jutroV)) &&
    (s.jutroSat === undefined || /^(0[5-9]|10):(00|15|30|45)$/.test(s.jutroSat)) &&
    (s.tajmaut === undefined || (Array.isArray(s.tajmaut) && s.tajmaut.every(datum))) &&
    (s.losDani === undefined || (Array.isArray(s.losDani) && s.losDani.every(datum))) &&
    (s.zamka === undefined || (obj(s.zamka) && Object.entries(s.zamka).every(([k, n]) => datum(k) && Number.isInteger(n) && n >= 0 && n < 1000))) &&
    (s.zamkaDo === undefined || Number.isFinite(s.zamkaDo)) &&
    (s.fokus === undefined || FOK.ispravan(s.fokus)) &&
    (s.ciljevi === undefined || GOD.ispravni(s.ciljevi)) &&
    (s.pare === undefined || PAR.ispravne(s.pare)) &&
    (s.ljudi === undefined || LJU.ispravni(s.ljudi)) &&
    (s.san === undefined || (obj(s.san) && SAN_CILJEVI.includes(s.san.cilj) && /^(0[4-9]|1[01]):(00|15|30|45)$/.test(s.san.ustajanje))) &&
    (s.spava === undefined || Number.isFinite(s.spava)) &&
    (s.drema === undefined || Number.isFinite(s.drema)) &&
    (s.dremka === undefined || (brojevi(s.dremka) && Object.keys(s.dremka).every(datum))) &&
    (s.obroci === undefined || ISH.ispravniObroci(s.obroci)) &&
    (s.profil === undefined || ISH.ispravanProfil(s.profil)) &&
    (s.mojeNamirnice === undefined || ISH.ispravneMojeNamirnice(s.mojeNamirnice)) &&
    (s.tezina === undefined || (brojevi(s.tezina) && Object.keys(s.tezina).every(datum))) &&
    (s.tenis === undefined || brojevi(s.tenis)) &&
    (s.log === undefined || (obj(s.log) && Object.values(s.log).every((dan) => obj(dan) && Object.values(dan).every(zapis)))) &&
    (s.rekordi === undefined || (Array.isArray(s.rekordi) && s.rekordi.length <= 30 && s.rekordi.every(rekord))) &&
    (s.ocene === undefined || (obj(s.ocene) && Object.entries(s.ocene).every(([k, o]) => datum(k) && Number.isInteger(o) && o >= 1 && o <= 5))) &&
    (s.obimi === undefined || (obj(s.obimi) && Object.entries(s.obimi).every(([k, o]) => datum(k) && obj(o) && Object.values(o).every((x) => Number.isFinite(x) && x > 0 && x < 300)))) &&
    (s.misici === undefined || (obj(s.misici) && Object.values(s.misici).every((m) =>
      Array.isArray(m) && m.length > 0 && m.every((x) => typeof x === 'string') && new Set(m).size === m.length)))
  );
};

// ---------- zaključana kopija ----------
// Iz lozinke se izvode ključ (prvih 32 bajta) i ime kopije na serveru (drugih 32): server dobija samo ime i šifrovano,
// a iz imena ne može da dođe do ključa. Na novom telefonu je dovoljna lozinka.
const u64 = (u) => { let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t); };
const iz64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const izvediKljuc = async (lozinka) => {
  const osnova = await crypto.subtle.importKey('raw', new TextEncoder().encode(lozinka), 'PBKDF2', false, ['deriveBits']);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('gem-po-gem/kopija/v1'), iterations: 600000 }, osnova, 512));
  return { kljuc: b.slice(0, 32), id: [...b.slice(32)].map((x) => x.toString(16).padStart(2, '0')).join('') };
};
const aes = (kljuc, upotreba) => crypto.subtle.importKey('raw', kljuc, 'AES-GCM', false, [upotreba]);
// „iv.šifrovano“ u base64; svako slanje ima nov iv
const zakljucaj = async (tekst, kljuc) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return `${u64(iv)}.${u64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(kljuc, 'encrypt'), new TextEncoder().encode(tekst))))}`;
};
const otkljucaj = async (paket, kljuc) => {
  const [iv, sifra] = paket.split('.').map(iz64);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await aes(kljuc, 'decrypt'), sifra));
};

if (typeof module !== 'undefined') {
  module.exports = {
    u64, iz64, izvediKljuc, zakljucaj, otkljucaj,
    KATEGORIJE, DODATNE_BOJE, novaAktivnost, NIVOI, PREDLOZI, PORUKE, trajePoruka, izborPredloga, kljuc, pomeri, danUNedelji, vidljive, ukupnoXp, nivoZa, umorLika, dremkaDana, nocDana, obicnaNoc, predlogDremke, raspolozenjeStarog, OCENE, staDize, nizDana, LOS_DAN_MINIMUM, TEZINE, JUTRO, danaIzmedju, kosaZa, SISANJE_DANA,
    dodajMinute, trajanje, novoStanje, ispravnoStanje,
    planStavke, zameniPlan, fazaZa, bezListova, CILJ, TERENI, noviMec, poeniSkrola, dodajPoene, pobednik, terenZa, kreniOd, kaznaDana, daniZaZatvaranje,
    ZAMKA, poeniZamke, SAN_CILJEVI, krevetZa, uMinute, uSat, nizSna, poeniVremena, poeniUspeha, poeniZaDan, kaznaZaDan, rezultatMeca, saPomakom, DOPUNA_DANA, izgubljenTurnir, zaboraviTurnir, vratiTurnir, noviGemovi, skrolFali, tajmautDo, trebaMerenje, stavkeZa, statistikaNedelje,
    treninziDana, pomeriTrening, POENI_GEMA, deloviDana, gemDana, nizGemova, setNedelje, sunceDana, dobaDana, KAPACITET, publikaPuna,
  };
}
