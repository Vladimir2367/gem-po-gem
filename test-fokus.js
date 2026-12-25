'use strict';
const assert = require('node:assert/strict');
const FOKUS = require('./fokus.js');
const { poeniZaDan, ispravnoStanje, novoStanje, kljuc } = require('./logika.js');

const M = 60000;
const od = new Date(2026, 11, 26, 10).getTime();
const f = { dani: {}, sad: { od, plan: 50, kat: 'ucenje' } };
assert.equal(FOKUS.uhvati(f, od - M), false, 'otvaranje pre bloka ga ne kvari');
assert.deepEqual(FOKUS.zavrsi(f, od + 70 * M, kljuc), { dan: '2026-12-26', kat: 'ucenje', min: 50, prekid: 0 }, 'ne broji preko plana');
assert.equal(f.sad, undefined);
assert.deepEqual(FOKUS.poeni(f.dani['2026-12-26']), { ti: 2, pro: 0 });
assert.equal(FOKUS.uhvati(f, od + 10 * M), true, 'i kad zamka stigne posle bloka');
assert.deepEqual(FOKUS.poeni(f.dani['2026-12-26']), { ti: 0, pro: 1 });

assert.equal(FOKUS.zavrsi({ dani: {}, sad: { od, plan: 25, kat: 'posao' } }, od + 30000, kljuc), null, 'kraće od minuta se ne pamti');
assert.deepEqual(FOKUS.poeni(Array(6).fill([od, 50, 0])), { ti: FOKUS.NAJVISE, pro: 0 });
assert.deepEqual(FOKUS.poeni([[od, 24, 0]]), { ti: 0, pro: 0 });

const s = { ...novoStanje('2026-12-26'), fokus: { dani: { '2026-12-26': [[od, 50, 0], [od + 90 * M, 25, 1]] } } };
assert.deepEqual(poeniZaDan(s, '2026-12-26'), { ti: 2, pro: 1 });
assert.ok(ispravnoStanje(s));
assert.ok(ispravnoStanje({ ...s, fokus: { dani: {}, sad: { od, plan: 90, kat: 'a-x', prekid: 1 } } }));
assert.ok(!ispravnoStanje({ ...s, fokus: { dani: {}, sad: { od, plan: 40, kat: 'ucenje' } } }));
assert.ok(!ispravnoStanje({ ...s, fokus: { dani: { juce: [] } } }));
