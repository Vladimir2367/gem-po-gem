'use strict';
// Pokretanje: node test.js
const assert = require('node:assert');
const L = require('./logika.js');

// datumi: prelaz meseca i godine
assert.strictEqual(L.pomeri('2026-12-31', 1), '2027-01-01');
assert.strictEqual(L.pomeri('2026-03-01', -1), '2026-02-28');
assert.strictEqual(L.danUNedelji('2026-12-12'), 5); // subota

// obrisana stavka ostaje u istoriji, nestaje od dana brisanja
const s = [{ id: 'a', text: 'x', from: '2026-12-10', to: '2026-12-12' }];
assert.strictEqual(L.vidljive(s, '2026-12-09').length, 0);
assert.strictEqual(L.vidljive(s, '2026-12-11').length, 1);
assert.strictEqual(L.vidljive(s, '2026-12-12').length, 0);
assert.strictEqual(L.vidljive(s, '2026-12-12', { a: 'x' }).length, 1);

// XP i nivoi
const st = L.novoStanje('2026-12-12');
st.done['2026-12-12'] = { h0: 'a', h1: 'b' };
st.wins.push({ id: 'w', text: 'w', date: '2026-12-12' });
assert.strictEqual(L.ukupnoXp(st), 45);
st.done['2026-12-11'] = { h0: 'a' }; // pre početka: ostaje u istoriji, ne donosi XP
assert.strictEqual(L.ukupnoXp(st), 45);
delete st.done['2026-12-11'];
assert.strictEqual(L.nivoZa(59).i, 0);
assert.strictEqual(L.nivoZa(60).i, 1);
assert.strictEqual(L.nivoZa(999999).sledeci, null);

// vreme: najviše 24 h ukupno, nikad ispod nule
assert.strictEqual(L.dodajMinute({ san: 1430 }, 'ucenje', 60).ucenje, 10);
assert.strictEqual(L.dodajMinute({ san: 10 }, 'san', -60).san, 0);
assert.strictEqual(L.trajanje(135), '2 h 15 min');

// provera kopije
assert.ok(L.ispravnoStanje(st));
assert.ok(L.ispravnoStanje(JSON.parse(JSON.stringify(st))));
for (const lose of [null, [], {}, { ...st, v: 2 }, { ...st, habits: [{}] }, { ...st, time: { d: { san: '8' } } }]) {
  assert.ok(!L.ispravnoStanje(lose), JSON.stringify(lose));
}

// plan: tri faze se smenjuju same
const PLAN = require('./plan.js');
const p = L.planStavke(PLAN, '2026-12-12', 'x'); // učitan u subotu
assert.strictEqual(p.planOd, '2026-12-14');
assert.strictEqual(new Set(p.stavke.map((v) => v.id)).size, p.stavke.length);
const naDan = (k) => L.vidljive(p.stavke.filter((v) => v.day === L.danUNedelji(k)), k).map((v) => v.text);
assert.deepStrictEqual(naDan('2026-12-14'), PLAN[0].dani[0]);
assert.deepStrictEqual(naDan('2026-12-28'), PLAN[1].dani[0]);
assert.deepStrictEqual(naDan('2027-01-11'), PLAN[2].dani[0]);
assert.deepStrictEqual(naDan('2026-12-16'), []); // sreda je odmor
assert.deepStrictEqual(naDan('2026-12-17'), []); // četvrtak je odmor
assert.deepStrictEqual(naDan('2026-12-19'), PLAN[0].dani[5]); // subota
assert.strictEqual(L.fazaZa(PLAN, p.planOd, '2026-12-27'), PLAN[0]);
assert.strictEqual(L.fazaZa(PLAN, p.planOd, '2026-12-28'), PLAN[1]);
assert.strictEqual(L.fazaZa(PLAN, p.planOd, '2027-03-01'), PLAN[2]);
assert.ok(L.ispravnoStanje({ ...st, planOd: p.planOd, training: p.stavke }));

