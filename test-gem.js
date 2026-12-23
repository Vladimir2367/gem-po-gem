'use strict';
// Gem dana, pomeranje treninga i ormar: node test-gem.js
const assert = require('assert');
const L = require('./logika.js');
const O = require('./ormar.js');
const V = (x) => JSON.parse(JSON.stringify(x));

// ---------- pomeranje treninga ----------
// plan: ponedeljak (0), utorak (1), petak (4), subota (5); 2026-12-21 je ponedeljak
const st = { ...L.novoStanje('2026-12-14'), training: [[0, 'a'], [1, 'b'], [4, 'c'], [5, 'd']].flatMap(([day, id]) => [1, 2].map((i) => ({ id: `${id}${i}`, text: `X 3×${i}`, day, from: '2026-12-14' }))) };
const ids = (s, k) => L.stavkeZa(s, k).training.map((t) => t.id).join(' ');
const posle = (s, od, na) => ({ ...s, pomereno: L.pomeriTrening(s, od, na) });
assert.strictEqual(ids(st, '2026-12-22'), 'b1 b2');
let p = posle(st, '2026-12-22', '2026-12-23'); // utorak → slobodna sreda
assert.deepStrictEqual([ids(p, '2026-12-22'), ids(p, '2026-12-23'), ids(p, '2026-12-25')], ['', 'b1 b2', 'c1 c2']);
assert.strictEqual(ids(p, '2026-12-29'), 'b1 b2'); // sledeće nedelje opet utorak
p = posle(p, '2026-12-23', '2026-12-24'); // pa još jednom, na četvrtak
assert.deepStrictEqual([ids(p, '2026-12-22'), ids(p, '2026-12-23'), ids(p, '2026-12-24'), Object.keys(p.pomereno).length], ['', '', 'b1 b2', 1]);
p = posle(p, '2026-12-24', '2026-12-22'); // nazad na svoje mesto: zapis nestaje
assert.deepStrictEqual(p.pomereno, {});
p = posle(st, '2026-12-22', '2026-12-25'); // na zauzet petak: petak ide na subotu, subota na nedelju
assert.deepStrictEqual([ids(p, '2026-12-25'), ids(p, '2026-12-26'), ids(p, '2026-12-27')], ['b1 b2', 'c1 c2', 'd1 d2']);
p = posle(posle(st, '2026-12-26', '2026-12-27'), '2026-12-25', '2026-12-26'); // subota je već na nedelji
assert.deepStrictEqual([ids(p, '2026-12-25'), ids(p, '2026-12-26'), ids(p, '2026-12-27')], ['', 'c1 c2', 'd1 d2']);
p = posle(p, '2026-12-22', '2026-12-26'); // nema više mesta do nedelje: rade se zajedno, ništa se ne gubi
assert.strictEqual(ids(p, '2026-12-26'), 'b1 b2 c1 c2');
// delimično urađen: urađeno ostaje na svom danu, ostatak ide dalje
const pola = { ...st, done: { '2026-12-22': { b1: 'X' } } };
p = posle(pola, '2026-12-22', '2026-12-23');
assert.deepStrictEqual([ids(p, '2026-12-22'), ids(p, '2026-12-23')], ['b1', 'b2']);
// pomeren trening ne kažnjava dan sa kog je otišao, ali kažnjava onaj na koji je stigao
const kazna = (s, k) => L.kaznaZaDan({ ...s, habits: [] , time: { [k]: { skrol: 0 } } }, k).pro;
assert.strictEqual(kazna(st, '2026-12-22'), 10);
p = posle(st, '2026-12-22', '2026-12-23');
assert.deepStrictEqual([kazna(p, '2026-12-22'), kazna(p, '2026-12-23')], [0, 10]);
assert.ok(L.ispravnoStanje(V(p)));
assert.ok(!L.ispravnoStanje({ ...p, pomereno: { '2026-12-22': 'sutra' } }));

