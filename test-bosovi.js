// Bosovi (najjači stari ja): korak jačanja, trofej posle pobede, provera podataka.
const assert = require('node:assert');
const N = require('./napredak.js');
const L = require('./logika.js');

assert.deepStrictEqual(N.korakBosa({ ime: 'Kosi benč', kg: 100, pon: 5 }), { kg: 102.5, pon: 5 });
assert.deepStrictEqual(N.korakBosa({ ime: 'Lateralno podizanje', kg: 8, pon: 12 }), { kg: 9, pon: 12 }, 'sitne bučice idu po 1 kg');
assert.deepStrictEqual(N.korakBosa({ ime: 'Zgib', kg: 0, pon: 42 }), { kg: 0, pon: 43 }, 'bez tega: ponavljanje više');
assert.deepStrictEqual(N.korakBosa({ ime: 'Zgib', kg: 15, pon: 5 }), { kg: 17.5, pon: 5 }, 'teg na zgibu ide po 2,5');

const r = { id: 'r-a1', ime: 'Kosi benč', kg: 60, pon: 5, sada: { kg: 55, pon: 5, datum: '2026-12-01' } };
const p = N.pobediBosa(r, '2026-12-20');
assert.deepStrictEqual(p, { id: 'r-a1', ime: 'Kosi benč', kg: 62.5, pon: 5, trofeji: [{ datum: '2026-12-20', kg: 60, pon: 5 }] }, 'ručno „sada“ posle pobede ne važi');
assert.strictEqual(N.pobediBosa(p, '2026-12-27').trofeji.length, 2);

// pao bos: serija iz dnevnika jača od rekorda
const log = { '2026-12-20': { x: { ime: 'Kosi benč', sets: [[62.5, 5]], cilj: { serije: 3, pon: 5 } } } };
assert.ok(N.kaRekordu(r, log, 75, '2026-12-20').oboren);
assert.ok(!N.kaRekordu(p, { '2026-12-20': { x: { ime: 'Kosi benč', sets: [[60, 5]], cilj: { serije: 3, pon: 5 } } } }, 75, '2026-12-20').oboren);

// trofeji prolaze proveru podataka, pokvareni ne
const s = L.novoStanje('2026-12-14');
assert.ok(L.ispravnoStanje({ ...s, rekordi: [p] }));
assert.ok(!L.ispravnoStanje({ ...s, rekordi: [{ ...p, trofeji: [{ datum: 'juče', kg: 60, pon: 5 }] }] }));
assert.ok(!L.ispravnoStanje({ ...s, rekordi: [{ ...p, trofeji: {} }] }));
console.log('Bosovi: sve provere prolaze.');
