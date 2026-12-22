'use strict';
// Trener: iz svake upisane serije meri tvoju snagu, pa bira kilažu i ponavljanja za sledeću, i to odmah, usred treninga.
//
// Snaga vežbe je procena najveće kilaže za jedno ponavljanje. Pamti se kao srednja vrednost i nesigurnost (Kalmanov filter):
// nova serija je pomera onoliko koliko je pouzdana (malo ponavljanja i blizu otkaza vredi više od lake serije sa 20).
//   - ponavljanja → snaga: Marzagao 2026 (303.494 serije, 388 vežbi): laka bučica i teška šipka nemaju istu krivu
//   - umor između serija: Refalo 2023 (6 serija do otkaza: 12 → 5 ponavljanja; sa 3 u rezervi: 9 → 6) i Willardson 2010 (odmor 1, 2, 3 min)
//   - „koliko si još mogao“: Halperin 2022, Refalo 2024: ljudi u proseku imaju bar pola ponavljanja više nego što kažu
// U Node-u se zavisnosti učitavaju preko require, a u pregledaču su skripte već tu.
const TRENER = (() => {
const NAP = typeof module !== 'undefined' ? require('./napredak.js') : { POCETNE, SIPKA, misiciVezbe, istorija };

// Deo telesne težine koji vežba diže. Vežba bez tega koje nema ovde računa se kao 30 kg, da i ponavljanja daju meru.
const DEO_TELA = {
  'Zgib': 1, 'Zgib sa tegom': 1, 'Zgib širokim hvatom': 1, 'Propadanja': 0.95, 'Propadanja sa tegom': 0.95, 'Australijski zgib': 0.6,
  'Sklekovi': 0.64, 'Sklekovi sa podignutim nogama': 0.74, 'Podizanje nogu u visu': 0.4, 'Podizanje kolena u visu': 0.3, 'Podizanje nogu ležeći': 0.3,
  'Točak za stomak': 0.45, 'Hiperekstenzije': 0.4, 'Nožni pregib na lopti': 0.4,
};
// Gde se teg stvarno kači o pojas; ostale vežbe sa telom napreduju samo ponavljanjima.
const POJAS = new Set(['Zgib', 'Zgib sa tegom', 'Zgib širokim hvatom', 'Propadanja', 'Propadanja sa tegom']);
const TEZE_OD_OTKAZA = new Set(['Čučanj', 'Rumunsko mrtvo dizanje']); // ostaje jedno ponavljanje više u rezervi
// Bučice u njegovoj teretani idu po 2,5 kg; upisuje se jedna.
const BUCICE = /bučic|^(Lateralno podizanje( sedeći)?|Razvlačenje u pretklonu|Arnold potisak|Čekić pregib|Goblet čučanj|Hodajući iskorak|Iskorak unazad|Penjanje na klupu|Bugarski čučanj)$/i;
const NOGE_KORAK_5 = new Set(['Hack čučanj', 'Potisak nogama', 'Hip thrust', 'Glute bridge', 'Listovi na presi']);

const osnovaTela = (ime, telo) => (ime in DEO_TELA ? DEO_TELA[ime] * telo : 0);
const ukupno = (ime, kg, telo) => osnovaTela(ime, telo) + kg || 30;

// ---------- ponavljanja i snaga ----------
const nagib = (w) => Math.max(5.5, 4.58 * Math.log(w) - 2.55);
const snagaOd = (w, r) => w * (1 + Math.max(0, r - 1) ** 0.85 / nagib(w));
const ponZa = (w, e) => (e < w ? 0 : 1 + ((e / w - 1) * nagib(w)) ** (1 / 0.85));

// Koliko je još moglo: [prosek, rasipanje] u ponavljanjima za ono što je dodirnuto (0, 1, 2, 3, 4+).
// „4+“ znači samo „bar četiri“, pa može da podigne procenu, a nikad da je spusti.
const REZERVA = [[0, 0.4], [1.2, 0.7], [2.4, 1], [3.6, 1.4], [7, 1.6]];
// Stari upisi i prozor „Upiši“ imaju samo ocenu cele vežbe.
const rezervaOcene = (osecaj, doOtkaza) => ({ lako: [4.5, 2.2], tesko: [0.5, 0.7], nije: [0, 0.4] })[osecaj] ?? (doOtkaza ? [0.7, 1] : [3, 2.4]); // „uspeo“ kad je stao na broju iz plana: moglo je još, ali se ne zna koliko

// Umor posle serije (udeo snage) i koliko ga odmor skine.
const UMOR = 0.115;
const oporavak = (odmor) => Math.exp(-odmor / 500);
const odmorZa = (cilj) => (cilj.do || cilj.sek ? 90 : 150);
const umori = (F, rez, odmor, licni = 1) => Math.min(0.35, (F + UMOR * licni * Math.exp(-0.3 * rez)) * oporavak(odmor));

// Merenje snage iz jedne serije: logaritam snage odmornog mišića i njegova varijansa.
const merenje = (w, pon, [rez, sr], F) => {
  const r = pon + rez;
  const poPon = (0.85 * Math.max(1, r - 1) ** -0.15) / (nagib(w) + Math.max(0, r - 1) ** 0.85); // koliko jedno ponavljanje menja procenu
  return { y: Math.log(snagaOd(w, r)) - Math.log(1 - F), v: 0.02 ** 2 + (sr * poPon) ** 2 + (0.004 * Math.max(0, r - 6)) ** 2 + (0.25 * F) ** 2 };
};

const DAN = 864e5;
const dana = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAN);
const DNEVNO = 0.025; // koliko snaga „pleše“ od dana do dana
const RAST = 0.0075 ** 2; // koliko može da se promeni po danu (oko 2% nedeljno)

// Sve serije jednog upisa kao jedno merenje.
function merenjeUpisa(z, telo, licni = 1) {
  if (z.osecaj === 'bol') return null; // bol nije mera snage
  let F = 0;
  let sy = 0;
  let sv = 0;
  z.sets.forEach(([kg, pon], i) => {
    const rez = z.rez?.[i] != null ? REZERVA[z.rez[i]] : rezervaOcene(z.osecaj, z.cilj.do);
    if (pon > 0) {
      const m = merenje(ukupno(z.ime, kg, telo), pon, rez, F);
      // serija kojoj se ne zna rezerva, a teža je od ostalih ili ima više ponavljanja, govori bar toliko koliko i ostale
      sy += m.y / m.v;
      sv += 1 / m.v;
    }
    F = umori(F, rez[0], odmorZa(z.cilj), licni);
  });
  return sv ? { y: sy / sv, v: 1 / sv + 0.012 ** 2, bar: z.rez?.every((r) => r === 4) } : null;
}

// Tvoj lični umor na ovoj vežbi: koliko brže (ili sporije) padaju ponavljanja nego što kaže prosek, iz serija do otkaza sa istim tegom.
function licniUmor(zapisi, telo) {
  let zbir = 3; // tri „prosečna“ merenja, da jedan loš dan ne odluči
  let n = 3;
  for (const z of zapisi.slice(-8)) {
    const naKraju = (i) => (z.rez ? z.rez[i] === 0 : z.cilj.do || z.osecaj === 'nije' || z.osecaj === 'tesko');
    if (z.sets.length < 2 || z.sets[0][0] !== z.sets[1][0] || !naKraju(0) || !naKraju(1) || !(z.sets[1][1] > 0)) continue;
    const w = ukupno(z.ime, z.sets[0][0], telo);
    const pad = 1 - snagaOd(w, z.sets[1][1]) / snagaOd(w, z.sets[0][1]);
    zbir += Math.min(2.5, Math.max(0.2, pad / umori(0, 0, odmorZa(z.cilj))));
    n++;
  }
  return zbir / n;
}

// Jedan korak filtera. Kad rezultat odskoči više nego što očekuje, procena je bila pogrešna: veruje se rezultatu (zato se kilaža ispravi odmah,
// a ne kroz pet treninga). Kad je odskok nemoguć („75“ umesto „7,5“), rezultat se skoro ne računa.
function popravi(m, v, y, r) {
  const d = y - m;
  if (Math.abs(d) > 0.6) return [m + 0.1 * d, v];
  if (d * d > 1.5 * (v + r)) v = d * d - r;
  const K = v / (v + r);
  return [m + K * d, v * (1 - K)];
}

// Snaga na dan `datum`: { m: ln(snaga), v: varijansa, n: broj treninga, tacke: [[datum, snaga]], poslednji }
function snagaVezbe(zapisi, datum, telo) {
  const licni = licniUmor(zapisi, telo);
  let m = null;
  let v = 0;
  let pre = null;
  const tacke = [];
  for (const z of zapisi) {
    const o = merenjeUpisa(z, telo, licni);
    if (!o) continue;
    if (m === null) { m = o.y; v = o.v + DNEVNO ** 2; } else {
      v += RAST * Math.max(1, dana(pre, z.datum));
      if (!o.bar || o.y > m) [m, v] = popravi(m, v, o.y, o.v + DNEVNO ** 2);
      if (o.bar) m += 0.06;
    }
    pre = z.datum;
    tacke.push([z.datum, Math.exp(o.y)]);
  }
  if (m === null) return null;
  const pauza = Math.max(0, dana(pre, datum));
  // posle duže pauze snaga polako pada: prvih 10 dana ništa, pa oko 1% nedeljno, najviše 12%
  return { m: m - Math.min(0.12, 0.0015 * Math.max(0, pauza - 10)), v: v + RAST * pauza, n: tacke.length, tacke, pauza, licni };
}

// Promena snage nedeljno (0,01 = 1%), iz treninga u poslednjih 6 nedelja; null kad ih je premalo.
function rastNedeljno(s, datum) {
  const t = (s?.tacke || []).filter(([d]) => dana(d, datum) <= 42);
  if (t.length < 3 || dana(t[0][0], t.at(-1)[0]) < 10) return null;
  const x = t.map(([d]) => dana(t[0][0], d) / 7);
  const y = t.map(([, e]) => Math.log(e));
  const sx = x.reduce((a, b) => a + b) / x.length;
  const sy = y.reduce((a, b) => a + b) / y.length;
  return x.reduce((a, xi, i) => a + (xi - sx) * (y[i] - sy), 0) / x.reduce((a, xi) => a + (xi - sx) ** 2, 0);
}

// ---------- nova vežba ----------
// Prvi put na vežbi: koliko si jači od početne tabele na srodnim vežbama (isti glavni mišić vredi više), toliko i ovde.
function pocetnaSnaga(ime, pocetna, log, datum, telo, svoji) {
  const tablica = (v) => Math.log(snagaOd(ukupno(v, NAP.POCETNE[v] ?? 0, telo), 10));
  const osnova = Math.log(snagaOd(ukupno(ime, pocetna, telo), 10));
  const glavni = NAP.misiciVezbe(ime, svoji)?.[0];
  let zbir = 0;
  let tezina = 1; // tabela je jedno „mišljenje“ protiv onoga što znamo o tebi
  for (const v of new Set(Object.values(log || {}).flatMap((d) => Object.values(d).map((z) => z.ime)))) {
    if (!(v in NAP.POCETNE) || v === ime) continue;
    const s = snagaVezbe(NAP.istorija(log, v, datum), datum, telo);
    if (!s) continue;
    const w = NAP.misiciVezbe(v, svoji)?.[0] === glavni ? 3 : 0.15;
    zbir += w * Math.min(0.35, Math.max(-0.35, s.m - tablica(v)));
    tezina += w;
  }
  return { m: osnova + zbir / tezina, v: 0.14 ** 2 / Math.min(2, tezina ** 0.5), n: 0, tacke: [], pauza: 0, licni: 1 };
}

// ---------- tegovi koji postoje ----------
function korakTega(ime, zapisi = []) {
  if (BUCICE.test(ime)) return 2.5;
  if (NAP.SIPKA.has(ime) || POJAS.has(ime) || /Smit/.test(ime)) return 2.5;
  if (NOGE_KORAK_5.has(ime)) return 5;
  // sprava i sajla: 5 kg, osim ako si na njoj već upisivao polovine
  return zapisi.some((z) => z.sets.some(([kg]) => kg % 5)) ? 2.5 : 5;
}
const najmanje = (ime, korak) => (NAP.SIPKA.has(ime) ? 20 : ime in DEO_TELA ? 0 : korak);

// ---------- lakša nedelja ----------
const ponedeljakOd = (k) => new Date(Date.parse(k) - ((new Date(Date.parse(k)).getUTCDay() + 6) % 7) * DAN).toISOString().slice(0, 10);
const pomak = (k, n) => new Date(Date.parse(k) + n * DAN).toISOString().slice(0, 10);
const minPon = (z) => Math.min(...z.sets.map((s) => s[1]));
// Nije išlo: bolelo, „nisam uspeo“, ili ni najbolja serija do otkaza (kod obične: najslabija) nije stigla do cilja.
const palo = (z) => z.osecaj === 'bol' || (z.osecaj === 'nije' && !z.rez) || (z.cilj.do ? Math.max(...z.sets.map((s) => s[1])) : minPon(z)) < z.cilj.pon;
const NEDELJA_DO_LAKSE = 6;
// 'umor': prošle nedelje je bar pola od bar 4 vežbe palo. 'plan': šest nedelja zaredom sa bar dva treninga bez lakše.
function lakaNedelja(log, datum) {
  const pon = ponedeljakOd(datum);
  const nedelja = (od) => Object.keys(log || {}).filter((k) => k >= od && k < pomak(od, 7));
  const zapisi = nedelja(pomak(pon, -7)).flatMap((k) => Object.values(log[k]));
  if (zapisi.length >= 4 && zapisi.filter(palo).length * 2 >= zapisi.length && !zapisi.some((z) => z.laka)) return 'umor';
  for (let i = 1; i <= NEDELJA_DO_LAKSE; i++) {
    const d = nedelja(pomak(pon, -7 * i));
    if (d.length < 2 || d.some((k) => Object.values(log[k]).some((z) => z.laka))) return null;
  }
  return 'plan';
}

// ---------- predlog ----------
const zarez = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const plusTeg = (ime, kg) => `${ime in DEO_TELA && kg ? '+' : ''}${zarez(kg)} kg`;

// Koliko ponavljanja staje u svaku od `n` serija sa tegom w, ako je danas snaga e i umor F, a u rezervi ostaje rez(i).
function tokSerija(w, e, F, n, rezZa, odmor, licni) {
  const r = [];
  for (let i = 0; i < n; i++) {
    const rez = rezZa(i);
    r.push(ponZa(w, e * (1 - F)) - rez);
    F = umori(F, rez, odmor, licni);
  }
  return r;
}

// v: { ime, cilj: { serije, pon, do?, sek? }, log, datum, telo, pocetna, svoji, san (min), sad: [[kg, pon, rez], ...] danas već urađeno }
// → { kg, pon, serije, plus (poslednja serija ide koliko može), razlog, snaga, sigurno, laka, serija: [{ kg, pon }] za preostale }
function predlogVezbe({ ime, cilj, log = {}, datum, telo = 75, pocetna = 0, svoji, san, sad = [] }) {
  const zapisi = NAP.istorija(log, ime, datum);
  const prosli = zapisi.at(-1);
  if (cilj.sek) return predlogVremena(cilj, prosli);
  const laka = lakaNedelja(log, datum);
  const s = snagaVezbe(zapisi, datum, telo) || pocetnaSnaga(ime, pocetna, log, datum, telo, svoji);
  const korak = korakTega(ime, zapisi);
  const min = najmanje(ime, korak);
  const saTegom = !(ime in DEO_TELA) || POJAS.has(ime);
  const bezTega = !saTegom || (pocetna === 0 && zapisi.length > 0 && zapisi.every((z) => z.sets.every(([kg]) => !kg)) && !(ime in DEO_TELA));
  const odmor = odmorZa(cilj);
  const glavna = !cilj.do;
  const bolelo = prosli?.osecaj === 'bol';

  // današnja snaga: dugoročna procena, malo niže posle kratke noći, pa odmah ispravljena svakom serijom
  let m = s.m - (san > 0 && san < 360 ? 0.02 : 0);
  const dosad = sad.at(-1) ?? null;
  let v = s.v + DNEVNO ** 2;
  let F = 0;
  sad.forEach(([kg, pon, rez]) => {
    const R = REZERVA[rez] ?? rezervaOcene('taman', cilj.do);
    if (pon > 0) {
      const o = merenje(ukupno(ime, kg, telo), pon, R, F);
      if (rez !== 4 || o.y > m) [m, v] = popravi(m, v, o.y, o.v);
      if (rez === 4) m += 0.05; // prelako je: traži se naviše dok ne postane teško, sve većim koracima
    }
    F = umori(F, R[0], odmor, s.licni);
  });

  // zastoj: četiri treninga i tri nedelje bez rasta. Prvo jedna serija više; ako ni to ne pomera, 10% lakše sa više ponavljanja.
  const rast = rastNedeljno(s, datum);
  const zadnja = zapisi.slice(-4);
  const stoji = rast !== null && rast < 0.001 && zadnja.length === 4 && dana(zadnja[0].datum, datum) >= 21 && !zadnja.some((z) => z.laka);
  const vecDodato = stoji && zadnja.filter((z) => z.sets.length > cilj.serije).length >= 3;

  let serije = cilj.serije;
  let lo = cilj.pon;
  let hi = cilj.do ?? cilj.pon + 2;
  if (laka) serije = Math.max(1, serije - 1); else if (vecDodato) { lo += 3; hi += 3; } else if (stoji) serije += 1;
  const ostalo = Math.max(1, serije - sad.length);
  const visak = TEZE_OD_OTKAZA.has(ime) ? 1 : 0;
  // u rezervi: šipka 2 pa 1 u poslednjoj, ostalo 1 pa do otkaza; u lakšoj nedelji 4
  const rezZa = (i) => (laka ? 4 : glavna ? (i === ostalo - 1 || sad.length ? 1 : 2) + visak : i === ostalo - 1 ? 0 : 1);

  // oprez: malo ispod procene, više kad se malo zna; prva vežba u životu kreće niže pa je serija podigne
  const e = Math.exp(m - (s.n ? 0.2 : 0.6) * Math.sqrt(v)) * (laka ? 0.92 : 1) * (vecDodato ? 0.95 : 1) * (bolelo && !sad.length ? 0.8 : 1);
  const osnova = osnovaTela(ime, telo);
  const tok = (kg) => tokSerija(ukupno(ime, kg, telo), e, F, ostalo, rezZa, odmor, s.licni);
  const staje = (kg, popust = 0) => { const r = tok(kg); return Math.min(...r) >= lo - (glavna ? 0.2 : 0.7 + popust) && r[0] >= lo - popust; };

  let kg = 0;
  if (!bezTega) {
    kg = Math.max(min, Math.floor((e - osnova) / korak) * korak); // najviše što bi moglo jednom, pa naniže dok ne stane
    while (kg > min && !staje(kg)) kg -= korak;
    // mala bučica skače mnogo odjednom: kad je lakša već prelaka, teža sme do dva ponavljanja ispod raspona, i to tek kad lakša odskače bar triput više
    const visakPon = tok(kg)[0] - hi;
    if (!glavna && kg <= korak * 5 && visakPon > 0 && staje(kg + korak, Math.min(2, visakPon / 3))) kg += korak;
    kg = Math.max(min, Math.round(kg * 100) / 100);
  }

  // Ne ide se unazad bez razloga: ako je prošli put prošlo, predlog je bar isti teg.
  const radni = prosli && Math.max(0, ...prosli.sets.filter(([, pon]) => pon >= Math.min(lo, prosli.cilj.pon)).map(([k]) => k));
  const proslo = prosli && !palo(prosli);
  const isto = proslo && !laka && !dosad && !vecDodato && s.pauza <= 21 && prosli.cilj.pon >= lo - 1;
  if (isto && kg < radni) kg = radni;
  // Prošla serija je pogodila cilj i ostalo je bar jedno: isti teg i za sledeću, dok god do cilja ne fali više od ponavljanja.
  if (dosad && dosad[1] >= lo && dosad[2] >= 1 && kg < dosad[0] && ponZa(ukupno(ime, dosad[0], telo), e * (1 - F)) >= lo - 0.6) kg = dosad[0];
  if (dosad?.[2] === 4 && !bezTega && !laka) kg = Math.max(kg, dosad[0] + korak); // „mogao sam još 4+“ uvek diže teg
  // skok od najviše 25%, a za čučanj i mrtvo dizanje 15% (ili jedan korak, kod malih bučica) preko najtežeg što je stvarno urađeno, da jedna greška u upisu ne natera na preteško
  const urad = Math.max(0, ...zapisi.slice(-6).flatMap((z) => z.sets.map((x) => x[0])), ...sad.map((x) => x[0]));
  if (!bezTega && urad > 0 && s.n) kg = Math.min(kg, Math.max(min, Math.floor(((urad + osnova) * (visak ? 1.15 : 1.25) - osnova) / korak + 1e-9) * korak, (Math.floor(urad / korak + 1e-9) + 1) * korak)); // „+ 1“: prvi sledeći teg koji postoji (posle upisanih 7 je 7,5, ne 9,5)

  // ponavljanja: ono što staje, u granicama vežbe; bez većeg tega cilj je bar jedno više nego prošli put
  const r = tok(kg);
  let pon = Math.floor(r[0] + 0.15);
  const naIstom = prosli?.sets.filter(([k, p]) => k === kg && p > 0).map(([, p]) => p) || [];
  if (isto && kg === radni && naIstom.length) pon = Math.max(pon, (glavna ? Math.min(...naIstom) : Math.max(...naIstom)) + 1);
  const gornje = bezTega && s.n ? Math.max(hi, 30) : hi;
  pon = Math.max(glavna || laka ? lo : 1, Math.min(gornje, laka ? lo : pon));
  if (glavna && kg !== radni && !bezTega) pon = Math.max(lo, Math.min(pon, lo + 1)); // novi teg: cilj iz plana
  const serija = r.map((x, i) => ({ kg, pon: Math.max(1, glavna || laka ? pon : Math.min(pon, Math.max(lo - 1, Math.round(x)))), plus: !laka && i === ostalo - 1 }));

  return {
    kg, pon, serije, serija, laka, stoji, rast, plus: !laka, snaga: Math.exp(m), sigurno: 1 - Math.min(1, Math.sqrt(v) / 0.14),
    razlog: razlogPredloga({ ime, kg, pon, prosli, radni, sad, s, laka, stoji, vecDodato, bolelo, san, rast, lo, hi, bezTega, telo }),
  };
}

const LAKSA = { umor: 'Lakša nedelja: prošle je bar pola vežbi palo. Manje serija i lakše, da se telo oporavi.', plan: 'Lakša nedelja: šest jakih je iza tebe. Manje serija i lakše, pa posle nje ide naviše.' };
function razlogPredloga({ ime, kg, prosli, radni, sad, s, laka, stoji, vecDodato, bolelo, san, rast, lo, hi, bezTega, telo }) {
  if (sad.length) {
    const [bio, pon, rez] = sad.at(-1);
    if (kg > bio) return `${pon} ponavljanja${rez >= 3 ? ', a mogao si još' : ''}: preslabo za tebe. Dižem na ${plusTeg(ime, kg)}.`;
    if (kg < bio) return pon >= lo ? `Cilj je tu, a umor se skuplja: sledeća na ${plusTeg(ime, kg)}.` : `Nije stiglo do cilja. Spuštam na ${plusTeg(ime, kg)} da serija ostane kvalitetna.`;
    return 'Pogođeno. Isti teg.';
  }
  if (bolelo) return 'Prošli put je bolelo, zato 20% lakše. Ako opet zaboli, stani i javi se lekaru.';
  if (laka) return LAKSA[laka];
  if (!prosli) return s.v < 0.012 ? 'Prvi put: procena po tvojoj snazi na srodnim vežbama. Posle prve serije se sama popravlja.' : 'Prva procena. Posle prve serije se sama popravlja.';
  if (s.pauza > 21) return `${s.pauza} dana pauze: krećeš lakše, snaga se brzo vraća.`;
  if (vecDodato) return 'Zastoj i pored više serija: lakši teg i više ponavljanja, pa se gradi ponovo.';
  if (stoji) return 'Tri nedelje bez rasta: dodajem jednu seriju da pokrene napredak.';
  const najvise = Math.max(...prosli.sets.map((x) => x[1]));
  const kraj = san > 0 && san < 360 ? ' Spavao si kratko, pa krećeš oprezno.' : '';
  if (!bezTega && kg > radni) {
    const preko = najvise - (prosli.cilj.do ?? prosli.cilj.pon);
    return `${preko >= 2 ? `Prošli put ${preko} ponavljanja preko cilja` : 'Prošli put je prošlo'}: snaga ti je oko ${plusTeg(ime, Math.round(Math.exp(s.m) - osnovaTela(ime, telo)))}. Dižem za ${zarez(kg - radni)} kg.${kraj}`;
  }
  if (kg < radni) return `Prošli put je falilo ponavljanja: ${plusTeg(ime, kg)} pogađa ${lo}${hi > lo ? `–${hi}` : ''}.${kraj}`;
  if (bezTega && najvise >= hi) return `Preko ${hi} ponavljanja: vreme je za teži oblik vežbe.`;
  return `Isti teg, ponavljanje više.${rast > 0.004 ? ` Rasteš oko ${zarez(Math.round(rast * 1000) / 10)}% nedeljno.` : ''}${kraj}`;
}

// Držanje (plank): gleda se vreme; serija manje od cilja znači isto vreme, ali u svim serijama.
function predlogVremena(cilj, prosli) {
  const p = (pon, razlog) => ({ kg: 0, pon, serije: cilj.serije, serija: Array.from({ length: cilj.serije }, () => ({ kg: 0, pon })), laka: null, plus: false, razlog });
  if (!prosli) return p(cilj.pon, 'Prva procena, ispravi po osećaju.');
  const pon = minPon(prosli);
  if (pon < cilj.pon || prosli.osecaj === 'nije' || prosli.osecaj === 'bol') return p(cilj.pon, 'Ciljaj puno vreme.');
  if (prosli.sets.length < cilj.serije) return p(pon, 'Vreme je tu, sad ga drži u svim serijama.');
  return prosli.osecaj === 'tesko' ? p(pon, 'Prošlo je, ali jedva. Isto vreme.') : p(Math.min(pon + 5, 120), 'Sve je prošlo, probaj 5 s duže.');
}

// Kad sam promeniš teg: koliko ponavljanja je sad pravi cilj (za polje u režimu treninga).
function ponZaTeg(v, kg) {
  const p = predlogVezbe(v);
  if (v.cilj.sek || !p.snaga) return p.pon;
  let F = 0;
  (v.sad || []).forEach(([, , rez]) => { F = umori(F, (REZERVA[rez] ?? [1.5])[0], odmorZa(v.cilj)); });
  const rez = p.laka ? 4 : v.cilj.do ? 0.5 : 1.5;
  return Math.max(1, Math.round(ponZa(ukupno(v.ime, kg, v.telo ?? 75), p.snaga * (1 - F)) - rez));
}

return { snagaOd, ponZa, umori, merenjeUpisa, licniUmor, snagaVezbe, rastNedeljno, pocetnaSnaga, korakTega, palo, lakaNedelja, predlogVezbe, ponZaTeg, osnovaTela, odmorZa };
})();

if (typeof module !== 'undefined') module.exports = TRENER;
