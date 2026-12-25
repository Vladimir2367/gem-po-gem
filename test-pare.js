'use strict';
const assert = require('node:assert/strict');
const PARE = require('./pare.js');
const { ispravnoStanje, novoStanje } = require('./logika.js');

assert.equal(PARE.iznos('1.200'), 1200);
assert.equal(PARE.iznos('1 200'), 1200);
assert.equal(PARE.iznos('99,50'), 100);
for (const x of ['', '0', '-5', '12a', '1e9', '999999999']) assert.equal(PARE.iznos(x), null, x);
const troskovi = { '2026-12-01': [{ id: 'a', iznos: 500, kat: 'Hrana' }], '2026-12-31': [{ id: 'b', iznos: 900, kat: 'Izlazak' }, { id: 'c', iznos: 600, kat: 'Hrana' }], '2027-01-01': [{ id: 'd', iznos: 1, kat: 'Hrana' }] };
assert.deepEqual(PARE.mesec(troskovi, '2026-12'), { ukupno: 2000, po: [['Hrana', 1100], ['Izlazak', 900]] });
assert.equal(PARE.dnevno(3100, 0, '2026-12-01'), 100);
assert.equal(PARE.dnevno(3100, 3000, '2026-12-31'), 100);
assert.equal(PARE.dnevno(1000, 2000, '2026-12-31'), 0);
const pare = { limit: 30000, troskovi, cilj: { ime: 'Duks', iznos: 5000, uplate: { '2026-12-25': 1000 } } };
const s = { ...novoStanje('2026-12-25'), pare };
assert.ok(ispravnoStanje(s));
assert.equal(PARE.ustedjeno(pare.cilj), 1000);
// dve uplate istog dana mogu zajedno da pređu granicu jednog unosa; podaci i dalje moraju da se otvore
assert.ok(ispravnoStanje({ ...s, pare: { ...pare, cilj: { ...pare.cilj, uplate: { '2026-12-25': 120000000 } } } }));
assert.ok(!ispravnoStanje({ ...s, pare: { troskovi: { '2026-12-01': [{ id: 'a', iznos: 1.5, kat: 'Hrana' }] } } }));
assert.ok(!ispravnoStanje({ ...s, pare: { troskovi: { '2026-12-01': [{ id: 'a', iznos: 5, kat: 'Zlato' }] } } }));