// vežbe: svaka iz plana ima uputstvo i svaka zamena postoji
const V = require('./vezbe.js');
for (const f of PLAN) for (const dan of Object.values(f.dani)) for (const t of dan) if (t !== 'Stigao sam u teretanu') assert.ok(V.nadjiVezbu(t), t);
for (const [ime, [, , zamene]] of Object.entries(V.VEZBE)) for (const z of zamene) assert.ok(V.VEZBE[z], `${ime} -> ${z}`);
assert.strictEqual(V.nadjiVezbu('Zgib sa tegom 5×5 (+15–30 kg)'), 'Zgib sa tegom');
assert.strictEqual(V.nadjiVezbu('Zgib 3×8, bez tega'), 'Zgib');
assert.strictEqual(V.saZamenom('Kosi benč 3×8 (50–55 kg)', 'Kosi potisak bučicama'), 'Kosi potisak bučicama 3×8');
assert.strictEqual(V.saZamenom('Bočni plank 2×15 s po strani', 'Plank'), 'Plank 2×15 s');
const lat = { id: 'a', text: 'Lat mašina 3×10' };
assert.strictEqual(V.tekstVezbe(lat, 'd'), lat.text);
assert.strictEqual(V.tekstVezbe(lat, 'd', {}, { 'Lat mašina': 'Zgib' }), 'Zgib 3×10');
assert.strictEqual(V.tekstVezbe(lat, 'd', { d: { a: 'Lat mašina' } }, { 'Lat mašina': 'Zgib' }), lat.text);

// kilaže: predlog sledećeg puta
const N = require('./napredak.js');
assert.deepStrictEqual(N.mera('Kosi benč 3×8 (50–55 kg)'), { serije: 3, pon: 8, sek: false });
assert.strictEqual(N.mera('Plank 3×20 s').sek, true);
assert.strictEqual(N.mera('Dead bug 2×8 po strani').sek, false);
assert.strictEqual(N.mera('Zagrevanje 8 min + 2 lake serije'), null);
assert.strictEqual(N.bezKg('Kosi benč 3×8 (50–55 kg)'), 'Kosi benč 3×8');
assert.strictEqual(N.pocetnaKg('Kosi benč', 'Kosi benč 4×6 (65–75 kg)'), 65);
assert.strictEqual(N.pocetnaKg('Lat mašina', 'Lat mašina 3×10'), 45);
for (const ime of Object.keys(V.VEZBE)) if (ime !== 'Zagrevanje') assert.ok(ime in N.POCETNE, ime);
const cilj = { serije: 3, pon: 8, sek: false };
const bio = (sets, osecaj = 'taman') => ({ datum: '2026-12-14', sets, cilj, osecaj });
const kg = (prosli, c = cilj, d = '2026-12-21') => N.predlog(prosli, c, 'Kosi benč', 50, d).kg;
const puno = [[50, 8], [50, 8], [50, 8]];
assert.strictEqual(kg(undefined), 50);
assert.strictEqual(kg(bio(puno)), 52.5);
assert.strictEqual(kg(bio(puno, 'lako')), 55);
assert.strictEqual(kg(bio(puno, 'tesko')), 50);
assert.strictEqual(kg(bio(puno, 'bol')), 40);
assert.strictEqual(kg(bio([[50, 8], [50, 7], [50, 6]])), 50);
assert.strictEqual(kg(bio([[50, 8], [50, 6], [50, 4]])), 47.5);
assert.strictEqual(kg(bio([[50, 8], [50, 8]])), 50); // falila jedna serija
assert.strictEqual(kg(bio(puno), { serije: 4, pon: 6 }), 52.5);
assert.strictEqual(kg(bio(puno), cilj, '2027-02-01'), 45);
assert.strictEqual(N.predlog(bio([[0, 8], [0, 8], [0, 8]]), cilj, 'Zgib', 0, '2026-12-21').pon, 9);
const log = { '2026-12-14': { a: { ime: 'Zgib', sets: [[0, 8]], cilj, osecaj: 'taman' } } };
assert.strictEqual(N.istorija(log, 'Zgib', '2026-12-21').length, 1);
assert.strictEqual(N.istorija(log, 'Zgib', '2026-12-14').length, 0);
assert.ok(N.jeBolje([50, 9], [50, 8]) && !N.jeBolje([45, 12], [50, 8]));
assert.ok(L.ispravnoStanje({ ...st, log }));
assert.ok(!L.ispravnoStanje({ ...st, log: { d: { a: { ime: 'x', sets: [['<b>', 1]], cilj } } } }));

