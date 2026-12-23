'use strict';
// Plan koji uči: node test-obim.js  (dugačka simulacija: alati/trener/sim_obim.js)
const assert = require('assert');
const O = require('./obim.js');
const L = require('./logika.js');
const TR = require('./trener.js');
const st = (x) => ({ plan: 8, ura: 8, upisa: 6, palo: 0, bol: null, rast: { b: 0.006, se: 0.002 }, pre: null, posl: null, vraceno: false, ...x });
const o = (x, y) => O.odluka('Grudi', st(x), y);
assert.strictEqual(o({ bol: 'Kosi benč' }).za, -1);
assert.strictEqual(o({ upisa: 1 }).za, 0);
assert.strictEqual(o({ plan: 12, ura: 6 }).za, 0); // prvo odradi što je u planu
assert.ok(/San prvo/.test(o({ plan: 9, ura: 9 }, { san: 340 }).razlog));
assert.strictEqual(o({ plan: 9, ura: 9 }).za, 1); // ima mesta i oporavlja se
assert.strictEqual(o({ plan: 9, ura: 9, posl: { za: 1, nedelja: 2 } }).za, 0); // čeka da vidi
assert.strictEqual(o({ plan: 12, ura: 12 }).za, 0); // raste, ne diraj
assert.strictEqual(o({ plan: 12, ura: 12 }, { vazan: true }).za, 1); // prioritet ide dalje
const nazad = o({ plan: 13, ura: 13, rast: { b: 0, se: 0.002 }, pre: { b: 0.007, se: 0.002 }, posl: { za: 1, nedelja: 5 } });
assert.ok(nazad.za === -1 && nazad.nazad);
assert.ok(o({ plan: 15.5, ura: 15.5 }).za < 0); // preko granice
assert.ok(o({ plan: 13, ura: 13, vraceno: true, rast: { b: 0, se: 0.003 } }).zamena);
// raspored: nova serija na sporednu vežbu sa najmanje serija, nikad preko četiri; skidanje sa najveće
const S = [{ id: 'a', day: 0, misic: 'Grudi', serije: 3 }, { id: 'b', day: 0, misic: 'Grudi', serije: 2, do: 12 }, { id: 'c', day: 5, misic: 'Grudi', serije: 2, do: 12 }];
assert.deepStrictEqual(O.rasporedi(S, { Grudi: 2 }), { b: 3, c: 3 });
assert.deepStrictEqual(O.rasporedi(S, {}), {});
assert.ok(Object.values(O.rasporedi(S, { Grudi: 20 })).every((n) => n <= 5));
assert.ok(Object.values(O.rasporedi(S, { Grudi: -20 })).every((n) => n >= 1));
assert.deepStrictEqual(O.rasporedi(S, { Grudi: 2 }, 14), {}); // nema vremena
// prihvatanje: dani pre `od` ostaju po starom, i stanje prolazi proveru kopije
let v = O.primeni({}, [{ misic: 'Biceps', za: 1 }], '2026-12-28', '2026-12-28');
v = O.primeni(v, [{ misic: 'Biceps', za: -1, nazad: true }], '2027-02-01', '2027-02-01');
assert.ok(!('Biceps' in v.delta) && v.pre.Biceps === 1 && v.istorija.length === 2 && v.istorija[1].izmene[0].nazad);
assert.ok(L.ispravnoStanje({ ...L.novoStanje('2026-12-14'), volumen: v, trener: { vazni: ['Ramena', 'Biceps'], najduze: 90, sam: false } }));
assert.ok(!L.ispravnoStanje({ ...L.novoStanje('2026-12-14'), volumen: { pon: 'juče' } }) && !L.ispravnoStanje({ ...L.novoStanje('2026-12-14'), trener: { vazni: ['Uši'] } }));
// premalo podataka: nema predloga
assert.strictEqual(O.predlog({ log: { '2026-12-21': {} }, stavke: S, danas: '2026-12-22', pon: '2026-12-21' }), null);
// pet nedelja urednog rasta na nedovoljno serija: predlog dodaje, i to najviše dva mišića
{
  const stavke = [['Kosi benč', 'Grudi', 3], ['Lateralno podizanje', 'Bočno rame', 3, 20], ['Biceps pregib', 'Biceps', 3, 12], ['Zgib', 'Leđa', 3]].map(([ime, misic, serije, d], i) => ({ id: `x${i}`, day: i, ime, misic, serije, do: d }));
  const log = {};
  for (let w = 0; w < 5; w++) for (const x of stavke) { const kg = x.ime === 'Zgib' ? 2.5 * w : { Grudi: 60, 'Bočno rame': 7.5, Biceps: 20 }[x.misic]; log[L.pomeri('2026-11-16', w * 7 + x.day)] = { [x.id]: { ime: x.ime, sets: Array.from({ length: x.serije }, () => [kg, (x.do ? 12 : 6) + w]), rez: Array(x.serije).fill(1), cilj: { serije: x.serije, pon: x.do ? 8 : 5, ...(x.do && { do: x.do }) }, osecaj: 'taman' } }; }
  const p = O.predlog({ log, stavke, danas: '2026-12-21', pon: '2026-12-21', telo: 78, trener: { vazni: ['Ramena', 'Biceps'], najduze: 90 } });
  assert.ok(p.izmene.length >= 1 && p.izmene.filter((x) => x.za > 0).length <= 2 && ['Bočno rame', 'Biceps'].includes(p.izmene[0].misic), JSON.stringify(p));
  assert.ok(p.izmene.every((x) => x.na - x.od === x.za));
}
console.log('Plan koji uči: sve provere prolaze.');
