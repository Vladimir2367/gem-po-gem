'use strict';
const assert = require('node:assert/strict');
const LJUDI = require('./ljudi.js');
const { ispravnoStanje, novoStanje } = require('./logika.js');

assert.equal(LJUDI.doRodjendana('12-25', '2026-12-25'), 0);
assert.equal(LJUDI.doRodjendana('01-02', '2026-12-30'), 3);
assert.equal(LJUDI.doRodjendana('12-24', '2026-12-25'), 364);
assert.equal(LJUDI.doRodjendana('02-29', '2027-02-28'), 0); // prosta godina: slavi se 28.
assert.equal(LJUDI.doRodjendana('02-29', '2028-02-28'), 1);

const o = { id: 'l-a', ime: 'Neko', od: '2026-12-01', na: 14, j: [] };
assert.equal(LJUDI.kasni(o, '2026-12-10'), -5);
assert.equal(LJUDI.kasni(o, '2026-12-15'), 0);
assert.equal(LJUDI.kasni({ ...o, j: ['2026-12-20'] }, '2026-12-25'), -9);
assert.equal(LJUDI.kasni({ ...o, na: undefined }, '2026-12-25'), null);
assert.equal(LJUDI.zaDanas([o], '2026-12-10').length, 0);
assert.deepEqual(LJUDI.oznaci(['2026-12-20'], '2026-12-11', true), ['2026-12-11', '2026-12-20'], 'stari dan ide na svoje mesto');
assert.deepEqual(LJUDI.oznaci(['2026-12-20'], '2026-12-20', false), []);
assert.equal(LJUDI.oznaci(['1', '2', '3', '4', '5'], '6', true).length, 5);
assert.equal(LJUDI.zaDanas([o], '2026-12-15').length, 1);
assert.equal(LJUDI.zaDanas([{ ...o, j: ['2026-12-25'] }], '2026-12-25').length, 1); // štiklirano ostaje do kraja dana
assert.equal(LJUDI.zaDanas([{ id: 'l-b', ime: 'B', od: '2026-12-01', rodj: '12-25', j: [] }], '2026-12-25').length, 1);

const s = { ...novoStanje('2026-12-25'), ljudi: [o, { id: 'l-b', ime: 'B', od: '2026-12-01', rodj: '03-05', j: ['2026-12-02'] }] };
assert.ok(ispravnoStanje(s));
assert.ok(!ispravnoStanje({ ...s, ljudi: [{ ...o, na: 5 }] }));
assert.ok(!ispravnoStanje({ ...s, ljudi: [{ ...o, id: 'l-"><img' }] }));
assert.ok(!ispravnoStanje({ ...s, ljudi: [{ ...o, ime: '' }] }));
assert.ok(!ispravnoStanje({ ...s, ljudi: [{ ...o, j: undefined }] }));
