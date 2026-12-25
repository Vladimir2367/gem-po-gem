'use strict';
// Sezona i protivnik nedelje: node test-sezona.js
const assert = require('assert');
const L = require('./logika.js');
Object.assign(global, { pomeri: L.pomeri, danUNedelji: L.danUNedelji, deloviDana: L.deloviDana, skrolFali: L.skrolFali, stavkeZa: L.stavkeZa });
const Z = require('./sezona.js');
const R = require('./rival.js');

// nedelja pripada mesecu svog četvrtka; decembar 2026. se završava u nedelju 3. januara
assert.strictEqual(Z.mesecZa('2026-12-31'), '2026-12');
assert.strictEqual(Z.mesecZa('2027-01-03'), '2026-12');
assert.strictEqual(Z.mesecZa('2027-01-04'), '2027-01');
assert.strictEqual(Z.mesecZa('2026-11-30'), '2026-12');
assert.deepStrictEqual(Z.nedelje('2026-12', '2026-12-21'), ['2026-12-21', '2026-12-28']);
assert.deepStrictEqual(Z.nedelje('2027-01', ''), ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25']);
for (let g = 2026; g < 2030; g++) { let pre = ''; for (let m = 1; m <= 12; m++) { const n = Z.nedelje(`${g}-${String(m).padStart(2, '0')}`, ''); assert.ok(n.length === 4 || n.length === 5); if (pre) assert.strictEqual(n[0], L.pomeri(pre, 7)); pre = n.at(-1); } } // bez rupe i preklapanja
assert.strictEqual(Z.pocni('2026-12-23'), '2026-12-21');
assert.strictEqual(Z.pocni('2026-12-25'), '2026-12-28');

const st = (gemovi, tajmaut = []) => ({ pocetak: '2026-12-14', sezonaOd: '2026-12-21', gemovi: Object.fromEntries(gemovi.map((k) => [k, true])), tajmaut });
const dani = (pon, ...n) => n.map((i) => L.pomeri(pon, i));
// kolo: dobijeno je čim četvrti gem padne, izgubljeno čim više ne može da se stigne
let k = Z.kolo(st(dani('2026-12-21', 0, 1, 2, 3)), '2026-12-21', '2026-12-24');
assert.deepStrictEqual([k.ti, k.pro, k.stanje, k.jos], [4, 0, 'dobijeno', 0]);
k = Z.kolo(st(dani('2026-12-21', 0, 1, 2)), '2026-12-21', '2026-12-24');
assert.deepStrictEqual([k.ti, k.pro, k.stanje, k.jos], [3, 0, 'traje', 1]);
k = Z.kolo(st(dani('2026-12-21', 0)), '2026-12-21', '2026-12-26');
assert.deepStrictEqual([k.ti, k.pro, k.stanje], [1, 4, 'izgubljeno']);
assert.strictEqual(Z.kolo(st(dani('2026-12-21', 0), dani('2026-12-21', 1, 2, 3, 4)), '2026-12-21', '2026-12-26').stanje, 'traje'); // tajm-aut skraćuje kolo: igraju se tri dana
assert.strictEqual(Z.kolo(st([], dani('2026-12-21', 0, 1, 2, 3, 4, 5, 6)), '2026-12-21', '2026-12-29').stanje, 'preskoceno');
assert.strictEqual(Z.kolo(st([]), '2026-12-28', '2026-12-24').stanje, 'ceka');

// ceo kup: dve dobijene nedelje su zlato, i to u trenutku kad padne odlučujući gem finala
const zl = st([...dani('2026-12-21', 0, 1, 2, 3, 4), ...dani('2026-12-28', 0, 1, 2)]);
assert.deepStrictEqual(Z.zakljuci(zl, '2026-12-30').map((d) => d.vrsta), ['kolo']);
assert.deepStrictEqual(Z.zakljuci(zl, '2026-12-30'), []); // isto se ne javlja dvaput
zl.gemovi['2026-12-31'] = true;
let d = Z.zakljuci(zl, '2026-12-31');
assert.deepStrictEqual(d.map((x) => x.vrsta), ['kolo', 'medalja']);
assert.strictEqual(d[1].kup.medalja, 'zlato');
assert.strictEqual(d[0].kolo.ime, 'Finale');
assert.strictEqual(d[1].kup.ime, 'Decembarski kup');
assert.ok(Z.ispravne(zl.sezone) && !Z.ispravne({ '2026-12': { kola: { x: 'dobijeno' } } }) && !Z.ispravne({ decembar: { kola: {} } }) && !Z.ispravne([]));
// izgubljeno polufinale, dobijeno finale: srebro; naknadni tajm-aut preokrene kolo dok kup traje
const sr = st(dani('2026-12-21', 0, 1));
assert.deepStrictEqual(Z.zakljuci(sr, '2026-12-28').map((x) => x.kolo.stanje), ['izgubljeno']);
assert.strictEqual(Z.kup(sr, '2026-12', '2026-12-28').borba, 'srebro');
sr.tajmaut = dani('2026-12-21', 2, 3, 4, 5);
assert.deepStrictEqual(Z.zakljuci(sr, '2026-12-28').map((x) => x.kolo.stanje), ['dobijeno']);
delete sr.sezone; sr.tajmaut = []; for (const x of dani('2026-12-28', 0, 1, 2, 3)) sr.gemovi[x] = true;
assert.strictEqual(Z.zakljuci(sr, '2027-01-04').at(-1).kup.medalja, 'srebro');
// posle dodele dopunjena dva dana iz izgubljenog polufinala: medalja postaje zlatna, javi se jednom i više se ne vraća na goru
for (const x of dani('2026-12-21', 5, 6)) sr.gemovi[x] = true;
assert.deepStrictEqual(Z.zakljuci(sr, '2027-01-05').map((x) => [x.vrsta, x.kup.medalja]), [['kolo', 'zlato'], ['medalja', 'zlato']]);
assert.deepStrictEqual(Z.zakljuci(sr, '2027-01-05'), []);
for (const x of dani('2026-12-21', 5, 6)) delete sr.gemovi[x];
assert.deepStrictEqual([Z.zakljuci(sr, '2027-01-05').length, sr.sezone['2026-12'].medalja], [0, 'zlato']);
assert.strictEqual(Z.zakljuci(st([]), '2027-01-05').at(-1).kup.medalja, 'nista'); // bez ijednog dobijenog kola nema medalje
// mesec dana bez otvaranja: sve se zaključi redom i ništa ne ostane
const dugo = st([]);
Z.zakljuci(dugo, '2027-03-10');
assert.deepStrictEqual(Object.keys(dugo.sezone), ['2026-12', '2027-01', '2027-02', '2027-03']);
assert.ok(['2026-12', '2027-01', '2027-02'].every((m) => dugo.sezone[m].medalja === 'nista') && !dugo.sezone['2027-03'].medalja);

// ---------- protivnik ----------
const osnova = () => ({ pocetak: '2026-12-01', skrolOd: '2026-12-01', tajmaut: [], gemovi: {}, done: {}, time: {}, tasks: {}, training: [0, 2, 4].map((day) => ({ id: `t${day}`, day, text: 'Bench 3x8', from: '2026-01-01' })),
  habits: [{ id: 'j', text: 'Umij se', jutro: true, from: '2026-01-01' }, { id: 'c', text: 'Pročitaj 10 strana', from: '2026-01-01' }, { id: 'v', text: 'Popij 2 l vode', from: '2026-01-01' }] });
const popuni = (bez = () => []) => { const s = osnova(); for (let i = 1; i <= 14; i++) { const kk = L.pomeri('2026-12-21', -i); const b = bez(kk, i); const dan = L.danUNedelji(kk); s.done[kk] = Object.fromEntries(['j', 'c', 'v', ...([0, 2, 4].includes(dan) ? [`t${dan}`] : [])].filter((x) => !b.includes(x[0]) && !b.includes(x)).map((x) => [x, 'x'])); s.time[kk] = { san: b.includes('san') ? 330 : 470, ...(b.includes('skrol') ? { skrol: 95 } : { skrol: 20 }) }; } return s; };
const ik = (t) => (/čita/i.test(t) ? 'knjiga' : /vod/i.test(t) ? 'voda' : 'mec');
assert.strictEqual(R.ko(popuni(), '2026-12-21', ik).ime, 'Ogledalo');
assert.strictEqual(R.ko(popuni((x, i) => (i % 2 ? ['t'] : [])), '2026-12-21', ik).ime, 'Kauč');
assert.strictEqual(R.ko(popuni((x, i) => (i % 3 ? [] : ['san'])), '2026-12-21', ik).ime, 'Noćna ptica');
assert.strictEqual(R.ko(popuni(() => ['skrol']), '2026-12-21', ik).ime, 'Skroler');
const nec = R.ko(popuni(() => ['c']), '2026-12-21', ik);
assert.deepStrictEqual([nec.ime, nec.id, nec.lose, nec.od], ['Nečitko', 'c', 14, 14]);
assert.ok(nec.fraze[0].includes('14 od 14') && nec.fraze.every((f) => !/[{}]|undefined/.test(f)));
assert.strictEqual(R.ko(osnova(), '2026-12-02', ik).ime, 'Stari ja'); // premalo dana
// tajm-aut se ne računa kao preskakanje; ista nedelja uvek daje istog protivnika
const paz = popuni((x, i) => (i < 7 ? ['t', 'c', 'v', 'j'] : [])); paz.tajmaut = [1, 2, 3, 4, 5, 6].map((i) => L.pomeri('2026-12-21', -i));
assert.strictEqual(R.ko(paz, '2026-12-21', ik).ime, 'Ogledalo');
// karta se cepa baš onim što preskače
const dn = popuni(() => ['c']); const r = R.ko(dn, '2026-12-21', ik);
assert.ok(!R.pocepana(dn, '2026-12-21', r)); dn.done['2026-12-21'] = { c: 'x' }; assert.ok(R.pocepana(dn, '2026-12-21', r));
const sk = R.ko(popuni(() => ['skrol']), '2026-12-21', ik); const s2 = popuni(); assert.ok(!R.pocepana(s2, '2026-12-22', sk)); s2.time['2026-12-22'] = { skrol: 60 }; assert.ok(R.pocepana(s2, '2026-12-22', sk));
for (const x of [...Object.values(R.LICA).map((a) => a[3]), ...Object.values(R.NAVIKE).map((a) => a[3])]) assert.ok(x.vrsta && x.opis);
for (let i = 0; i < 20; i++) for (const v of [true, false]) assert.ok(R.fraza(nec, i, v).length > 10);
console.log('sezona i protivnik: ok');