// ---------- gem dana ----------
const k = '2026-12-23'; // sreda, dan odmora
const dan = (o = {}) => ({ ...st, habits: [['j1', true], ['j2', true], ['n1'], ['n2'], ['n3']].map(([id, jutro]) => ({ id, text: id, from: '2026-12-14', ...(jutro && { jutro: true }) })), tasks: { [k]: ['t1', 't2', 't3'].map((id) => ({ id, text: id })) }, ...o });
const ura = (...x) => ({ [k]: Object.fromEntries(x.map((i) => [i, i])) });
assert.deepStrictEqual([L.gemDana(dan(), k).ti, L.gemDana(dan(), k).pro, L.gemDana(dan(), k).tvoj], [0, 0, false]);
assert.strictEqual(L.gemDana(dan({ done: ura('j1') }), k).ti, 0); // pola jutra nije poen
assert.strictEqual(L.gemDana(dan({ done: ura('j1', 'j2') }), k).ti, 1);
assert.strictEqual(L.gemDana(dan({ done: ura('j1', 'j2', 'n1', 'n2') }), k).ti, 2); // pola navika
assert.strictEqual(L.gemDana(dan({ done: ura('j1', 'j2', 'n1', 'n2', 't1', 't2') }), k).ti, 3); // dve trećine plana
const pun = dan({ done: ura('j1', 'j2', 'n1', 'n2', 't1', 't2'), time: { [k]: { san: 430 } } });
assert.strictEqual(L.gemDana(pun, k).tvoj, true); // dan odmora: san od 7 h je četvrti poen
assert.strictEqual(L.gemDana({ ...pun, time: { [k]: { san: 430, skrol: 95 } } }, k).pro, 3);
const izj = L.gemDana({ ...pun, time: { [k]: { san: 430, skrol: 130 } } }, k); // dva sata skrola: izjednačenje, treba baš sve
assert.deepStrictEqual([izj.ti, izj.pro, izj.tvoj], [3, 3, false]);
assert.strictEqual(L.gemDana(dan({ done: ura('j1', 'j2', 'n1', 'n2', 'n3', 't1', 't2', 't3'), time: { [k]: { san: 430, skrol: 130 } } }), k).tvoj, true);
assert.strictEqual(L.gemDana({ ...dan(), time: { [k]: { skrol: 300 } } }, k).pro, 4);
assert.strictEqual(L.gemDana({ ...dan(), tajmaut: [k] }, k), null);
assert.strictEqual(L.gemDana(dan({ done: ura('n1', 't1', 'j1'), losDani: [k] }), k).tvoj, true); // loš dan: tri stvari
// trening: dve trećine vežbi
const tr = (n) => L.deloviDana({ ...st, done: { '2026-12-22': Object.fromEntries(['b1', 'b2'].slice(0, n).map((i) => [i, i])) } }, '2026-12-22')[1];
assert.deepStrictEqual([tr(1).ima, tr(2).ima, tr(0).id], [false, true, 'trening']);
// niz i set nedelje
const g = { ...st, gemovi: { '2026-12-19': true, '2026-12-20': true, '2026-12-21': true } };
assert.strictEqual(L.nizGemova(g, '2026-12-22'), 3);
assert.strictEqual(L.nizGemova(g, '2026-12-23'), 0);
assert.strictEqual(L.nizGemova({ ...g, tajmaut: ['2026-12-22'] }, '2026-12-23'), 3);
assert.deepStrictEqual(L.setNedelje(g, '2026-12-23'), { ti: 1, pro: 1 });

