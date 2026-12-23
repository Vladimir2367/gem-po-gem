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
const r = N.raspored(p);
assert.deepStrictEqual(r.map((k) => k.id), ['uvod', 'servis', 'forhend', 'rival', 'lice', 'saka', 'okret', 'kraj']);
for (const k of r) assert.ok(k.od * 2 === Math.round(k.od * 2) && k.traje > 0); // rez je uvek na otkucaju
r.reduce((od, k) => { assert.strictEqual(k.od, od); return od + k.traje; }, 0);
assert.deepStrictEqual(N.raspored(p, ['kilaze', 'tezina', 'san']).map((k) => k.id), ['uvod', 'servis', 'rival', 'saka', 'kraj']);
// prazna nedelja: snimak i dalje ima početak, servis i kraj
const pr = N.podaci({ log: {}, tezina: {} }, '2026-12-14', { ...st, san: null, skrol: null, skrolDana: 0, tezina: null }, { rival });
assert.deepStrictEqual(N.raspored(pr).map((k) => k.id), ['uvod', 'servis', 'rival', 'kraj']);
const sa = (snimak) => L.ispravnoStanje({ ...L.novoStanje('2026-12-14'), snimak });
assert.ok(sa({ ime: 'x', bez: ['san'] }) && !sa({ ime: 5, bez: [] }) && !sa({ ime: 'x'.repeat(30), bez: [] }) && !sa([]));
console.log('Snimak nedelje: sve provere prolaze.');
