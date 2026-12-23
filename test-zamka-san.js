// Zamka za skrol i plan spavanja: poeni, krevet preko ponoći, niz noći, provera podataka, tekst obaveštenja.
const assert = require('node:assert');
const L = require('./logika.js');

// zamka: tri besplatna, pa poen po otvaranju, najviše 10
assert.deepStrictEqual([0, 1, 3, 4, 7, 13, 50].map(L.poeniZamke), [0, 0, 0, 1, 4, 10, 10]);
const s = L.novoStanje('2026-12-14');
s.zamka = { '2026-12-19': 6 };
assert.strictEqual(L.poeniZaDan(s, '2026-12-19').pro, 3, 'šest otvaranja: Stari ja +3');
s.tajmaut = ['2026-12-19'];
assert.strictEqual(L.poeniZaDan(s, '2026-12-19').pro, 0, 'na tajm-autu zamka ne daje poene');
delete s.tajmaut;

// krevet = ustajanje minus san, i preko ponoći
assert.strictEqual(L.krevetZa({ cilj: 450, ustajanje: '07:00' }), '23:30');
assert.strictEqual(L.krevetZa({ cilj: 480, ustajanje: '07:45' }), '23:45');
assert.strictEqual(L.krevetZa({ cilj: 510, ustajanje: '04:00' }), '19:30');
assert.strictEqual(L.krevetZa({ cilj: 420, ustajanje: '08:00' }), '01:00');

// niz noći od 7 h: od danas, a dok jutros nije upisan, od juče
s.time = { '2026-12-17': { san: 430 }, '2026-12-18': { san: 420 }, '2026-12-19': { san: 300 } };
assert.strictEqual(L.nizSna(s, '2026-12-19'), 0, 'kratka noć prekida niz');
s.time['2026-12-19'] = {};
assert.strictEqual(L.nizSna(s, '2026-12-19'), 2, 'jutros još nije upisano: računa se do juče');
s.time['2026-12-19'] = { san: 460 };
assert.strictEqual(L.nizSna(s, '2026-12-19'), 3);

// novi podaci prolaze proveru, pokvareni ne
assert.ok(L.ispravnoStanje({ ...s, san: { cilj: 450, ustajanje: '07:00' }, spava: Date.now(), zamkaDo: Date.now() }));
for (const los of [{ san: { cilj: 400, ustajanje: '07:00' } }, { san: { cilj: 450, ustajanje: '13:00' } }, { zamka: { '2026-12-19': -1 } }, { zamka: { juce: 2 } }, { spava: 'sad' }, { zamkaDo: null }]) {
  assert.ok(!L.ispravnoStanje({ ...s, ...los }), JSON.stringify(los));
}

(async () => {
  const z = await import('./api/zamka.mjs');
  assert.deepStrictEqual(z.ZAMKA, L.ZAMKA, 'server i aplikacija imaju isto pravilo');
  assert.match(z.tekstZamke(1, 'Instagram'), /^Instagram, 1\. put danas\. Još 2 besplatna/);
  assert.match(z.tekstZamke(3), /Poslednje besplatno/);
  assert.match(z.tekstZamke(4, 'TikTok'), /^TikTok, 4\. put danas: Stari ja \+1\./);
  assert.match(z.tekstZamke(14), /uzeo svih 10/);
  const p = await import('./api/_podsetnik.mjs');
  assert.deepStrictEqual(p.zaSan([{ krevet: '23:30' }, { krevet: '00:15' }, { jutro: '07:00' }], '23:00'), [{ krevet: '23:30' }]);
  assert.deepStrictEqual(p.zaSan([{ krevet: '00:15' }], '23:45'), [{ krevet: '00:15' }], 'podsetnik pre ponoći za krevet posle ponoći');
  assert.deepStrictEqual(p.proveriDodatno({ krevet: '24:00' }), {}, 'neispravno vreme kreveta se ne čuva');
  console.log('Zamka i san: sve provere prolaze.');
})().catch((e) => { console.error(e); process.exit(1); });
// dremka: zbir noći i dremke važi svuda, a obična noć je sredina upisanih
{
  const s = L.novoStanje('2026-12-01');
  s.time = { '2026-12-20': { san: 400 }, '2026-12-21': { san: 445 }, '2026-12-22': { san: 465 }, '2026-12-23': { san: 430 } };
  s.dremka = { '2026-12-22': 45 };
  assert.strictEqual(L.nocDana(s, '2026-12-22'), 420);
  assert.strictEqual(L.obicnaNoc(s, '2026-12-23'), 420);
  assert.strictEqual(L.obicnaNoc(s, '2026-12-21'), 0); // premalo upisa
  assert.ok(L.ispravnoStanje({ ...s, drema: 1 }) && !L.ispravnoStanje({ ...s, dremka: { juče: 20 } }));
  const umoran = { time: { '2026-12-23': { san: 330 } } };
  assert.strictEqual(L.predlogDremke(umoran, '2026-12-23', 13), 90);
  assert.strictEqual(L.predlogDremke({ time: { '2026-12-23': { san: 395 } } }, '2026-12-23', 13), 25); // malo fali
  assert.strictEqual(L.predlogDremke(umoran, '2026-12-23', 16), 45);
  assert.strictEqual(L.predlogDremke(umoran, '2026-12-23', 18), 0); // kasno, pokvarila bi noć
  assert.strictEqual(L.predlogDremke({ time: { '2026-12-23': { san: 430 } } }, '2026-12-23', 13), 0);
}
