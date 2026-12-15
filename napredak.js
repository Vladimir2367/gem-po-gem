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

const predlog = (prosli, cilj, ime, pocetna, datum) => {
  const p = (kg, razlog, pon = cilj.pon) => ({ kg, pon, razlog });
  if (!prosli) return p(pocetna, 'Prva procena, ispravi po osećaju.');
  const kg = radnaKg(prosli.sets);
  const minPon = Math.min(...prosli.sets.map((s) => s[1]));
  const sveProslo = prosli.sets.length >= prosli.cilj.serije && minPon >= prosli.cilj.pon;
  const korak = kg < 15 ? 1 : kg < 30 ? 2 : VELIKE_NOGE.has(ime) ? 5 : 2.5;
  const zaokruzi = (x) => Math.round(x / korak) * korak;
  if (prosli.osecaj === 'bol') return p(zaokruzi(kg * 0.8), 'Prošli put je bolelo, zato 20% lakše. Ako opet zaboli, stani i javi se lekaru.');
  if ((Date.parse(datum) - Date.parse(prosli.datum)) / 864e5 > 21) return p(zaokruzi(kg * 0.9), 'Prošlo je više od 3 nedelje, kreni 10% lakše.');
  const novaMera = cilj.pon !== prosli.cilj.pon;
  // Kod držanja se gleda vreme: plank od 60 s je prošao cilj od 20 s i kad je urađena serija manje.
  if (cilj.sek) {
    if (minPon < cilj.pon) return p(kg, 'Ciljaj puno vreme.');
    return prosli.osecaj === 'tesko' ? p(kg, 'Prošlo je, ali teško. Isto vreme.', minPon) : p(kg, 'Sve je prošlo, probaj 5 s duže.', Math.min(minPon + 5, 90));
  }
  if (kg === 0) {
    if (!sveProslo || novaMera) return p(0, 'Ciljaj sva ponavljanja.');
    return minPon >= cilj.pon + 4 ? p(2.5, 'Daleko iznad cilja, dodaj mali teg.') : p(0, 'Sve je prošlo, probaj ponavljanje više.', minPon + 1);
  }
  // Drugi broj ponavljanja (nova faza ili drugi dan): preračunaj, najviše dva koraka naviše.
  if (novaMera) return p(Math.min(zaokruzi((kg * (30 + minPon)) / (30 + cilj.pon)), kg + 2 * korak), 'Drugi broj ponavljanja, kilaža je preračunata iz prošlog puta.');
  if (!sveProslo) {
    return minPon <= cilj.pon - 3 ? p(Math.max(0, kg - korak), 'Falilo je dosta ponavljanja, malo lakše.') : p(kg, 'Ista kilaža dok ne prođu sve serije.');
  }
  if (prosli.osecaj === 'tesko') return p(kg, 'Prošlo je, ali teško. Ponovi istu kilažu.');
  // Kreće od najteže serije koja je prošla cilj; mnogo ponavljanja preko cilja (45×15 kad je cilj 12) daje veći skok.
  const vrh = Math.max(...prosli.sets.filter((s) => s[1] >= cilj.pon).map((s) => s[0]));
  const ponNaVrhu = Math.min(...prosli.sets.filter((s) => s[0] === vrh).map((s) => s[1]));
  const preko = ponNaVrhu >= cilj.pon + 3 ? zaokruzi((vrh * (30 + ponNaVrhu)) / (30 + cilj.pon)) : 0;
  const lako = prosli.osecaj === 'lako';
  const novo = Math.min(Math.max(vrh + (lako ? 2 : 1) * korak, preko), vrh + 3 * korak);
  if (preko > vrh + (lako ? 2 : 1) * korak) return p(novo, 'Bilo je dosta ponavljanja preko cilja, veći skok.');
  return p(novo, lako ? 'Bilo je lako, veći skok.' : 'Sve serije su prošle, dodajemo malo.');
};

const broj = (n) => String(n).replace('.', ',');
const opisSerija = (sets, sek) => sets.map(([kg, pon]) => `${kg ? `${broj(kg)}×` : ''}${pon}${sek ? ' s' : ''}`).join(', ');

if (typeof module !== 'undefined') {
  module.exports = { POCETNE, mera, bezKg, pocetnaKg, istorija, najbolja, jeBolje, predlog, opisSerija };
}
