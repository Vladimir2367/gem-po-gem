'use strict';
// Snimak nedelje: node test-snimak.js. Podaci i raspored; slika i MP4 se proveravaju u pregledaču.
const assert = require('assert');
const L = require('./logika.js');
Object.assign(global, { pomeri: L.pomeri, danUNedelji: L.danUNedelji });
const N = require('./snimak.js');
const upis = (sets, o = {}) => ({ ime: 'Bench', cilj: { serije: 3, pon: 8 }, sets, ...o });
const log = {};
for (let i = 0; i < 9; i++) log[L.pomeri('2026-11-16', i * 4)] = { t1: upis([[60 + i * 1.25, 8], [60 + i * 1.25, 8]]), t2: { ...upis([[20, 12]]), ime: 'Biceps' } };
log['2026-12-16'] = { t1: upis([[72.5, 8], [72.5, 7]]), t3: { ...upis([[0, 15]]), ime: 'Zgib' } };
const v = N.vezbaNedelje(log, '2026-12-14', 80);
assert.strictEqual(v.ime, 'Bench'); // jedina koja jasno raste
assert.deepStrictEqual(v.set, [72.5, 8]);
assert.ok(v.rast > 5 && v.rast < 20 && v.nedelja >= 4 && v.kriva.length === 10 && v.kriva.at(-1) > v.kriva[0], JSON.stringify(v));
// šum bez napretka se ne hvali
const sum = {}; [60, 66, 58, 65, 59, 66, 60, 64].forEach((kg, i) => { sum[L.pomeri('2026-11-18', i * 4)] = { t1: upis([[kg, 8]]) }; });
assert.strictEqual(Math.round(N.vezbaNedelje(sum, '2026-12-14', 80).rast), 0);
assert.strictEqual(N.vezbaNedelje({ '2026-12-15': { t: { ...upis([[0, 10]]), ime: 'Zgib' } } }, '2026-12-14', 80), null);
assert.strictEqual(N.vezbaNedelje({}, '2026-12-14', 80), null);

const st = { ti: 200, pro: 90, trening: 3, treningPlan: 4, kvacice: 40, san: 440, skrol: 350, skrolDana: 7, tezina: 78.4 };
const s = { log, tezina: { '2026-12-08': 78.1, '2026-12-17': 78.4 } };
const rival = { ime: 'Skroler', protiv: 'Skrolera' };
const p = N.podaci(s, '2026-12-14', st, { rival });
assert.strictEqual(p.skrol, 50); // dnevno
assert.strictEqual(p.razlika, 0.3);
assert.strictEqual(p.tona, 3788); // svi treninzi te nedelje, i lake vežbe
const red = (x) => x.map((k) => k.id).filter((id) => id !== 'dan');
const r = N.raspored(p);
assert.deepStrictEqual(red(r), ['zora', 'tunel', 'naslov', 'kilaze', 'forhend', 'navike', 'lice', 'saka', 'okret', 'rival', 'servis', 'spisak', 'kraj']);
assert.strictEqual(r.filter((k) => k.id === 'dan').length, 7); // svaki dan je svoj kadar
for (const k of r) assert.ok(k.od * 2 === Math.round(k.od * 2) && k.traje > 0); // rez je uvek na otkucaju
const kraj = r.reduce((od, k) => { assert.strictEqual(k.od, od); return od + k.traje; }, 0);
assert.ok(kraj >= 50 && kraj <= 70, `film je oko minut, a ne ${kraj} s`);
assert.deepStrictEqual(red(N.raspored(p, ['kilaze', 'tezina', 'san'])), ['zora', 'tunel', 'naslov', 'navike', 'saka', 'rival', 'servis', 'kraj']);
// dan sa treningom udara lopticu, dan bez njega je miran; dani posle današnjeg se ne izmišljaju
assert.ok(['forhend', 'servis', 'bekhend', 'sirom'].includes(r.find((k) => k.id === 'dan' && p.dani[k.i].trening).pokret));
assert.strictEqual(N.podaci(s, '2026-12-14', st, { rival, danas: '2026-12-16' }).dani.length, 3);
// uspesi: samo ono čega je stvarno bilo, i ništa što je korisnik isključio
{
  const sa = { ...s, log: { '2026-12-16': { t: upis([[72.5, 8]], { rekord: true }) } }, gemovi: { '2026-12-14': true, '2026-12-15': true, '2026-12-22': true }, dueli: { '2026-12-15': { pobeda: true }, '2026-12-16': { pobeda: false } }, time: { '2026-12-14': { san: 450 }, '2026-12-15': { san: 300 } }, ormar: { ima: { a: '2026-12-15', b: '2026-11-02' } }, rekordi: [{ ime: 'Bench', trofeji: [{ datum: '2026-12-16', kg: 70, pon: 5 }] }] };
  const q = N.podaci(sa, '2026-12-14', st, { rival, skrolPre: 80 });
  assert.deepStrictEqual(q.uspesi([]).map(([broj, sta]) => `${broj} ${sta}`), ['2 gema dana', '3 od 4 treninga', '580 kg podignuto', '1 novi rekord', '1 pobeđen najjači stari ja', '40 urađenih stvari', '1 noć od 7 sati i više', '−30 min skrola dnevno', '1 dobijen duel']);
  assert.ok(!q.uspesi(['kilaze', 'san', 'skrol']).some(([, sta]) => /kg|rekord|noć|skrol/.test(sta)));
  assert.strictEqual(q.gemova, 2);
}
// prazna nedelja: film i dalje ima početak, dane, servis i kraj
const pr = N.podaci({ log: {}, tezina: {} }, '2026-12-14', { ...st, kvacice: 0, trening: 0, san: null, skrol: null, skrolDana: 0, tezina: null }, { rival });
assert.deepStrictEqual(red(N.raspored(pr)), ['zora', 'tunel', 'naslov', 'rival', 'servis', 'kraj']);
const sa = (snimak) => L.ispravnoStanje({ ...L.novoStanje('2026-12-14'), snimak });
assert.ok(sa({ ime: 'x', bez: ['san'] }) && !sa({ ime: 5, bez: [] }) && !sa({ ime: 'x'.repeat(30), bez: [] }) && !sa([]));
console.log('Snimak nedelje: sve provere prolaze.');
