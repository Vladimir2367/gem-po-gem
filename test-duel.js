'use strict';
// Duel dana: node test-duel.js. Pravila i odnos snaga: dan bez ičega se teško dobija, pun dan daje prednost, a pamet vredi više od sreće.
const assert = require('assert');
const L = require('./logika.js');
global.deloviDana = L.deloviDana;
const D = require('./duel.js');

let sm = 1;
const sl = () => { sm = (sm * 1664525 + 1013904223) >>> 0; return sm / 2 ** 32; };
const prazno = { ima: {}, skrol: 0, rekord: false };
const puno = { ima: { bomba: true, kontra: true, skracena: true, citam: true, dah: true, mirna: true }, skrol: 0, rekord: false };
// pametan: čita naviku i bira najbolji odnos poena i rizika; nasumičan: bilo šta
const igraj = (r, nivo, pametan, dan = '2026-12-23', njegova = null) => {
  const m = D.novi(r, dan, nivo, 0.3, njegova);
  let igrao = 0;
  for (let i = 0; i < 400; i++) {
    if (D.njegovaKarta(m)) igrao++;
    assert.ok(igrao < 2);
    const c = D.njegovCilj(m, sl);
    const nagib = m.vidim ? c : pametan ? (sl() < (m.brzo ? 0.45 : 0.8) ? m.navika.bira({ o: m.o, t: m.t, pre: m.pre }) : null) : [-1, 0, 1][Math.floor(sl() * 3)];
    let ko = null;
    if (D.primi(m, c, nagib, sl) === 'prosao') ko = 'pro';
    else {
      const izbor = Object.keys(m.karte).filter((id) => D.moze(m, id)).flatMap((id) => [-1, 0, 1].map((k) => { const e = D.izgledi(m, id, k); return [id, k, e.poen * (100 - e.rizik) / 100 - e.rizik * 0.9 - (m.dah < 3 ? Math.max(0, D.PO_ID[id].dah) * 6 : 0)]; }));
      const [id, k] = pametan && !m.magla ? izbor.reduce((a, b) => (b[2] > a[2] ? b : a)) : izbor[Math.floor(sl() * izbor.length)];
      const u = D.udari(m, id, k, sl);
      ko = u === 'poen' ? 'ti' : u === 'greska' ? 'pro' : null;
    }
    if (ko) { const kraj = D.poenZa(m, ko); if (kraj) return { ti: kraj === 'ti', m, razmena: i }; }
    assert.ok(m.dah >= 0 && m.dah <= m.najvise && m.on >= 0 && Object.values(m.karte).every((x) => x >= 0));
  }
  throw new Error('meč se ne završava');
};
const udeo = (r, nivo, pametan, n = 600) => { let p = 0; for (let i = 0; i < n; i++) p += igraj(r, nivo, pametan, L.pomeri('2026-12-01', i % 60)).ti; return p / n; };
const t = { 'prazan dan, nasumično': udeo(prazno, 1, false), 'prazan dan, pametno': udeo(prazno, 1, true), 'pun dan, nasumično': udeo(puno, 1, false), 'pun dan, pametno': udeo(puno, 1, true), 'pun dan, pametno, nivo 8': udeo(puno, 8, true), 'prazan dan, pametno, nivo 8': udeo(prazno, 8, true) };
if (process.argv.includes('-v')) { console.table(t); let r = 0; for (let i = 0; i < 300; i++) r += igraj(puno, 3, true).razmena; console.log('razmena po meču', (r / 300).toFixed(1)); }
assert.ok(t['pun dan, pametno, nivo 8'] > t['prazan dan, pametno, nivo 8'] + 0.15); // odrađen dan vredi, najviše kad je teško
assert.ok(t['pun dan, pametno'] > t['pun dan, nasumično'] + 0.3); // pamet vredi
assert.ok(t['prazan dan, nasumično'] < 0.3);
assert.ok(t['pun dan, pametno, nivo 8'] > 0.4 && t['pun dan, pametno, nivo 8'] < 0.75, 'na višem nivou ni zagarantovano ni beznadežno');
// njegova karta smeta, ali ne odlučuje; pocepana karta je mala prednost
const R = require('./rival.js');
const sa = (vrsta, r = puno, nivo = 8) => { let n = 0; for (let i = 0; i < 1500; i++) n += igraj(r, nivo, true, `2026-12-${10 + (i % 20)}`, vrsta).ti; return n / 1500; };
const bez = sa(null);
const uticaj = Object.fromEntries([...new Map([...Object.values(R.LICA), ...Object.values(R.NAVIKE)].map((x) => [`${x[3].vrsta} ${x[3].n}`, x[3]]))].map(([ime, x]) => [ime, bez - sa(x)]));
const cepa = sa({ vrsta: 'dah', n: 4, pocepana: true }) - bez;
if (process.argv.includes('-v')) console.log('bez karte', bez.toFixed(3), 'koliko pobeda uzima', uticaj, 'pocepana daje', cepa.toFixed(3));
assert.ok(Object.values(uticaj).every((x) => x > -0.03 && x < 0.2), 'karta je presudna');
assert.ok(cepa > -0.02);
{ const m = D.novi(puno, '2026-12-23', 1, 0.3, { vrsta: 'uzima', n: 1 }); assert.strictEqual(D.njegovaKarta(m), null); m.ti = 2; assert.ok(D.njegovaKarta(m)); assert.strictEqual(D.moze(m, 'bomba'), false); assert.strictEqual(m.uzeta, 'bomba'); assert.strictEqual(D.njegovaKarta(m), null); }
{ const m = D.novi(puno, '2026-12-23', 1, 0.3, { vrsta: 'zakljucaj', n: 2 }); m.ti = 2; D.njegovaKarta(m); assert.ok(!D.moze(m, 'mirna') && D.moze(m, 'spin')); D.poenZa(m, 'pro'); assert.ok(!D.moze(m, 'mirna')); D.poenZa(m, 'pro'); assert.ok(D.moze(m, 'mirna')); }
// pravila
const m = D.novi(puno, '2026-12-23', 1);
assert.strictEqual(m.najvise, 10);
m.o = 1;
assert.ok(D.izgledi(m, 'forhend', -1).poen > D.izgledi(m, 'forhend', 1).poen); // dalje od njega je bolje
assert.ok(D.izgledi(m, 'bomba', 0).poen > D.izgledi(m, 'spin', 0).poen && D.izgledi(m, 'bomba', 0).rizik > D.izgledi(m, 'spin', 0).rizik);
assert.strictEqual(D.izgledi(m, 'mirna', 0).rizik, 0);
const a = D.izgledi(m, 'forhend', -1).poen; m.mete = [-1, -1, -1];
assert.ok(D.izgledi(m, 'forhend', -1).poen < a); // stalno isto mesto: čeka te
for (let i = 0; i < 3; i++) D.udari(m, 'bomba', 0, () => 0.5);
assert.strictEqual(D.moze(m, 'bomba'), false); // potrošena
// karte iz dana
const k = '2026-12-23';
const s = { ...L.novoStanje('2026-12-14'), habits: [{ id: 'j', text: 'x', from: '2026-12-14', jutro: true }, { id: 'n', text: 'x', from: '2026-12-14' }], tasks: { [k]: [{ id: 't', text: 'x' }] }, done: { [k]: { j: 'x', n: 'x' } }, time: { [k]: { san: 430, skrol: 100 } } };
const r = D.ruka(s, k);
assert.deepStrictEqual(r.ima, { bomba: false, kontra: false, skracena: true, citam: false, dah: true, mirna: true });
assert.strictEqual(r.skrol, 2);
assert.strictEqual(D.nivo({ dueli: { '2026-12-20': { pobeda: true }, '2026-12-21': { pobeda: true }, '2026-12-22': { pobeda: false } } }, k), 3);
console.log('Duel: sve provere prolaze.');
