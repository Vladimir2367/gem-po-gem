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

// "3×8" ili "3×20 s" iz teksta vežbe.
const mera = (tekst) => {
  const m = tekst.match(/(\d+)×(\d+)( s(?![a-zčćšžđ]))?/i);
  return m ? { serije: Number(m[1]), pon: Number(m[2]), sek: Boolean(m[3]) } : null;
};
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

const minPonZa = (z) => Math.min(...z.sets.map((s) => s[1]));
const proslo = (z) => z.sets.length >= z.cilj.serije && minPonZa(z) >= z.cilj.pon;

// Lakša nedelja (deload): prethodne nedelje je bar pola upisanih vežbi bilo teško, bolelo ili je falilo ponavljanja.
// Gleda se kalendarska nedelja pre one u kojoj je `datum`; treba bar 4 upisa, da jedan loš dan ne obori sve.
const pomakDana = (k, n) => new Date(Date.parse(k) + n * 864e5).toISOString().slice(0, 10);
const ponedeljakNedelje = (k) => pomakDana(k, -((new Date(Date.parse(k)).getUTCDay() + 6) % 7));
const lakaNedelja = (log, datum) => {
  const pon = ponedeljakNedelje(datum);
  const od = pomakDana(pon, -7);
  const zapisi = Object.keys(log || {}).filter((k) => k >= od && k < pon).flatMap((k) => Object.values(log[k]));
  const losi = zapisi.filter((z) => z.osecaj === 'tesko' || z.osecaj === 'bol' || minPonZa(z) < z.cilj.pon).length;
  return zapisi.length >= 4 && losi * 2 >= zapisi.length;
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
    if (prosli.datum >= ponedeljakNedelje(datum)) return p(kg, 'Lakša nedelja: isto kao ranije ove nedelje.', pon);
    return p(zaokruzi(kg * 0.9), 'Lakša nedelja: prošle je bilo dosta teških i nedovršenih serija. Malo lakše, da se telo oporavi, pa opet jače.', pon);
  }
  const novaMera = cilj.pon !== prosli.cilj.pon;
  // Kod držanja se gleda vreme; manje serija od cilja znači isto vreme, ali u svim serijama.
  if (cilj.sek) {
    if (minPon < cilj.pon) return p(kg, 'Ciljaj puno vreme.');
    if (prosli.sets.length < cilj.serije) return p(kg, 'Vreme je tu, sad ga drži u svim serijama.', minPon);
    return prosli.osecaj === 'tesko' ? p(kg, 'Prošlo je, ali teško. Isto vreme.', minPon) : p(kg, 'Sve je prošlo, probaj 5 s duže.', Math.min(minPon + 5, 90));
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
  if (prosli.osecaj === 'tesko') return p(kg, 'Prošlo je, ali teško. Ponovi istu kilažu.');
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

const broj = (n) => String(n).replace('.', ',');
const opisSerija = (sets, sek) => sets.map(([kg, pon]) => `${kg ? `${broj(kg)}×` : ''}${pon}${sek ? ' s' : ''}`).join(', ');

if (typeof module !== 'undefined') {
  module.exports = { POCETNE, mera, bezKg, pocetnaKg, istorija, najbolja, jeBolje, radnaKg, lakaNedelja, predlog, opisSerija };
}