// meč i turniri
const m0 = L.noviMec('2026-12-12');
assert.deepStrictEqual([m0.ti, m0.pro, m0.zatvoren], [0, 0, '2026-12-11']);
assert.strictEqual(L.poeniSkrola(44), 2);
assert.strictEqual(L.dodajPoene(m0, -5, 3).ti, 0); // nikad ispod nule
assert.strictEqual(L.pobednik({ ti: 99, pro: 20 }), null);
assert.strictEqual(L.pobednik({ ti: 100, pro: 20 }), 'ti');
assert.strictEqual(L.pobednik({ ti: 40, pro: 101 }), 'pro');
assert.strictEqual(L.terenZa([]), 'beton');
assert.strictEqual(L.terenZa([{ pobeda: true }, { pobeda: false }]), 'trava');
assert.strictEqual(L.terenZa([1, 2, 3, 4].map(() => ({ pobeda: true }))), 'beton');
assert.deepStrictEqual(L.kaznaDana({ stavki: 5, stavkiUradjeno: 2, trening: 8, treningUradjeno: 0 }), { ti: 0, pro: 16 });
assert.deepStrictEqual(L.kaznaDana({ stavki: 3, stavkiUradjeno: 0, trening: 0, treningUradjeno: 0 }), { ti: -10, pro: 6 });
assert.deepStrictEqual(L.kaznaDana({ stavki: 3, stavkiUradjeno: 3, trening: 8, treningUradjeno: 8 }), { ti: 0, pro: 0 });
assert.deepStrictEqual(L.kaznaDana({ stavki: 0, stavkiUradjeno: 0, trening: 0, treningUradjeno: 0 }), { ti: 0, pro: 0 }); // nema šta da se štiklira
assert.deepStrictEqual(L.daniZaZatvaranje('2026-12-11', '2026-12-12', '2026-12-12'), []);
assert.deepStrictEqual(L.daniZaZatvaranje('2026-12-11', '2026-12-12', '2026-12-14'), ['2026-12-12', '2026-12-13']);
assert.strictEqual(L.daniZaZatvaranje('2026-11-01', '2026-11-01', '2026-12-12').length, 7);
assert.ok(L.ispravnoStanje({ ...st, mec: m0, turniri: [{ teren: 'beton', ti: 100, pro: 40, datum: '2026-12-10', pobeda: true }], kazne: { '2026-12-11': { ti: -10, pro: 6 } } }));
assert.ok(!L.ispravnoStanje({ ...st, mec: { ti: 'x', pro: 0, od: '2026-12-12', zatvoren: '2026-12-11' } }));
assert.ok(L.ispravnoStanje({ ...st, mec: { ...m0, baza: { ti: 2, pro: 0 } } }));
assert.ok(!L.ispravnoStanje({ ...st, mec: { ...m0, baza: { ti: '<b>', pro: 0 } } }));
assert.ok(!L.ispravnoStanje({ ...st, turniri: [{ teren: '<img>' }] }));
assert.ok(!L.ispravnoStanje({ ...st, turniri: [{ teren: 'beton', ti: '<img>', pro: 0, datum: '2026-12-10', pobeda: true }] }));

// nov početak: meč na nulu od tog dana, stari turniri i XP ne važe, istorija ostaje
const pre = { ...st, mec: { ...m0, ti: 40, pro: 12 }, kazne: { '2026-12-12': { ti: 0, pro: 2 } }, turniri: [{ teren: 'beton', ti: 100, pro: 3, datum: '2026-12-13', pobeda: true }] };
const posle = L.kreniOd(pre, '2026-12-14');
assert.deepStrictEqual([posle.mec.ti, posle.mec.pro, posle.mec.od, posle.mec.zatvoren], [0, 0, '2026-12-14', '2026-12-13']);
assert.deepStrictEqual([posle.turniri.length, Object.keys(posle.kazne).length], [0, 0]);
assert.strictEqual(L.ukupnoXp(posle), 0);
assert.strictEqual(posle.done, pre.done); // kvačice ostaju
assert.ok(L.ispravnoStanje(posle));
assert.ok(!L.ispravnoStanje({ ...st, pocetak: '<b>' }));

