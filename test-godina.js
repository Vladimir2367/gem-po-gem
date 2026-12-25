'use strict';
const assert = require('node:assert/strict');
const GODINA = require('./godina.js');
const L = require('./logika.js');
Object.assign(global, { pomeri: L.pomeri, danUNedelji: L.danUNedelji, deloviDana: L.deloviDana, skrolFali: L.skrolFali, stavkeZa: L.stavkeZa });
const SEZONA = require('./sezona.js');
const { poeniZaDan, ispravnoStanje, novoStanje } = require('./logika.js');

assert.equal(GODINA.veliki('2026-12'), null);
assert.equal(GODINA.veliki('2026-09'), null, 'veliki turniri su od 2027');
assert.equal(GODINA.veliki('2027-05').ime, 'Beogradska šljaka');
assert.equal(SEZONA.kup({ sezonaOd: '2026-12-21', gemovi: {} }, '2027-01', '2027-01-05').ime, 'Zimski vrh');
assert.equal(SEZONA.kup({ sezonaOd: '2026-12-21', gemovi: {} }, '2027-02', '2027-02-05').ime, 'Februarski kup');
const sezone = { '2026-12': { medalja: 'zlato' }, '2027-01': { medalja: 'zlato' }, '2027-02': { medalja: 'srebro' }, '2027-03': { medalja: 'nista' } };
assert.equal(GODINA.poeni(sezone, 2027), 2600, 'veliki nosi duplo, prošla godina se ne broji');
assert.equal(GODINA.naListi(0), 'Van liste');
assert.equal(GODINA.naListi(16000), 'Broj 1');
assert.equal(GODINA.godinaZa('2026-12-25'), 2027);
assert.equal(GODINA.godinaZa('2028-03-01'), 2028);

const cilj = { id: 'c-a', ime: 'Cilj', koraci: [{ id: 'k-a', text: 'prvi' }, { id: 'k-b', text: 'drugi' }] };
assert.equal(GODINA.sledeci(cilj, GODINA.uradjeni({ '2027-01-02': { 'k-a': 'prvi', x: 'y' } })).id, 'k-b');
assert.equal(GODINA.sledeci(cilj, GODINA.uradjeni({})).id, 'k-a', 'skinuta kvačica vraća korak');

const s = { ...novoStanje('2027-01-02'), ciljevi: [cilj] };
assert.ok(ispravnoStanje(s));
assert.ok(!ispravnoStanje({ ...s, ciljevi: [{ ...cilj, ime: '' }] }));
assert.ok(!ispravnoStanje({ ...s, ciljevi: Array(6).fill(cilj) }));
// korak štikliran na Danas je obična stavka plana: nosi poen
s.tasks['2027-01-02'] = [{ id: 'k-a', text: 'prvi', time: '', tezina: 1 }];
s.done['2027-01-02'] = { 'k-a': 'prvi' };
assert.equal(poeniZaDan(s, '2027-01-02').ti, 1);
