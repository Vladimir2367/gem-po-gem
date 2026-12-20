'use strict';
// Kilaže: šta predložiti sledeći put na osnovu onoga što je upisano.

// Oprezne početne procene (kg) za povratak posle pauze. Kod bučica: jedna bučica.
const POCETNE = {
  'Ravni benč': 55, 'Kosi benč': 50, 'Kosi potisak bučicama': 20, 'Kosi potisak na mašini': 40, 'Kosi benč na Smit mašini': 45,
  'Potisak bučicama na ravnoj klupi': 22, 'Potisak na mašini za grudi': 45, 'Sklekovi': 0, 'Sklekovi sa podignutim nogama': 0,
  'Zgib': 0, 'Zgib sa tegom': 15, 'Zgib širokim hvatom': 0, 'Zgib sa gumom': 0, 'Australijski zgib': 0,
  'Lat mašina': 45, 'Povlačenje V ručkom': 45, 'Veslanje na mašini': 40, 'Veslanje na sajli': 40, 'Veslanje šipkom': 40, 'Veslanje bučicom': 22,
  'Potisak bučicama za ramena': 14, 'Potisak na mašini za ramena': 30, 'Vojnički potisak': 35, 'Arnold potisak': 12,
  'Lateralno podizanje': 6, 'Lateralno podizanje gumom': 0, 'Lateralno podizanje sedeći': 6,
  'Face pull': 15, 'Zadnje rame': 20, 'Razvlačenje u pretklonu': 6,
  'Biceps pregib': 20, 'Biceps pregib bučicama': 10, 'Čekić pregib': 10, 'Biceps na sajli': 20,
  'Triceps na sajli': 20, 'Triceps iznad glave': 15, 'Skull crusher': 15,
  'Propadanja': 0, 'Propadanja sa tegom': 10, 'Propadanja na mašini': 30, 'Benč uskim hvatom': 40,
  'Čučanj': 60, 'Goblet čučanj': 20, 'Hack čučanj': 40, 'Potisak nogama': 80, 'Nožna ekstenzija': 35,
  'Nožni pregib': 30, 'Nožni pregib sedeći': 30, 'Nožni pregib na lopti': 0,
  'Rumunsko mrtvo dizanje': 30, 'Rumunsko dizanje bučicama': 16, 'Hiperekstenzije': 0, 'Hip thrust': 60, 'Glute bridge': 40,
  'Hodajući iskorak': 10, 'Iskorak unazad': 10, 'Penjanje na klupu': 10, 'Bugarski čučanj': 10,
  'Listovi': 40, 'Listovi sedeći': 30, 'Listovi na presi': 60, 'Listovi sa bučicom': 20,
  'Dead bug': 0, 'Plank': 0, 'Bočni plank': 0, 'Pallof press': 10, 'Trbušnjaci na sajli': 25,
  'Podizanje kolena u visu': 0, 'Podizanje nogu u visu': 0, 'Podizanje nogu ležeći': 0, 'Točak za stomak': 0,
};
const VELIKE_NOGE = new Set(['Čučanj', 'Hack čučanj', 'Potisak nogama', 'Rumunsko mrtvo dizanje', 'Hip thrust', 'Glute bridge', 'Listovi na presi']);