// svoje aktivnosti: sledeća slobodna boja, najviše dve, uvezena kopija ne sme da ubaci HTML
const a1 = L.novaAktivnost([], 'Gitara', 'a-1');
const a2 = L.novaAktivnost([a1], 'Šah', 'a-2');
assert.deepStrictEqual([a1.boja, a2.boja], L.DODATNE_BOJE);
assert.strictEqual(L.novaAktivnost([a1, a2], 'Treća', 'a-3'), null);
assert.strictEqual(L.novaAktivnost([a2], 'Nova', 'a-4').boja, a1.boja); // boja obrisane se ponovo koristi
assert.ok(L.ispravnoStanje({ ...st, aktivnosti: [a1, a2] }));
assert.ok(!L.ispravnoStanje({ ...st, aktivnosti: [{ ...a1, id: 'a-1" onclick="x' }] }));
assert.ok(!L.ispravnoStanje({ ...st, aktivnosti: [{ ...a1, boja: 'red;background:url(x)' }] }));
assert.ok(!L.ispravnoStanje({ ...st, aktivnosti: [a1, a2, { ...a1, id: 'a-3' }] }));

// rupe u pravilima: uspesi do 3 dnevno (poeni i XP)
const cetiri = [1, 2, 3, 4].map((i) => ({ id: `u${i}`, text: 'x', date: '2026-12-14' }));
assert.strictEqual(L.poeniUspeha(cetiri, '2026-12-14'), 9);
assert.strictEqual(L.ukupnoXp({ ...L.novoStanje('2026-12-14'), wins: cetiri }), 75);

// neupisan skrol: 4 poena Starom ja, ali samo od dana kad pravilo važi; 0 min je upisano
const novo = L.novoStanje('2026-12-14');
assert.strictEqual(novo.skrolOd, '2026-12-14');
assert.strictEqual(L.skrolFali(novo, '2026-12-14'), true);
assert.strictEqual(L.skrolFali({ ...novo, time: { '2026-12-14': { skrol: 0 } } }, '2026-12-14'), false);
assert.strictEqual(L.skrolFali(novo, '2026-12-13'), false);
assert.deepStrictEqual(L.kaznaZaDan({ ...novo, habits: [] }, '2026-12-14'), { ti: 0, pro: 4 });
assert.deepStrictEqual(L.kaznaZaDan({ ...novo, habits: [], tajmaut: ['2026-12-14'] }, '2026-12-14'), { ti: 0, pro: 0 });
assert.deepStrictEqual(L.kaznaZaDan({ ...novo, skrolOd: undefined }, '2026-12-14'), { ti: -10, pro: 6 }); // tri navike, bez skrola

