'use strict';
// Moja teretana: node test-sala.js
const assert = require('assert');
const S = require('./sala.js');
const TR = require('./trener.js');
const upis = (...sets) => [{ sets }];
// bučice po 2,5; ona koje nema se preskače, a upisana uvek postoji
const L = S.lestvica('Kosi potisak bučicama', { bucice: { do: 30, nema: [17.5] } });
assert.deepStrictEqual(L.slice(0, 4), [2.5, 5, 7.5, 10]);
assert.ok(!L.includes(17.5) && L.includes(20) && L.at(-1) === 30);
assert.strictEqual(S.gore(L, 15), 20);
assert.strictEqual(S.dole(L, 19.9), 15);
assert.strictEqual(S.ispod(L, 20), 15);
assert.ok(S.lestvica('Lateralno podizanje', undefined, upis([7, 15])).includes(7));
// šipka: 20 + dva puta ono što se složi; bez malih ploča nema skoka od 2,5
assert.deepStrictEqual(S.lestvica('Ravni benč').slice(0, 3), [20, 22.5, 25]);
assert.deepStrictEqual(S.lestvica('Ravni benč', { ploce: [2.5, 5, 10, 20] }).slice(0, 3), [20, 25, 30]);
assert.deepStrictEqual(S.lestvica('Ravni benč', { ploce: [5, 20] }).slice(0, 4), [20, 30, 40, 50]);
// pojas: od nule, bez sitnica
assert.deepStrictEqual(S.lestvica('Zgib').slice(0, 3), [0, 2.5, 5]);
// sprava sa klinom: po 5, po 2,5 kad si tako upisivao, i tačno kako je podešena
assert.deepStrictEqual(S.lestvica('Lat mašina').slice(0, 3), [5, 10, 15]);
assert.ok(S.lestvica('Lat mašina', undefined, upis([42.5, 10])).includes(47.5));
const sprava = { sprave: { 'Lat mašina': { od: 7, do: 91, korak: 7, mali: 2.5 } } };
assert.deepStrictEqual(S.lestvica('Lat mašina', sprava).slice(0, 4), [7, 9.5, 14, 16.5]);
assert.strictEqual(S.lestvica('Potisak nogama', { sprave: { 'Potisak nogama': { vrsta: 'ploce' } }, ploce: [5, 10, 20] })[0], 10);
// „nema ovog tega“
assert.deepStrictEqual(S.bezTega(undefined, 'Čekić pregib', 17.5), { bucice: { nema: [17.5] } });
assert.ok(!S.lestvica('Lat mašina', S.bezTega(sprava, 'Lat mašina', 14)).includes(14));
assert.strictEqual(S.bezTega({}, 'Ravni benč', 42.5), null);
assert.ok(S.ispravna({}) && S.ispravna(sprava) && S.ispravna({ bucice: { do: 40, nema: [17.5] }, ploce: [5] }));
assert.ok(!S.ispravna({ ploce: ['5'] }) && !S.ispravna({ bucice: { nema: [-1] } }) && !S.ispravna([]) && !S.ispravna({ sprave: { x: { vrsta: 'opruga' } } }));
// trener nikad ne predlaže teg koji ne postoji
{
  const cilj = { serije: 2, pon: 8, do: 12, sek: false };
  const sala = { bucice: { nema: [12.5, 17.5, 22.5] }, ploce: [5, 10, 20], sprave: { 'Lat mašina': { od: 7, do: 91, korak: 7 } } };
  for (const [ime, c] of [['Kosi potisak bučicama', cilj], ['Kosi benč', { serije: 3, pon: 6 }], ['Lat mašina', { serije: 3, pon: 10 }]]) {
    for (let kg = 5; kg <= 60; kg += 5) for (const rez of [[0, 0], [2, 1], [4, 4]]) {
      const log = { '2026-12-14': { a: { ime, sets: [[kg, 10], [kg, 9]], cilj: c, osecaj: 'taman', rez } } };
      const L_ = S.lestvica(ime, sala, [{ sets: [[kg, 10]] }]);
      for (const sad of [[], [[kg, 12, 4]], [[kg, 6, 0]]]) {
        const p = TR.predlogVezbe({ ime, cilj: c, log, datum: '2026-12-21', telo: 78, pocetna: 20, sad, sala });
        assert.ok(L_.includes(p.kg), `${ime}: ${p.kg} kg ne postoji (posle ${kg})`);
      }
    }
  }
}
console.log('Teretana: sve provere prolaze.');
// „Nema ovog tega“ na vežbi bez tega ne sme da upiše nulu, a podaci iz starije verzije koji je imaju moraju da se otvore
assert.strictEqual(S.bezTega({}, 'Podizanje nogu u visu', 0), null);
assert.ok(S.ispravna({ sprave: { 'Podizanje nogu u visu': { nema: [0] } } }) && S.ispravna({ bucice: { nema: [0, 12.5] } }) && !S.ispravna({ bucice: { nema: [-1] } }));
