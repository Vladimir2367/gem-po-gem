'use strict';
// Trener: node test-trener.js. Simulacija stotina vežbača i poređenje sa starim motorom su u alati/trener/ (van sajta).
const assert = require('assert');
const N = require('./napredak.js');
const L = require('./logika.js');
const TR = require('./trener.js');
const cilj = { serije: 3, pon: 8, sek: false };

// ---------- trener: snaga iz serija, pa sledeća serija ----------
const blizu = (a, b, t = 0.6) => assert.ok(Math.abs(a - b) <= t, `${a} nije blizu ${b}`);
// tabela 6 iz rada (Marzagao 2026) i primer: 13 kg × 10 je oko 22 kg; povratak iz snage daje ista ponavljanja
blizu(TR.snagaOd(13, 10), 22, 0.5);
for (const [kg, pon] of [[60, 5], [20, 12], [100, 3], [7.5, 18]]) blizu(TR.ponZa(kg, TR.snagaOd(kg, pon)), pon, 1e-6);
// umor (Refalo 2023, odmor 4 min, 75%): do otkaza 12 → 5 ponavljanja u šestoj seriji, sa 3 u rezervi 9 → 6
const sestaSerija = (rez) => { let F = 0; for (let i = 0; i < 5; i++) F = TR.umori(F, rez, 240); return TR.ponZa(75, TR.snagaOd(75, 12) * (1 - F)) - rez; };
blizu(sestaSerija(0), 5, 1);
blizu(sestaSerija(3), 6, 1.2);
const dnevnik = (ime, ...t) => Object.fromEntries(t.map(([datum, sets, x = {}]) => [datum, { a: { ime, sets, cilj: x.cilj || cilj, osecaj: x.osecaj || 'taman', ...(x.rez && { rez: x.rez }), ...(x.laka && { laka: true }) } }]));
const pr = (log, x = {}) => TR.predlogVezbe({ ime: 'Kosi benč', cilj, log, datum: '2026-12-21', telo: 78, pocetna: 50, ...x });
const p1 = pr({});
assert.ok(p1.kg >= 40 && p1.kg <= 50 && p1.serije === 3 && p1.serija.length === 3); // prvi put: oprezno od početne procene
// KLJUČNO: uradio je mnogo više od plana → sledeći put mnogo teže, ne samo jedan korak
const mnogo = pr(dnevnik('Kosi benč', ['2026-12-14', [[50, 14], [50, 13], [50, 12]], { rez: [2, 1, 1] }]));
assert.ok(mnogo.kg >= 55 && mnogo.pon >= 8, `premalo: ${mnogo.kg}`);
assert.ok(/preko cilja/.test(mnogo.razlog));
// stao je tačno na planu sa rezervom: bar malo naviše; do kraja i ispod cilja: ne naviše
assert.ok(pr(dnevnik('Kosi benč', ['2026-12-14', [[50, 8], [50, 8], [50, 8]], { rez: [3, 2, 2] }])).kg >= 50);
const tesko = pr(dnevnik('Kosi benč', ['2026-12-14', [[60, 8], [60, 6], [60, 5]], { rez: [0, 0, 0], osecaj: 'nije' }]));
assert.ok(tesko.kg < 60 && tesko.kg >= 50, `${tesko.kg}`);
// usred treninga: prelako odmah diže, preteško odmah spušta, pogođeno ostaje
const uradio = dnevnik('Kosi benč', ['2026-12-14', [[50, 8], [50, 8], [50, 8]], { rez: [2, 1, 1] }]);
const k0 = pr(uradio).kg;
assert.ok(pr(uradio, { sad: [[k0, 12, 4]] }).kg > k0);
assert.ok(pr(uradio, { sad: [[k0, 8, 4]] }).kg > k0); // „mogao sam još 4+“ uvek diže
assert.ok(pr(uradio, { sad: [[k0, 5, 0]] }).kg < k0);
assert.strictEqual(pr(uradio, { sad: [[k0, 8, 2]] }).serija.length, 2);
// čučanj i mrtvo dizanje: ni posle „4+“ nema skoka preko 15%
const cuc = pr(dnevnik('Čučanj', ['2026-12-14', [[60, 8], [60, 8], [60, 8]], { rez: [2, 1, 1] }]), { ime: 'Čučanj', pocetna: 60, sad: [[62.5, 11, 4]] }).kg;
assert.ok(cuc > 62.5 && cuc <= 62.5 * 1.15, `${cuc}`);
// bol: 20% lakše; duga pauza: lakše; bučice samo po 2,5 kg; šipka nikad ispod prazne
assert.ok(pr(dnevnik('Kosi benč', ['2026-12-14', [[60, 8], [60, 8], [60, 8]], { osecaj: 'bol' }])).kg <= 50);
assert.ok(pr(dnevnik('Kosi benč', ['2026-10-01', [[60, 8], [60, 8], [60, 8]], { rez: [2, 1, 1] }])).kg < 60);
const otkaz = { serije: 2, pon: 8, do: 12, sek: false };
const buc = (sets, rez) => pr(dnevnik('Kosi potisak bučicama', ['2026-12-14', sets, { cilj: otkaz, rez }]), { ime: 'Kosi potisak bučicama', cilj: otkaz, pocetna: 20 });
assert.ok(buc([[20, 12], [20, 10]], [0, 0]).kg % 2.5 === 0);
assert.ok(buc([[20, 14], [20, 12]], [0, 0]).kg > 20);
assert.strictEqual(buc([[20, 9], [20, 8]], [0, 0]).kg, 20);
assert.ok(buc([[20, 9], [20, 8]], [0, 0]).pon >= 9);
assert.ok(pr(dnevnik('Kosi benč', ['2026-12-14', [[20, 3], [20, 2], [20, 1]], { rez: [0, 0, 0] }])).kg >= 20);
// greška u kucanju (75 umesto 7,5) ne sme da pokvari procenu
const lat2 = { serije: 2, pon: 12, do: 20, sek: false };
const latDobro = [['2026-12-01', [[7.5, 15], [7.5, 13]], { cilj: lat2, rez: [0, 0] }], ['2026-12-08', [[7.5, 16], [7.5, 14]], { cilj: lat2, rez: [0, 0] }]];
const latGreska = pr(dnevnik('Lateralno podizanje', ...latDobro, ['2026-12-15', [[75, 15], [75, 14]], { cilj: lat2, rez: [0, 0] }]), { ime: 'Lateralno podizanje', cilj: lat2, pocetna: 6 });
assert.ok(latGreska.snaga < 45, `${latGreska.snaga}`);
// lagane bučice: teg koji postoji i ponavljanja iz raspona; ispod raspona samo kad je lakša bučica već prelaka
const lat = (sets, rez, c = lat2) => pr(dnevnik('Lateralno podizanje', ['2026-12-14', sets, { cilj: c, rez }]), { ime: 'Lateralno podizanje', cilj: lat2, pocetna: 6 });
const sedam = lat([[7, 15], [7, 15]], undefined, { serije: 2, pon: 15, sek: false });
assert.ok(sedam.kg === 7.5 && sedam.serija.every((x) => x.pon >= 12), JSON.stringify(sedam));
assert.ok(lat([[7.5, 25], [7.5, 23]], [0, 0]).kg === 10);
for (const [ime, c, poc] of [['Triceps na sajli', { serije: 2, pon: 10, do: 15, sek: false }, 20], ['Biceps pregib', otkaz, 20]]) assert.ok(pr({}, { ime, cilj: c, pocetna: poc }).pon >= c.pon, ime);
// zgib: računa se i telo; kad je 3×6 prelako, predlaže teg oko pojasa
const zg = pr(dnevnik('Zgib', ['2026-12-14', [[0, 12], [0, 10], [0, 9]], { cilj: { serije: 3, pon: 6 }, rez: [1, 0, 0] }]), { ime: 'Zgib', cilj: { serije: 3, pon: 6 }, pocetna: 0 });
assert.ok(zg.kg > 0 && zg.kg % 2.5 === 0, `${zg.kg}`);
// sklek nema teg: samo ponavljanja
assert.strictEqual(pr(dnevnik('Sklekovi', ['2026-12-14', [[0, 25], [0, 20], [0, 18]], { rez: [0, 0, 0] }]), { ime: 'Sklekovi', pocetna: 0 }).kg, 0);
// nova vežba kreće od snage na srodnoj: ko je jak na kosom, dobija više i na ravnom
const jak = dnevnik('Kosi benč', ['2026-12-14', [[80, 8], [80, 8], [80, 7]], { rez: [1, 0, 0] }]);
assert.ok(pr(jak, { ime: 'Ravni benč', pocetna: 55 }).kg > pr({}, { ime: 'Ravni benč', pocetna: 55 }).kg + 10);
// držanje: gleda se vreme
const plank = (sets, osecaj = 'taman') => dnevnik('Plank', ['2026-12-15', sets, { cilj: { serije: 3, pon: 20 }, osecaj }]);
const pl = (sets, serije, o) => TR.predlogVezbe({ ime: 'Plank', cilj: { serije, pon: 60, sek: true }, log: plank(sets, o), datum: '2026-12-22' }).pon;
assert.strictEqual(pl([[0, 60], [0, 60]], 2), 65);
assert.strictEqual(pl([[0, 60]], 2), 60);
assert.strictEqual(pl([[0, 40]], 2), 60);
assert.strictEqual(pl([[0, 60], [0, 60]], 2, 'tesko'), 60);
// lakša nedelja: posle nedelje u kojoj je bar pola od bar 4 vežbe palo, i posle šest punih nedelja; ne dve zaredom
const zz = (osecaj, sets = [[50, 8]]) => ({ ime: 'X', sets, cilj: { serije: 1, pon: 8 }, osecaj });
const losaNedelja = { '2026-12-14': { a: zz('nije'), b: zz('taman') }, '2026-12-16': { c: zz('taman', [[50, 6]]), d: zz('lako') } };
assert.strictEqual(TR.lakaNedelja(losaNedelja, '2026-12-21'), 'umor');
assert.strictEqual(TR.lakaNedelja(losaNedelja, '2026-12-27'), 'umor'); // nedelja je ista od ponedeljka do nedelje
assert.strictEqual(TR.lakaNedelja(losaNedelja, '2026-12-20'), null);
assert.strictEqual(TR.lakaNedelja({ ...losaNedelja, '2026-12-16': { c: zz('taman', [[50, 6]]) } }, '2026-12-21'), null); // 3 upisa su premalo
const punih = (n, x = {}) => Object.fromEntries(Array.from({ length: n * 2 }, (_, i) => [L.pomeri('2026-11-09', Math.floor(i / 2) * 7 + (i % 2) * 2), { a: { ...zz('taman'), ...x } }]));
assert.strictEqual(TR.lakaNedelja(punih(6), '2026-12-21'), 'plan');
assert.strictEqual(TR.lakaNedelja(punih(5), '2026-12-14'), null);
assert.strictEqual(TR.lakaNedelja({ ...punih(6), '2026-12-16': { a: { ...zz('taman'), laka: true } } }, '2026-12-21'), null);
const lp = pr({ ...punih(6), ...dnevnik('Kosi benč', ['2026-12-15', [[60, 8], [60, 8], [60, 8]], { rez: [2, 1, 1] }]), '2026-12-17': { a: zz('taman') } });
assert.ok(lp.laka === 'plan' && lp.kg < 60 && lp.serije === 2, JSON.stringify([lp.laka, lp.kg, lp.serije]));
assert.strictEqual(TR.palo({ sets: [[22, 12], [22, 7]], cilj: otkaz, osecaj: 'taman' }), false);
assert.strictEqual(TR.palo({ sets: [[22, 7], [22, 5]], cilj: otkaz, osecaj: 'taman' }), true);
// zastoj: tri nedelje bez rasta → jedna serija više
const stoji = pr(dnevnik('Kosi benč', ...['2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14'].map((d) => [d, [[60, 8], [60, 8], [60, 7]], { rez: [1, 0, 0] }])));
assert.ok(stoji.stoji && stoji.serije === 4);
// promena tega usred ekrana menja i cilj ponavljanja: teže = manje
const uz = { ime: 'Kosi benč', cilj, log: uradio, datum: '2026-12-21', telo: 78, pocetna: 50 };
assert.ok(TR.ponZaTeg(uz, 40) > TR.ponZaTeg(uz, 50) && TR.ponZaTeg(uz, 50) > TR.ponZaTeg(uz, 60));
// 40 izmišljenih vežbača: posle šest treninga serija do otkaza završi u rasponu, šta god bila njihova prava snaga
{
  let seme = 3; const sl = () => { seme = (seme * 1664525 + 1013904223) >>> 0; return seme / 2 ** 32; };
  let van = 0;
  for (let i = 0; i < 40; i++) {
    const e = TR.snagaOd(20, 10) * (0.7 + 1.3 * sl()); let lg = {};
    for (let w = 0; w < 6; w++) {
      const d = L.pomeri('2026-01-05', w * 7); let F = 0; const sad = [];
      for (let j = 0; j < 2; j++) { const q = TR.predlogVezbe({ ime: 'Kosi potisak bučicama', cilj: otkaz, log: lg, datum: d, telo: 78, pocetna: 20, sad }); const moze = Math.max(1, Math.floor(TR.ponZa(q.kg, e * (1 - F)))); sad.push([q.kg, moze, 0]); F = TR.umori(F, 0, 90); }
      lg = { ...lg, [d]: { a: { ime: 'Kosi potisak bučicama', sets: sad.map((x) => x.slice(0, 2)), cilj: otkaz, osecaj: 'taman', rez: [0, 0] } } };
      if (w === 5 && (sad[0][1] < 7 || sad[0][1] > 14)) van++;
    }
  }
  assert.ok(van <= 2, `van raspona: ${van} od 40`);
}
console.log('Trener OK');