// san od 7 h nosi 2; tajm-aut gasi poene Starog ja za skrol, ali ne tvoje
assert.deepStrictEqual(L.poeniVremena({ san: 420, skrol: 45 }), { ti: 2, pro: 3 });
assert.deepStrictEqual(L.poeniVremena({ san: 419, skrol: 45 }, true), { ti: 0, pro: 0 });
assert.deepStrictEqual(L.poeniVremena(undefined), { ti: 0, pro: 0 });
assert.deepStrictEqual(L.poeniZaDan({ ...novo, done: { '2026-12-14': { h0: 'a' } }, time: { '2026-12-14': { san: 480 } }, wins: cetiri }, '2026-12-14'), { ti: 12, pro: 0 });
// tajm-aut na više dana: kraj niza, i posle prekida se ne nastavlja
const bolest = { tajmaut: ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-05'] };
assert.strictEqual(L.tajmautDo(bolest, '2026-12-31'), '2027-01-02');
assert.strictEqual(L.tajmautDo(bolest, '2027-01-05'), '2027-01-05');
// merenje za vikend, samo ako ove nedelje još nije upisano
assert.strictEqual(L.trebaMerenje({}, '2026-12-18'), false); // petak
assert.strictEqual(L.trebaMerenje(undefined, '2026-12-19'), true); // subota
assert.strictEqual(L.trebaMerenje({ '2026-12-13': 75 }, '2026-12-20'), true); // prošla nedelja se ne računa
assert.strictEqual(L.trebaMerenje({ '2026-12-14': 75 }, '2026-12-20'), false);

// izveštaj nedelje: samo od početka i najdalje do danas, sa kaznama za završene dane
const ned = {
  ...L.novoStanje('2026-12-15'), habits: [],
  time: { '2026-12-15': { san: 480, skrol: 30 }, '2026-12-16': { san: 360 } },
  done: { '2026-12-15': { a: 'x' } },
  wins: [{ id: 'w', text: 'w', date: '2026-12-16' }],
  tezina: { '2026-12-15': 75.4 },
};
const iz = L.statistikaNedelje(ned, '2026-12-14', '2026-12-16');
assert.deepStrictEqual([iz.dana, iz.ti, iz.pro, iz.kvacice, iz.san, iz.skrol, iz.skrolDana, iz.uspesi, iz.tezina], [2, 6, 2, 1, 420, 30, 1, 1, 75.4]);
assert.strictEqual(L.statistikaNedelje(ned, '2026-12-07', '2026-12-16'), null); // pre početka nema ničega
// trening: planiran i odrađen dan se broji, danas se ne broji dok nije odrađen
const sa = { ...ned, training: [{ id: 't', text: 'Zgib 3×8', day: 1, from: '2026-12-15' }, { id: 'u', text: 'Čučanj 3×8', day: 2, from: '2026-12-15' }] };
assert.deepStrictEqual((({ trening, treningPlan }) => [trening, treningPlan])(L.statistikaNedelje(sa, '2026-12-14', '2026-12-16')), [0, 1]);
assert.deepStrictEqual((({ trening, treningPlan }) => [trening, treningPlan])(L.statistikaNedelje({ ...sa, done: { '2026-12-16': { u: 'x' } } }, '2026-12-14', '2026-12-16')), [1, 2]);

// nova polja prolaze proveru kopije (inače bi aplikacija pri sledećem otvaranju krenula prazna)
assert.ok(L.ispravnoStanje({ ...novo, tajmaut: ['2026-12-14'], tezina: { '2026-12-14': 75 }, izvestaj: '2026-12-14' }));
assert.ok(L.ispravnoStanje({ ...st, skrolOd: undefined })); // podaci od pre nove verzije
for (const lose of [{ tajmaut: ['<b>'] }, { tajmaut: {} }, { tezina: { x: 75 } }, { tezina: { '2026-12-14': '<img>' } }, { skrolOd: 5 }, { izvestaj: 'x' }]) {
  assert.ok(!L.ispravnoStanje({ ...novo, ...lose }), JSON.stringify(lose));
}
assert.ok(L.STARI_JA.length > 4);

// mini tenis: brojanje poena
const T = require('./tenis.js');
const r = (a, b) => { const x = T.rezultatGema(a, b); return x.pobednik || `${x.ti}:${x.pro}`; };
assert.deepStrictEqual([r(0, 0), r(2, 1), r(3, 0), r(3, 3), r(4, 3), r(3, 4), r(4, 4), r(5, 3), r(4, 1), r(2, 4)], ['0:0', '30:15', '40:0', '40:40', 'AD:40', '40:AD', '40:40', 'ti', 'ti', 'pro']);

// igra bez crtanja, ekran kao telefon
const EKRAN = { W: 375, H: 812, gore: 170 };
const P = T.pogledTerena(EKRAN);
let seme = 7;
const kockica = () => { seme = (seme * 16807) % 2147483647; return (seme - 1) / 2147483646; };
// dodir se računa samo kad reket stvarno pređe preko loptice, i kad je brz zamah preskoči
const d = T.noviGem(0, kockica, EKRAN);
d.faza = 'pauza'; // loptica za servis prati reket, ovde je zadajemo sami
const poz = { x: 0, y: T.G_MOJA, z: 2.6 };
const [lx, ly] = P(poz.x, poz.y, poz.z);
T.novDodir(d, lx, ly + 200, 0);
assert.strictEqual(T.dodir(d, poz), false);
T.pomeriReket(d, lx, ly + 20, 0.05);
assert.strictEqual(T.dodir(d, poz), true);
T.novDodir(d, 20, ly, 1);
assert.strictEqual(T.dodir(d, poz), false);
T.pomeriReket(d, 355, ly, 1.02);
assert.strictEqual(T.dodir(d, poz), true);
// dodir i zamah u istom trenutku (brz potez): servis se i dalje vidi
const brz = T.noviGem(0, kockica, EKRAN);
brz.cekanje = 0;
T.novDodir(brz, 150, 700, 5);
T.pomeriReket(brz, 230, 300, 5.001);
T.korakGema(brz, 1 / 60);
assert.strictEqual(brz.faza, 'razmena');
// kuda povučeš reket, na tu stranu terena ide loptica
const udarac = (odX, doX) => {
  const g = T.noviGem(0, kockica, EKRAN);
  g.cekanje = 0;
  T.pomeriReket(g, odX, 700, 0);
  T.korakGema(g, 1 / 60);
  T.pomeriReket(g, doX, P(0, T.G_MOJA, 2.6)[1], 0.03);
  T.korakGema(g, 1 / 60);
  assert.strictEqual(g.faza, 'razmena');
  return g.u.cilj.x;
};
assert.ok(udarac(150, 220) > 1, 'udesno');
assert.ok(udarac(220, 150) < -1, 'ulevo');
assert.ok(udarac(330, 345) > 0, 'i sa desne ivice, povlačenje udesno šalje udesno');
assert.ok(Math.abs(udarac(188, 188)) < 1.5, 'pravo nagore ide ka sredini');
// cela partija: reket u uglu gubi, ko prati lopticu i zamahne može da pobedi; gem se uvek završi
const odigraj = (bot) => {
  const g = T.noviGem(0, kockica, EKRAN);
  for (let i = 0; i < 60 * 600 && g.faza !== 'kraj'; i++) {
    bot(g, i / 60);
    T.korakGema(g, 1 / 60);
  }
  assert.strictEqual(g.faza, 'kraj');
  return T.rezultatGema(g.a, g.b).pobednik;
};
assert.strictEqual(odigraj((g, sad) => { T.pomeriReket(g, 20, 752, sad); if (g.faza === 'servis') T.serviraj(g); }), 'pro');
const vest = (g, sad) => {
  if (g.faza === 'servis') return T.pomeriReket(g, g.cekanje > 0 ? 170 : 215, g.cekanje > 0 ? 720 : P(0, T.G_MOJA, 2.6)[1], sad);
  if (g.faza !== 'razmena' || g.u.ko !== 'pro') return;
  const [x, y] = P(...Object.values(T.polozajLopte(g.u, T.dolazak(g.u))));
  const strana = g.razmena % 2 ? 1 : -1;
  if (T.dolazak(g.u) - g.t > 0.1) T.pomeriReket(g, x - 25 * strana, y + 80, sad);
  else T.pomeriReket(g, x + 10 * strana, y + 10, sad);
};
assert.ok([1, 2, 3, 4, 5].some(() => odigraj(vest) === 'ti'));
// predugačka loptica je aut
const aut = T.noviGem(0, kockica, EKRAN);
Object.assign(aut, { faza: 'razmena', t: 0, razmena: 2, u: T.noviUdarac('ti', { x: 0, y: 0.6, z: 1 }, { x: 0, y: 24.5 }, 0.9) });
while (aut.faza === 'razmena') T.korakGema(aut, 1 / 60);
assert.deepStrictEqual([aut.razlog, aut.poslednji], ['aut', 'pro']);
assert.ok(L.ispravnoStanje({ ...st, tenis: { dobijeni: 1, izgubljeni: 0, razmena: 9 } }));
assert.ok(!L.ispravnoStanje({ ...st, tenis: { dobijeni: '<b>' } }));

// oprema po nivoima i predlozi umesto skrola
assert.ok(L.NIVOI.every((n) => n.oprema));
assert.strictEqual(new Set(L.PREDLOZI).size, L.PREDLOZI.length); // bez duplikata
assert.deepStrictEqual(L.izborPredloga([], 0), L.PREDLOZI.slice(0, 3));
assert.ok(!L.izborPredloga([L.PREDLOZI[1]], 0).includes(L.PREDLOZI[1])); // već dodat se ne nudi
assert.deepStrictEqual(L.izborPredloga([], L.PREDLOZI.length - 1), [L.PREDLOZI.at(-1), L.PREDLOZI[0], L.PREDLOZI[1]]); // prelazi preko kraja
assert.strictEqual(L.izborPredloga(L.PREDLOZI.slice(1), 5).length, 1); // ostao samo jedan slobodan

console.log('Sve provere prolaze.');