// ---------- ormar ----------
const o = O.novOrmar();
assert.ok(O.ispravan(o) && O.ispravan(V(o)));
assert.strictEqual(new Set(O.KOMADI.map((x) => x.id)).size, O.KOMADI.length);
assert.ok(O.KOMPLETI.flat().every((id) => O.PO_ID[id]) && O.KOMPLETI.length === L.NIVOI.length);
assert.strictEqual(new Set(O.KOMPLETI.flat()).size, O.KOMPLETI.flat().length); // nijedan komad nije u dva kompleta
for (const x of O.KOMADI) assert.ok(O.VRSTE.some(([v]) => v === x.vrsta) && [1, 2, 3, 4].includes(x.retkost) && O.slika(x).startsWith('<svg'), x.id);
assert.ok(O.obuci(o, 'm-bela') === false); // majica ne može da se skine, samo da se zameni
assert.ok(O.obuci(o, 'm-finale') === false); // nije tvoja
assert.deepStrictEqual(O.dodajKomplete(o, 1, '2026-12-23'), ['m-bez-teget', 't-bela']);
assert.ok(O.obuci(o, 'm-bez-teget') && O.odelo(o).majica.kroj === 'bez');
assert.ok(O.obuci(o, 't-bela') && O.odelo(o).traka && O.obuci(o, 't-bela') && !O.odelo(o).traka); // drugi dodir skida
const prvi = O.otvoriPaket(V(o), '2026-12-23');
assert.deepStrictEqual(O.otvoriPaket(V(o), '2026-12-23'), prvi); // isti dan, isti sadržaj
let otvoreno = 0;
for (let i = 0; i < 200; i++) { const x = O.otvoriPaket(o, L.pomeri('2026-12-23', i), i); if (x) otvoreno++; }
const stalni = O.KOMADI.filter((x) => x.retkost < 4).length;
assert.strictEqual(Object.keys(o.ima).length, stalni); // sve se sakupi, bez duplikata, a komadi iz kupa nikad ne ispadnu iz paketa
assert.strictEqual(otvoreno, stalni - O.POCETNO.length - 2);
// mesečni kup: dvanaest kompleta, svaki sa svojom šarom; zlato daje sve, bronza samo patike
assert.strictEqual(O.ukupno(o), stalni);
assert.strictEqual(new Set([...Array(12)].map((_, i) => O.komplet(i + 1)[0].o.tip)).size, 12);
for (let i = 1; i <= 12; i++) { assert.deepStrictEqual(O.komplet(i).map((x) => x.vrsta), ['majica', 'reket', 'patike']); assert.deepStrictEqual(O.komplet(i, 'bronza').map((x) => x.vrsta), ['patike']); }
assert.deepStrictEqual(O.komplet(1, 'nista'), []);
assert.strictEqual(O.otvoriPaket(o, '2030-01-01'), null);
assert.ok(L.ispravnoStanje({ ...st, ormar: V(o), gemovi: { '2026-12-23': true }, dueli: { '2026-12-23': { ti: 4, pro: 2, pobeda: true } } }));
assert.ok(!L.ispravnoStanje({ ...st, ormar: { ...o, aura: 'x' } }));
console.log('Gem dana, pomeranje i ormar: sve provere prolaze.');

// sunce u Beogradu: zimi kratak dan, leti dug (NOAA, na par minuta); doba dana po njemu
{
  const L = require('./logika.js');
  const lokalno = (g, m, d) => { const x = L.sunceDana(new Date(g, m - 1, d, 12)); const p = -new Date(g, m - 1, d, 12).getTimezoneOffset(); return [x.izlazak - p, x.zalazak - p]; }; // u UTC, da test važi u svakoj zoni
  const oko = (a, b) => assert.ok(Math.abs(a - b) <= 5, `${a} nije blizu ${b}`);
  oko(lokalno(2026, 12, 22)[0], 6 * 60 + 13); oko(lokalno(2026, 12, 22)[1], 15 * 60 + 1);
  oko(lokalno(2026, 6, 21)[0], 2 * 60 + 52); oko(lokalno(2026, 6, 21)[1], 18 * 60 + 27);
  const s = { gemovi: {}, tajmaut: [] };
  assert.ok(L.publikaPuna(s, '2026-12-22') < 0.05);
  let pre = 0;
  for (let i = 0; i < 30; i++) { s.gemovi[L.pomeri('2026-12-22', -i)] = true; const p = L.publikaPuna(s, '2026-12-22'); assert.ok(p > pre); pre = p; }
  assert.strictEqual(pre, 1);
  delete s.gemovi['2026-12-21']; // prekinut niz: deo publike ostaje
  const posle = L.publikaPuna(s, '2026-12-22');
  assert.ok(posle > 0.6 && posle < 0.95, `${posle}`);
}