// "3×8", "3×20 s" ili raspon "2×8–12" (serije do otkaza: `do` je gornji broj ponavljanja) iz teksta vežbe.
const mera = (tekst) => {
  const m = tekst.match(/(\d+)×(\d+)(?:–(\d+))?( s(?![a-zčćšžđ]))?/i);
  if (!m) return null;
  return { serije: Number(m[1]), pon: Number(m[2]), ...(Number(m[3]) > Number(m[2]) && { do: Number(m[3]) }), sek: Boolean(m[4]) };
};
// Kako se kuca na telefonu → kako aplikacija čita: 3x10 → 3×10, 8-12 → 8–12, 30s ili 30 sek → 30 s.
const srediTekst = (t) => t.replace(/(\d)\s*[xX×*]\s*(\d)/g, '$1×$2').replace(/(\d)\s*[-–]\s*(\d)/g, '$1–$2').replace(/(\d)\s*(?:sek|sec|s)\b\.?/gi, '$1 s');
const bezKg = (tekst) => tekst.replace(/\s*\([^)]*kg[^)]*\)/, '');
// Donja granica iz plana ("50–55 kg"), inače procena iz tabele.
const pocetnaKg = (ime, tekstPlana) => {
  const m = tekstPlana.match(/\(\+?(\d+)–\d+ kg/);
  return m ? Number(m[1]) : (POCETNE[ime] ?? 0);
};

const istorija = (log, ime, preDatuma) =>
  Object.keys(log || {})
    .filter((d) => d < preDatuma)
    .sort()
    .flatMap((datum) => Object.values(log[datum]).filter((z) => z.ime === ime).map((z) => ({ datum, ...z })));

// Serija je [kg, ponavljanja]. Bolja = teža, pa više ponavljanja.
const najbolja = (sets) => [...sets].sort((a, b) => b[0] - a[0] || b[1] - a[1])[0];
const jeBolje = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
// Radna kilaža: ona sa najviše serija (kod izjednačenja teža).
const radnaKg = (sets) => {
  const broj = new Map();
  sets.forEach(([kg]) => broj.set(kg, (broj.get(kg) || 0) + 1));
  return [...broj].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
};

// Kako je prošlo (`osecaj` u upisu): lako, taman (uspeo), tesko (jedva, ali uspeo), nije (nisam uspeo), bol.
const minPonZa = (z) => Math.min(...z.sets.map((s) => s[1]));
const proslo = (z) => z.osecaj !== 'nije' && z.sets.length >= z.cilj.serije && minPonZa(z) >= z.cilj.pon;
// Stvarno nije išlo: bolelo, „nisam uspeo“, ili ni najbolja serija do otkaza (kod obične: najslabija) nije stigla do cilja.
const palo = (z) => z.osecaj === 'nije' || z.osecaj === 'bol' || (z.cilj.do ? Math.max(...z.sets.map((s) => s[1])) : minPonZa(z)) < z.cilj.pon;

// Lakša nedelja (deload): prethodne nedelje je bar pola upisanih vežbi palo (vidi `palo`).
// Gleda se kalendarska nedelja pre one u kojoj je `datum`; treba bar 4 upisa, da jedan loš dan ne obori sve.
const pomakDana = (k, n) => new Date(Date.parse(k) + n * 864e5).toISOString().slice(0, 10);
const razmakDana = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const ponedeljakNedelje = (k) => pomakDana(k, -((new Date(Date.parse(k)).getUTCDay() + 6) % 7));
const lakaNedelja = (log, datum) => {
  const pon = ponedeljakNedelje(datum);
  const od = pomakDana(pon, -7);
  const zapisi = Object.keys(log || {}).filter((k) => k >= od && k < pon).flatMap((k) => Object.values(log[k]));
  return zapisi.length >= 4 && zapisi.filter(palo).length * 2 >= zapisi.length;
};

// prosli: poslednji upis te vežbe; pretprosli: onaj pre njega (zastoj); laka: lakša nedelja (lakaNedelja).
const predlog = (prosli, cilj, ime, pocetna, datum, { pretprosli, laka = false } = {}) => {
  const p = (kg, razlog, pon = cilj.pon) => ({ kg, pon, razlog });
  if (!prosli) return p(pocetna, 'Prva procena, ispravi po osećaju.');
  const kg = radnaKg(prosli.sets);
  const minPon = minPonZa(prosli);
  const sveProslo = proslo(prosli);
  const korak = kg < 15 ? 1 : kg < 30 ? 2 : VELIKE_NOGE.has(ime) ? 5 : 2.5;
  const zaokruzi = (x) => Math.round(x / korak) * korak;
  if (prosli.osecaj === 'bol') return p(zaokruzi(kg * 0.8), 'Prošli put je bolelo, zato 20% lakše. Ako opet zaboli, stani i javi se lekaru.');
  if ((Date.parse(datum) - Date.parse(prosli.datum)) / 864e5 > 21) return p(zaokruzi(kg * 0.9), 'Prošlo je više od 3 nedelje, kreni 10% lakše.');
  if (laka) { // bez tega (zgib, plank) lakše znači 80% ponavljanja ili vremena; drugi put iste nedelje se ne spušta ponovo
    const pon = kg === 0 ? Math.max(1, Math.round(cilj.pon * 0.8)) : cilj.pon;
    if (prosli.datum >= ponedeljakNedelje(datum)) return p(kg, 'Lakša nedelja: isto kao ranije ove nedelje, bez otkaza.', pon);
    return p(zaokruzi(kg * 0.9), 'Lakša nedelja: prošle je dosta serija palo. Malo lakše i bez otkaza, da se telo oporavi, pa opet jače.', pon);
  }
  // Raspon do otkaza (2×8–12): isti teg dok prva serija ne stigne do gornjeg broja, a ostale bar do donjeg; onda teže.
  // Teg je najteži koji je ušao u raspon (40, 40, 45 × 15 → 45), da predlog nikad ne bude lakši od urađenog.
  if (cilj.do) {
    const uRasponu = prosli.sets.filter((s) => s[1] >= cilj.pon);
    const teg = uRasponu.length ? Math.max(...uRasponu.map((s) => s[0])) : kg;
    const naTegu = prosli.sets.filter((s) => s[0] === teg).map((s) => s[1]);
    const najvise = Math.max(...naTegu);
    const jos = Math.min(cilj.do, Math.max(cilj.pon, najvise + 1));
    if (teg === 0) {
      return najvise >= cilj.do ? p(0, 'Stigao si do gornjeg broja: dodaj mali teg ili teži oblik vežbe.', cilj.do)
        : p(0, `Do otkaza. Cilj: bar ${jos} u prvoj seriji.`, jos);
    }
    if (prosli.osecaj !== 'nije' && najvise >= cilj.do && Math.min(...naTegu) >= cilj.pon) {
      return p(teg + (najvise >= cilj.do + 3 ? 2 : 1) * korak, 'Prva serija do gornjeg broja: teže, pa opet od donjeg broja do otkaza.', cilj.pon);
    }
    if (najvise < cilj.pon - 2) return p(Math.max(0, teg - korak), 'Preteško za ovaj raspon: malo lakše, pa do otkaza.', cilj.pon);
    return p(teg, `Isti teg do otkaza. Cilj: bar ${jos} u prvoj seriji.`, jos);
  }
  const novaMera = cilj.pon !== prosli.cilj.pon;
  // Kod držanja se gleda vreme; manje serija od cilja znači isto vreme, ali u svim serijama.
  if (cilj.sek) {
    if (minPon < cilj.pon || prosli.osecaj === 'nije') return p(kg, 'Ciljaj puno vreme.');
    if (prosli.sets.length < cilj.serije) return p(kg, 'Vreme je tu, sad ga drži u svim serijama.', minPon);
    return prosli.osecaj === 'tesko' ? p(kg, 'Prošlo je, ali jedva. Isto vreme.', minPon) : p(kg, 'Sve je prošlo, probaj 5 s duže.', Math.min(minPon + 5, 90));
  }
  if (kg === 0) {
    if (!sveProslo || novaMera) return p(0, 'Ciljaj sva ponavljanja.');
    return minPon >= cilj.pon + 4 ? p(2.5, 'Daleko iznad cilja, dodaj mali teg.') : p(0, 'Sve je prošlo, probaj ponavljanje više.', minPon + 1);
  }
  // Drugi broj ponavljanja (nova faza ili drugi dan): preračunaj, najviše dva koraka naviše.
  if (novaMera) return p(Math.min(zaokruzi((kg * (30 + minPon)) / (30 + cilj.pon)), kg + 2 * korak), 'Drugi broj ponavljanja, kilaža je preračunata iz prošlog puta.');
  if (!sveProslo) {
    // Zastoj: i prošli put nije prošlo, na istoj ili većoj kilaži. Spust od 10% pa ponovo gore probija zastoj.
    if (pretprosli && !proslo(pretprosli) && radnaKg(pretprosli.sets) >= kg) return p(zaokruzi(kg * 0.9), 'Dva puta zaredom nije prošlo. 10% lakše, pa se gradi ponovo: tako se probija zastoj.');
    return minPon <= cilj.pon - 3 ? p(Math.max(0, kg - korak), 'Falilo je dosta ponavljanja, malo lakše.') : p(kg, 'Ista kilaža dok ne prođu sve serije.');
  }
  if (prosli.osecaj === 'tesko') return p(kg, 'Uspeo si, ali jedva. Ista kilaža još jednom; kad prođe sigurnije, ide teže.');
  // Polazi od najteže serije koja je prošla cilj. Ako je urađena u manje serija od cilja, sledeći put sve serije na njoj;
  // mnogo ponavljanja preko cilja (45×15 kad je cilj 12) daje veći skok, najviše 3 koraka.
  const vrh = Math.max(...prosli.sets.filter((s) => s[1] >= cilj.pon).map((s) => s[0]));
  const naVrhu = prosli.sets.filter((s) => s[0] === vrh);
  const ponNaVrhu = Math.min(...naVrhu.map((s) => s[1]));
  const sviNaVrhu = naVrhu.length >= prosli.cilj.serije;
  const lako = prosli.osecaj === 'lako';
  // Mali teg (korak je preko 10%, npr. bučica od 7 kg): prvo ponavljanja, pa tek onda teži teg.
  const mali = korak / vrh > 0.1;
  if (mali && !lako && sviNaVrhu && ponNaVrhu < cilj.pon + 3) return p(vrh, 'Mali teg skače previše odjednom: prvo 2 ponavljanja više, pa teži.', ponNaVrhu + 2);
  const preko = ponNaVrhu >= cilj.pon + 3 ? zaokruzi((vrh * (30 + ponNaVrhu)) / (30 + cilj.pon)) : 0;
  const osnova = vrh + (sviNaVrhu ? korak : 0);
  const novo = Math.min(Math.max(osnova, preko) + (lako && !mali ? korak : 0), vrh + 3 * korak);
  if (preko > osnova) return p(novo, 'Bilo je dosta ponavljanja preko cilja, veći skok.');
  if (!sviNaVrhu) return p(novo, lako ? 'Najteža serija je bila laka: sve serije malo teže od nje.' : 'Sve serije sa težinom tvoje najteže serije.');
  return p(novo, lako ? 'Bilo je lako, veći skok.' : 'Sve serije su prošle, dodajemo malo.');
};

// ---------- rekordi ----------
// Vežbe gde se diže sopstveno telo: snaga se računa sa telesnom težinom (zgib sa +20 kg je telo + 20).
const SA_TELOM = new Set(['Zgib', 'Zgib sa tegom', 'Zgib širokim hvatom', 'Australijski zgib', 'Propadanja', 'Propadanja sa tegom', 'Sklekovi', 'Sklekovi sa podignutim nogama']);
// Procena najveće kilaže za jedno ponavljanje (Epley); jedno ponavljanje je sam teg.
const jedanPut = (kg, pon) => (pon <= 1 ? kg : kg * (1 + pon / 30));

// Koliko si blizu rekorda (udeo 0–1) i za koliko dana ga stižeš ovim tempom.
// Rekord bez tega (zgib 0 × 42) meri se ponavljanjima, ostali procenom za jedno ponavljanje.
// rekord: { ime, kg, pon, sada?: { kg, pon, datum } } — `sada` je ručno upisana brojka dok vežba nema upisa.
const kaRekordu = (rekord, log, telo, danas) => {
  const naPonavljanja = rekord.kg === 0;
  const vrednost = ([kg, pon]) => (naPonavljanja ? pon : jedanPut(kg + (SA_TELOM.has(rekord.ime) ? telo : 0), pon));
  const tacke = Object.keys(log || {}).flatMap((datum) => {
    const sets = Object.values(log[datum]).filter((z) => z.ime === rekord.ime).flatMap((z) => z.sets);
    return sets.length ? [{ datum, set: sets.reduce((a, b) => (vrednost(b) > vrednost(a) ? b : a)) }] : [];
  });
  if (rekord.sada) tacke.push({ datum: rekord.sada.datum, set: [rekord.sada.kg, rekord.sada.pon] });
  tacke.forEach((t) => { t.v = vrednost(t.set); });
  tacke.sort((a, b) => a.datum.localeCompare(b.datum));
  const cilj = vrednost([rekord.kg, rekord.pon]);
  if (!tacke.length) return { cilj, udeo: null };
  // „Sada“ je najbolje iz poslednje dve nedelje upisa, da jedan slab dan ne vrati krug unazad.
  const sada = tacke.filter((t) => t.datum >= pomakDana(tacke.at(-1).datum, -14)).reduce((a, b) => (b.v > a.v ? b : a));
  const r = { cilj, udeo: sada.v / cilj, set: sada.set };
  if (r.udeo >= 1) return { ...r, oboren: true };
  // Tempo: prava kroz tačke poslednjih 6 nedelja, najmanje dve i bar 6 dana razmaka.
  const skoro = tacke.filter((t) => t.datum >= pomakDana(danas, -42));
  if (skoro.length < 2 || razmakDana(skoro[0].datum, skoro.at(-1).datum) < 6) return r;
  const x = skoro.map((t) => razmakDana(skoro[0].datum, t.datum));
  const sx = x.reduce((a, b) => a + b, 0) / x.length;
  const sy = skoro.reduce((a, t) => a + t.v, 0) / skoro.length;
  const nagib = skoro.reduce((a, t, i) => a + (x[i] - sx) * (t.v - sy), 0) / x.reduce((a, xi) => a + (xi - sx) ** 2, 0);
  if (!(nagib > 1e-6)) return { ...r, stoji: true }; // ravna linija ume da da 1e-32 umesto nule (zaokruživanje proseka)
  const dana = Math.min(3650, Math.max(1, Math.ceil((cilj - sada.v) / nagib - 1e-9))); // 56,0000001 dana je 56; najviše 10 godina, da datum ostane ispravan
  return { ...r, dana, datum: pomakDana(danas, dana) };
};

// ---------- serije po mišiću ----------
// Mišići i ko pomaže: po open-exercisedb (MIT, Glowupp-app). Gde tamo vežbe nema ili je pogrešno razvrstana
// (bugarski čučanj kao „Chest“, hip thrust kao „Other“), po free-exercise-db (Unlicense), odakle su i slike.
// Gde se te dve razilaze (ramena kod zgiba), mišić se ne broji. Stomak se ne broji kao pomoćni, a vežbe za stomak broje samo stomak: tu ostali mišići samo drže telo.
// Rame je podeljeno na tri glave: benč puni prednje, a za širinu ramena radi bočno (lateralno podizanje).
const MISICI = ['Grudi', 'Leđa', 'Prednje rame', 'Bočno rame', 'Zadnje rame', 'Biceps', 'Triceps', 'Podlaktice', 'Stomak', 'Prednja loža', 'Zadnja loža', 'Zadnjica', 'Donja leđa', 'Listovi'];
// [glavni, pomoćni, vežbe]
const RADE = [
  ['Grudi', ['Triceps', 'Prednje rame'], ['Ravni benč', 'Kosi benč', 'Kosi potisak bučicama', 'Kosi potisak na mašini', 'Kosi benč na Smit mašini', 'Potisak bučicama na ravnoj klupi', 'Potisak na mašini za grudi', 'Sklekovi', 'Sklekovi sa podignutim nogama']],
  ['Leđa', ['Biceps'], ['Zgib', 'Zgib sa tegom', 'Zgib širokim hvatom', 'Zgib sa gumom', 'Australijski zgib', 'Lat mašina', 'Povlačenje V ručkom', 'Veslanje na mašini', 'Veslanje na sajli', 'Veslanje šipkom', 'Veslanje bučicom']],
  ['Prednje rame', ['Triceps', 'Bočno rame'], ['Potisak bučicama za ramena', 'Potisak na mašini za ramena', 'Vojnički potisak', 'Arnold potisak']],
  ['Bočno rame', [], ['Lateralno podizanje', 'Lateralno podizanje gumom', 'Lateralno podizanje sedeći']],
  ['Zadnje rame', ['Leđa'], ['Face pull']],
  ['Zadnje rame', [], ['Zadnje rame', 'Razvlačenje u pretklonu']],
  ['Biceps', ['Podlaktice'], ['Biceps pregib', 'Biceps pregib bučicama', 'Čekić pregib', 'Biceps na sajli']],
  ['Triceps', [], ['Triceps na sajli', 'Triceps iznad glave', 'Skull crusher']],
  ['Triceps', ['Grudi', 'Prednje rame'], ['Propadanja', 'Propadanja sa tegom', 'Propadanja na mašini', 'Benč uskim hvatom']],
  ['Prednja loža', ['Zadnjica', 'Zadnja loža', 'Donja leđa'], ['Čučanj']],
  ['Prednja loža', ['Zadnjica', 'Zadnja loža'], ['Goblet čučanj', 'Hack čučanj', 'Potisak nogama', 'Hodajući iskorak', 'Iskorak unazad', 'Penjanje na klupu', 'Bugarski čučanj']],
  ['Prednja loža', [], ['Nožna ekstenzija']],
  ['Zadnja loža', [], ['Nožni pregib', 'Nožni pregib sedeći']],
  ['Zadnja loža', ['Zadnjica'], ['Nožni pregib na lopti']],
  ['Zadnja loža', ['Zadnjica', 'Donja leđa'], ['Rumunsko mrtvo dizanje', 'Rumunsko dizanje bučicama']],
  ['Zadnjica', ['Zadnja loža'], ['Hip thrust', 'Glute bridge']],
  ['Donja leđa', ['Zadnjica', 'Zadnja loža'], ['Hiperekstenzije']],
  ['Listovi', [], ['Listovi', 'Listovi sedeći', 'Listovi na presi', 'Listovi sa bučicom']],
  ['Stomak', [], ['Dead bug', 'Plank', 'Bočni plank', 'Pallof press', 'Trbušnjaci na sajli', 'Podizanje kolena u visu', 'Podizanje nogu u visu', 'Podizanje nogu ležeći', 'Točak za stomak']],
];
// Do 2026-12-18 rame je bilo jedna grupa „Ramena“: u svojim vežbama postaje prednje rame (benč, potisak), bez duplikata.
const bezRamena = (svoji) => Object.fromEntries(Object.entries(svoji).map(([k, m]) => [k, [...new Set(m.map((x) => (x === 'Ramena' ? 'Prednje rame' : x)))]]));
// „kosi benc“ sa telefona je „Kosi benč“: bez velikih slova i kvačica.
const uprosti = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const MISICI_VEZBI = Object.fromEntries(RADE.flatMap(([glavni, pomocni, vezbe]) => vezbe.map((ime) => [uprosti(ime), [glavni, ...pomocni]])));
// [glavni, ...pomoćni]; `svoji` (S.misici) je ono što si sam izabrao i ima prednost. undefined: vežba još nema mišić.
const misiciVezbe = (ime, svoji = {}) => {
  const k = uprosti(ime);
  const poznata = Object.keys(MISICI_VEZBI).filter((v) => k === v || k.startsWith(`${v} `)).sort((a, b) => b.length - a.length)[0];
  return svoji[k] ?? MISICI_VEZBI[poznata];
};
// [[ime, broj serija], ...] → { Grudi: 7, Triceps: 3.5, ... }: glavni mišić broji celu seriju, pomoćni pola.
const serijePoMisicu = (unosi, svoji) => unosi.reduce((o, [ime, n]) => {
  misiciVezbe(ime, svoji)?.forEach((m, i) => { o[m] = (o[m] || 0) + (i ? n / 2 : n); });
  return o;
}, {});

// ---------- tvoj teniser: mišići od pravog treninga ----------
// Deo tela raste sa najboljom serijom ikad (procena za jedno ponavljanje), u odnosu na „punu snagu“ za tu vežbu:
// tvoj stari rekord ako je upisan, inače dvostruka početna procena (POCETNE, oko 8 ponavljanja), a za svoju vežbu dvostruki prvi upis.
// 40% pune snage je početak (0), puna snaga je 1. Najbolje ikad, pa mišići ne spadaju posle loše nedelje.
const DELOVI = { grudi: ['Grudi'], ledja: ['Leđa'], ramena: ['Prednje rame', 'Bočno rame', 'Zadnje rame'], ruke: ['Biceps', 'Triceps'], noge: ['Prednja loža', 'Zadnja loža'] };
const snagaMisica = (log, rekordi = [], telo = 75, svoji = {}) => {
  const sTelom = (ime) => SA_TELOM.has(ime) && !/^(Sklek|Austral)/.test(ime); // sklek i australijski dižu samo deo tela
  const vrednost = (ime, [kg, pon]) => jedanPut(kg + (sTelom(ime) ? telo : 0), Math.min(pon, 12)); // preko 12 ponavljanja procena preteruje
  const poVezbi = {};
  for (const d of Object.keys(log || {}).sort()) {
    for (const z of Object.values(log[d])) {
      const v = Math.max(0, ...z.sets.filter(([kg]) => kg > 0 || sTelom(z.ime)).map((x) => vrednost(z.ime, x)));
      if (v > 0) poVezbi[z.ime] = { prvi: poVezbi[z.ime]?.prvi ?? v, naj: Math.max(poVezbi[z.ime]?.naj ?? 0, v) };
    }
  }
  const poMisicu = {};
  for (const [ime, { prvi, naj }] of Object.entries(poVezbi)) {
    const glavni = misiciVezbe(ime, svoji)?.[0];
    const r = rekordi.find((x) => x.ime === ime && (x.kg > 0 || sTelom(ime)));
    const osnova = POCETNE[ime] > 0 || (ime in POCETNE && sTelom(ime)) ? vrednost(ime, [POCETNE[ime], 8]) : prvi;
    const puna = r ? vrednost(ime, [r.kg, r.pon]) : osnova * (sTelom(ime) ? 1.6 : 2);
    if (glavni) poMisicu[glavni] = Math.max(poMisicu[glavni] || 0, Math.min(1, Math.max(0, (naj / puna - 0.4) / 0.6)));
  }
  return Object.fromEntries(Object.entries(DELOVI).map(([deo, m]) => [deo, m.reduce((a, x) => a + (poMisicu[x] || 0), 0) / m.length]));
};

const broj = (n) => String(n).replace('.', ',');

// ---------- šipka: zagrevanje i tegovi ----------
// Olimpijska šipka je 20 kg; Smit mašina i sprave nisu ovde, jer im težina zavisi od teretane.
const SIPKA = new Set(['Ravni benč', 'Kosi benč', 'Čučanj', 'Rumunsko mrtvo dizanje', 'Vojnički potisak', 'Veslanje šipkom', 'Benč uskim hvatom']);
const PLOCE = [25, 20, 15, 10, 5, 2.5, 1.25];
// Tegovi na jednoj strani šipke za ukupnu kilažu (60 → [20]); null kad se ne može složiti.
const tegovi = (kg) => {
  let ostalo = (kg - 20) / 2;
  const na = [];
  for (const p of PLOCE) while (ostalo >= p - 1e-9) { na.push(p); ostalo -= p; }
  return kg >= 20 && ostalo < 1e-9 ? na : null;
};
// Serije za zagrevanje pre radne: prazna šipka, pa 50, 70 i 85% (zaokruženo na 2,5 kg), bez onih koje bi bile lakše od prethodne.
const zagrevanje = (kg) => [[20, 10], [0.5, 5], [0.7, 3], [0.85, 1]]
  .map(([x, pon]) => [x === 20 ? 20 : Math.round((kg * x) / 2.5) * 2.5, pon])
  .reduce((sve, s) => (s[0] >= 20 && s[0] < kg && !(s[0] <= sve.at(-1)?.[0]) ? [...sve, s] : sve), []);
// Bos „Najjači stari ja“ je stari rekord. Kad ga stigneš, ostaje trofej, a bos odmah ojača za jedan korak:
// 2,5 kg (sitne bučice 1 kg), a bez tega jedno ponavljanje više. Ručno upisano „sada“ posle pobede više ne važi.
const korakBosa = (r) => (r.kg === 0 ? { kg: 0, pon: r.pon + 1 } : { kg: r.kg + (r.kg >= 20 || SIPKA.has(r.ime) || SA_TELOM.has(r.ime) ? 2.5 : 1), pon: r.pon });
const pobediBosa = (r, danas) => {
  const { sada, ...bez } = r;
  return { ...bez, ...korakBosa(r), trofeji: [...(r.trofeji || []), { datum: danas, kg: r.kg, pon: r.pon }] };
};
const opisSerija = (sets, sek) => sets.map(([kg, pon]) => `${kg ? `${broj(kg)}×` : ''}${pon}${sek ? ' s' : ''}`).join(', ');

if (typeof module !== 'undefined') {
  module.exports = {
    POCETNE, mera, srediTekst, bezKg, pocetnaKg, istorija, najbolja, jeBolje, radnaKg, palo, lakaNedelja, predlog, opisSerija,
    jedanPut, kaRekordu, MISICI, RADE, uprosti, misiciVezbe, serijePoMisicu, DELOVI, snagaMisica, bezRamena, SIPKA, tegovi, zagrevanje,
    korakBosa, pobediBosa,
  };
}
