'use strict';
// Pokretanje: node test.js
const assert = require('node:assert');
const L = require('./logika.js');

// skripta u index.html mora da se prevede (greška u sintaksi gasi celu aplikaciju, a ostali testovi je ne vide)
const skripte = [...require('node:fs').readFileSync('./index.html', 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, kod]) => new (require('node:vm').Script)(kod));

// podloga iz zaglavlja strane (pre prvog crtanja) je ista koju posle računa terenZa; bez stanja ostaje početna
for (let n = 0; n < 6; n++) {
  const turniri = Array.from({ length: n + 2 }, (_, i) => ({ teren: 'trava', ti: 100, pro: 90, datum: '2026-12-12', pobeda: i < n }));
  const dataset = {};
  skripte[0].runInNewContext({ document: { documentElement: { dataset } }, localStorage: { getItem: () => (n < 5 ? JSON.stringify({ ...L.novoStanje('2026-12-12'), notes: [{ id: 'a', text: '"pobeda":true', date: '2026-12-12' }], turniri }) : null) } });
  assert.strictEqual(dataset.teren, n < 5 ? L.terenZa(turniri) : undefined);
}

for (const f of ['./test-ishrana.js', './test-sah.js', './test-vidzet.js', './test-zamka-san.js', './test-bosovi.js', './test-barkod.js']) if (require('node:fs').existsSync(f)) require(f);

// datumi: prelaz meseca i godine
assert.strictEqual(L.pomeri('2026-12-31', 1), '2027-01-01');
assert.strictEqual(L.pomeri('2026-03-01', -1), '2026-02-28');
assert.strictEqual(L.danUNedelji('2026-12-12'), 5); // subota

// obrisana stavka ostaje u istoriji, nestaje od dana brisanja
const s = [{ id: 'a', text: 'x', from: '2026-12-10', to: '2026-12-12' }];
assert.strictEqual(L.vidljive(s, '2026-12-09').length, 0);
assert.strictEqual(L.vidljive(s, '2026-12-11').length, 1);
assert.strictEqual(L.vidljive(s, '2026-12-12').length, 0);
assert.strictEqual(L.vidljive(s, '2026-12-12', { a: 'x' }).length, 1);

// XP i nivoi
const st = L.novoStanje('2026-12-12');
st.done['2026-12-12'] = { h0: 'a', h1: 'b' };
st.wins.push({ id: 'w', text: 'w', date: '2026-12-12' });
assert.strictEqual(L.ukupnoXp(st), 45);
st.done['2026-12-11'] = { h0: 'a' }; // pre početka: ostaje u istoriji, ne donosi XP
assert.strictEqual(L.ukupnoXp(st), 45);
delete st.done['2026-12-11'];
assert.strictEqual(L.nivoZa(59).i, 0);
assert.strictEqual(L.nivoZa(60).i, 1);
assert.strictEqual(L.nivoZa(999999).sledeci, null);

// vreme: najviše 24 h ukupno, nikad ispod nule
assert.strictEqual(L.dodajMinute({ san: 1430 }, 'ucenje', 60).ucenje, 10);
assert.strictEqual(L.dodajMinute({ san: 10 }, 'san', -60).san, 0);
assert.strictEqual(L.trajanje(135), '2 h 15 min');

// provera kopije
assert.ok(L.ispravnoStanje(st));
assert.ok(L.ispravnoStanje(JSON.parse(JSON.stringify(st))));
// rekordi: ispravni prolaze, pokvareni ne (inače bi se aplikacija pokrenula prazna ili pala)
assert.ok(L.ispravnoStanje({ ...st, rekordi: [{ id: 'r-ab12', ime: 'Kosi benč', kg: 100, pon: 5 }, { id: 'r-cd34', ime: 'Zgib', kg: 0, pon: 42, sada: { kg: 0, pon: 12, datum: '2026-12-16' } }] }));
for (const r of [{ id: 'x', ime: 'A', kg: 1, pon: 1 }, { id: 'r-a', ime: '', kg: 1, pon: 1 }, { id: 'r-a', ime: 'A', kg: -1, pon: 1 }, { id: 'r-a', ime: 'A', kg: 1, pon: 0 }, { id: 'r-a', ime: 'A', kg: 1, pon: 1, sada: { kg: 1, pon: 1, datum: 'juče' } }]) {
  assert.ok(!L.ispravnoStanje({ ...st, rekordi: [r] }), JSON.stringify(r));
}
for (const lose of [null, [], {}, { ...st, v: 2 }, { ...st, habits: [{}] }, { ...st, time: { d: { san: '8' } } }]) {
  assert.ok(!L.ispravnoStanje(lose), JSON.stringify(lose));
}

// plan: tri faze se smenjuju same
const PLAN = require('./plan.js');
const p = L.planStavke(PLAN, '2026-12-12', 'x'); // učitan u subotu
assert.strictEqual(p.planOd, '2026-12-14');
assert.strictEqual(new Set(p.stavke.map((v) => v.id)).size, p.stavke.length);
const naDan = (k) => L.vidljive(p.stavke.filter((v) => v.day === L.danUNedelji(k)), k).map((v) => v.text);
assert.deepStrictEqual(naDan('2026-12-14'), PLAN[0].dani[0]);
assert.deepStrictEqual(naDan('2026-12-28'), PLAN[1].dani[0]);
assert.deepStrictEqual(naDan('2027-01-11'), PLAN[2].dani[0]);
assert.deepStrictEqual(naDan('2026-12-16'), []); // sreda je odmor
assert.deepStrictEqual(naDan('2026-12-17'), []); // četvrtak je odmor
assert.deepStrictEqual(naDan('2026-12-19'), PLAN[0].dani[5]); // subota
assert.strictEqual(L.fazaZa(PLAN, p.planOd, '2026-12-27'), PLAN[0]);
assert.strictEqual(L.fazaZa(PLAN, p.planOd, '2026-12-28'), PLAN[1]);
assert.strictEqual(L.fazaZa(PLAN, p.planOd, '2027-03-01'), PLAN[2]);
assert.ok(L.ispravnoStanje({ ...st, planOd: p.planOd, training: p.stavke }));
// listovi su izbačeni: nema ih u planu, a već učitani nestaju od danas (istorija ostaje), svoje vežbe se ne diraju
for (const f of PLAN) for (const dan of Object.values(f.dani)) assert.ok(!dan.some((t) => /^Listovi/.test(t)));
const stari = [
  { id: 'plan-x-0-1-3', text: 'Listovi 3×15', day: 1, from: '2026-12-14', to: '2026-12-28' },
  { id: 'plan-x-1-1-3', text: 'Listovi 4×12', day: 1, from: '2026-12-28' },
  { id: 'plan-x-0-1-0', text: 'Čučanj 3×8 (50–60 kg)', day: 1, from: '2026-12-14' },
  { id: 'moj1', text: 'Listovi na stepeniku', day: 1, from: '2026-12-14' },
];
const bez = L.bezListova(stari, '2026-12-15');
assert.deepStrictEqual(bez.map((t) => t.to), ['2026-12-15', '2026-12-15', undefined, undefined]);
assert.deepStrictEqual(L.vidljive(bez, '2026-12-22').map((t) => t.id), ['plan-x-0-1-0', 'moj1']);
assert.strictEqual(L.vidljive(bez, '2026-12-15', { 'plan-x-0-1-3': 'x' }).length, 3); // urađeno danas ostaje vidljivo
assert.deepStrictEqual(L.bezListova(bez, '2026-12-20'), bez); // ponovno pokretanje ništa ne menja

// nova verzija plana ulazi u već učitan plan: od `od` samo nove vežbe, faze poravnate sa planOd, istorija i svoje vežbe ostaju
const ucitan = [...L.planStavke([{ ime: 's', dana: 14, dani: { 1: ['Čučanj 3×8', 'Plank 3×20 s'] } }, { ime: 's2', dani: { 1: ['Čučanj 4×6'] } }], '2026-12-14', 'star').stavke,
  { id: 'moj2', text: 'Sklekovi kod kuće', day: 0, from: '2026-12-14' }];
const zamenjen = L.zameniPlan(ucitan, PLAN, '2026-12-14', '2026-12-16', 'nov');
const vidiSe = (k) => L.vidljive(zamenjen.filter((v) => v.day === L.danUNedelji(k)), k).map((v) => v.text);
assert.deepStrictEqual(vidiSe('2026-12-15'), ['Čučanj 3×8', 'Plank 3×20 s']); // današnji (urađen) trening ostaje
assert.deepStrictEqual(vidiSe('2026-12-22'), PLAN[0].dani[1]);
assert.deepStrictEqual(vidiSe('2026-12-28').sort(), [...PLAN[1].dani[0], 'Sklekovi kod kuće'].sort()); // svoja vežba ostaje
assert.deepStrictEqual(vidiSe('2026-12-29'), PLAN[1].dani[1]); // druga faza počinje kao i pre, 14 dana od planOd
assert.ok(!zamenjen.some((v) => v.id.startsWith('plan-star') && v.from >= '2026-12-16' && (!v.to || v.from < v.to))); // stara faza 2 se ne pojavljuje
assert.ok(zamenjen.filter((v) => v.id.startsWith('plan-nov')).every((v) => v.from >= '2026-12-16'));
assert.ok(L.ispravnoStanje({ ...st, planOd: '2026-12-14', planV: 2, training: zamenjen }));
assert.ok(!L.ispravnoStanje({ ...st, planV: '2' }));

// vežbe: svaka iz plana ima uputstvo i svaka zamena postoji
const V = require('./vezbe.js');
for (const f of PLAN) for (const dan of Object.values(f.dani)) for (const t of dan) if (t !== 'Stigao sam u teretanu') assert.ok(V.nadjiVezbu(t), t);
for (const [ime, [, , zamene]] of Object.entries(V.VEZBE)) for (const z of zamene) assert.ok(V.VEZBE[z], `${ime} -> ${z}`);
assert.strictEqual(V.nadjiVezbu('Zgib sa tegom 5×5 (+15–30 kg)'), 'Zgib sa tegom');
assert.strictEqual(V.nadjiVezbu('Zgib 3×8, bez tega'), 'Zgib');
assert.strictEqual(V.saZamenom('Kosi benč 3×8 (50–55 kg)', 'Kosi potisak bučicama'), 'Kosi potisak bučicama 3×8');
assert.strictEqual(V.saZamenom('Bočni plank 2×15 s po strani', 'Plank'), 'Plank 2×15 s');
assert.strictEqual(V.saZamenom('Nožni pregib 2×10–15 do otkaza', 'Nožni pregib sedeći'), 'Nožni pregib sedeći 2×10–15 do otkaza'); // raspon i otkaz ostaju
const lat = { id: 'a', text: 'Lat mašina 3×10' };
assert.strictEqual(V.tekstVezbe(lat, 'd'), lat.text);
assert.strictEqual(V.tekstVezbe(lat, 'd', {}, { 'Lat mašina': 'Zgib' }), 'Zgib 3×10');
assert.strictEqual(V.tekstVezbe(lat, 'd', { d: { a: 'Lat mašina' } }, { 'Lat mašina': 'Zgib' }), lat.text);

// kilaže: predlog sledećeg puta
const N = require('./napredak.js');
assert.deepStrictEqual(N.mera('Kosi benč 3×8 (50–55 kg)'), { serije: 3, pon: 8, sek: false });
assert.strictEqual(N.mera('Plank 3×20 s').sek, true);
assert.strictEqual(N.mera('Dead bug 2×8 po strani').sek, false);
assert.strictEqual(N.mera('Zagrevanje 8 min + 2 lake serije'), null);
assert.strictEqual(N.bezKg('Kosi benč 3×8 (50–55 kg)'), 'Kosi benč 3×8');
assert.strictEqual(N.pocetnaKg('Kosi benč', 'Kosi benč 4×6 (65–75 kg)'), 65);
assert.strictEqual(N.pocetnaKg('Lat mašina', 'Lat mašina 3×10'), 45);
for (const ime of Object.keys(V.VEZBE)) if (ime !== 'Zagrevanje') assert.ok(ime in N.POCETNE, ime);
const cilj = { serije: 3, pon: 8, sek: false };
const bio = (sets, osecaj = 'taman') => ({ datum: '2026-12-14', sets, cilj, osecaj });
const kg = (prosli, c = cilj, d = '2026-12-21') => N.predlog(prosli, c, 'Kosi benč', 50, d).kg;
const puno = [[50, 8], [50, 8], [50, 8]];
assert.strictEqual(kg(undefined), 50);
assert.strictEqual(kg(bio(puno)), 52.5);
assert.strictEqual(kg(bio(puno, 'lako')), 55);
assert.strictEqual(kg(bio(puno, 'tesko')), 50);
assert.strictEqual(kg(bio(puno, 'bol')), 40);
assert.strictEqual(kg(bio([[50, 8], [50, 7], [50, 6]])), 50);
assert.strictEqual(kg(bio([[50, 8], [50, 6], [50, 4]])), 47.5);
assert.strictEqual(kg(bio([[50, 8], [50, 8]])), 50); // falila jedna serija
assert.strictEqual(kg(bio(puno), { serije: 4, pon: 6 }), 52.5);
assert.strictEqual(kg(bio(puno), cilj, '2027-02-01'), 45);
assert.strictEqual(N.predlog(bio([[0, 8], [0, 8], [0, 8]]), cilj, 'Zgib', 0, '2026-12-21').pon, 9);
// mnogo ponavljanja preko cilja i teža poslednja serija (pravi upis od 15.12.): kreće od najteže, veći skok
const pregib = { serije: 2, pon: 12, sek: false };
const pregibBio = { datum: '2026-12-15', sets: [[40, 15], [40, 15], [45, 15]], cilj: pregib, osecaj: 'lako' };
assert.strictEqual(N.predlog(pregibBio, { ...pregib, serije: 3 }, 'Nožni pregib sedeći', 30, '2026-12-22').kg, 50);
assert.strictEqual(N.predlog({ ...pregibBio, osecaj: 'taman' }, pregib, 'Nožni pregib sedeći', 30, '2026-12-22').kg, 47.5);
assert.strictEqual(kg(bio([[50, 12], [50, 12], [50, 12]])), 55); // 4 ponavljanja preko cilja, najviše +3 koraka
// držanje: gleda se vreme; serija manje od cilja znači isto vreme u svim serijama
const plank = { datum: '2026-12-15', sets: [[0, 60], [0, 60]], cilj: { serije: 3, pon: 20 }, osecaj: 'taman' };
assert.strictEqual(N.predlog(plank, { serije: 2, pon: 60, sek: true }, 'Plank', 0, '2026-12-22').pon, 65);
assert.strictEqual(N.predlog(plank, { serije: 3, pon: 20, sek: true }, 'Plank', 0, '2026-12-22').pon, 60);
assert.strictEqual(N.predlog({ ...plank, sets: [[0, 60]] }, { serije: 2, pon: 60, sek: true }, 'Plank', 0, '2026-12-22').pon, 60);
// jedna teža serija: sledeći put sve serije na njoj, ne korak preko nje
assert.strictEqual(kg(bio([[50, 8], [50, 8], [55, 8]])), 55);
assert.strictEqual(kg(bio([[50, 8], [50, 8], [55, 8]], 'lako')), 57.5);
// zastoj: dva puta zaredom nije prošlo na istoj kilaži → 10% lakše; posle uspeha nema spusta
const pao = bio([[50, 8], [50, 7], [50, 6]]);
assert.strictEqual(N.predlog(pao, cilj, 'Kosi benč', 50, '2026-12-21', { pretprosli: { ...pao, datum: '2026-12-07' } }).kg, 45);
assert.strictEqual(N.predlog(pao, cilj, 'Kosi benč', 50, '2026-12-21', { pretprosli: { ...bio(puno), datum: '2026-12-07' } }).kg, 50);
// mali teg: prvo ponavljanja (7×12 → 7×14), pa teži teg kad je 3 preko cilja
const bocno = { serije: 3, pon: 12, sek: false };
const latBio = (sets, osecaj = 'taman') => ({ datum: '2026-12-14', sets, cilj: bocno, osecaj });
assert.deepStrictEqual(N.predlog(latBio([[7, 12], [7, 12], [7, 12]]), bocno, 'Lateralno podizanje', 6, '2026-12-21').pon, 14);
assert.strictEqual(N.predlog(latBio([[7, 12], [7, 12], [7, 12]]), bocno, 'Lateralno podizanje', 6, '2026-12-21').kg, 7);
assert.strictEqual(N.predlog(latBio([[7, 15], [7, 15], [7, 15]]), bocno, 'Lateralno podizanje', 6, '2026-12-21').kg, 8);
assert.strictEqual(N.predlog(latBio([[7, 12], [7, 12], [7, 12]], 'lako'), bocno, 'Lateralno podizanje', 6, '2026-12-21').kg, 8);
// lakša nedelja: prethodne kalendarske nedelje bar pola od bar 4 upisa loše → 10% lakše
const z = (osecaj, sets = [[50, 8]]) => ({ ime: 'X', sets, cilj: { serije: 1, pon: 8 }, osecaj });
const losaNedelja = { '2026-12-14': { a: z('nije'), b: z('taman') }, '2026-12-16': { c: z('taman', [[50, 6]]), d: z('lako') } };
assert.strictEqual(N.lakaNedelja(losaNedelja, '2026-12-21'), true);
assert.strictEqual(N.lakaNedelja(losaNedelja, '2026-12-27'), true); // nedelja je ista od ponedeljka do nedelje
assert.strictEqual(N.lakaNedelja(losaNedelja, '2026-12-20'), false); // upisi iz iste nedelje se ne računaju
assert.strictEqual(N.lakaNedelja(losaNedelja, '2026-12-28'), false);
assert.strictEqual(N.lakaNedelja({ ...losaNedelja, '2026-12-16': { c: z('taman', [[50, 6]]) } }, '2026-12-21'), false); // 3 upisa su premalo
assert.strictEqual(N.lakaNedelja({ ...losaNedelja, '2026-12-14': { a: z('taman'), b: z('taman') } }, '2026-12-21'), false); // 1 od 4
assert.strictEqual(N.predlog(bio(puno), cilj, 'Kosi benč', 50, '2026-12-21', { laka: true }).kg, 45);
assert.strictEqual(N.predlog({ ...bio(puno), datum: '2026-12-21' }, cilj, 'Kosi benč', 50, '2026-12-26', { laka: true }).kg, 50); // drugi put iste nedelje: ne spušta opet
assert.strictEqual(N.predlog(bio([[0, 10]]), { serije: 1, pon: 10 }, 'Zgib', 0, '2026-12-21', { laka: true }).pon, 8);
// „jedva“ (tesko) nije promašaj: uspeo je, samo na granici; „nisam uspeo“ jeste i kad su ponavljanja tu
assert.strictEqual(N.lakaNedelja({ ...losaNedelja, '2026-12-14': { a: z('tesko'), b: z('taman') } }, '2026-12-21'), false);
assert.strictEqual(kg(bio(puno, 'nije')), 50);
assert.strictEqual(N.predlog(bio(puno, 'tesko'), cilj, 'Kosi benč', 50, '2026-12-21').razlog.includes('jedva'), true);
// raspon do otkaza (2×8–12): teg gore tek kad prva serija stigne do 12, a druga bar do 8
assert.deepStrictEqual(N.mera('Kosi potisak bučicama 2×8–12 do otkaza'), { serije: 2, pon: 8, do: 12, sek: false });
assert.deepStrictEqual(N.mera('Kosi benč 4×5 (55–60 kg)'), { serije: 4, pon: 5, sek: false }); // raspon kilaže nije raspon ponavljanja
const otkaz = { serije: 2, pon: 8, do: 12, sek: false };
const ob = (sets) => ({ datum: '2026-12-14', sets, cilj: otkaz, osecaj: 'taman' });
const pk = (sets) => N.predlog(ob(sets), otkaz, 'Kosi potisak bučicama', 20, '2026-12-21');
assert.deepStrictEqual([pk([[22, 12], [22, 9]]).kg, pk([[22, 12], [22, 9]]).pon], [24, 8]); // gore, pa opet od 8
assert.deepStrictEqual([pk([[22, 10], [22, 8]]).kg, pk([[22, 10], [22, 8]]).pon], [22, 11]); // isti teg, ponavljanje više
assert.deepStrictEqual([pk([[22, 12], [22, 7]]).kg, pk([[22, 12], [22, 7]]).pon], [22, 12]); // druga ispod donjeg broja
assert.strictEqual(pk([[22, 15], [22, 10]]).kg, 26); // daleko preko gornjeg: dva koraka
assert.strictEqual(pk([[22, 5], [22, 4]]).kg, 20); // preteško za raspon
assert.strictEqual(N.predlog({ ...ob([[22, 12], [22, 9]]), osecaj: 'nije' }, otkaz, 'Kosi potisak bučicama', 20, '2026-12-21').kg, 22); // „Nisam uspeo“: ne naviše
// pravi upis od 15.12. (40, 40, 45 × 15, lako) u rasponu 10–15: teže od 45, nikad lakše od urađenog
const pregib2 = { serije: 2, pon: 10, do: 15, sek: false };
assert.strictEqual(N.predlog(pregibBio, pregib2, 'Nožni pregib sedeći', 30, '2026-12-22').kg, 47.5);
assert.strictEqual(pk([[24, 12], [22, 12]]).kg, 26); // teža prva serija do vrha: kreće od 24
assert.strictEqual(N.predlog({ ...ob([[0, 15]]), cilj: { serije: 2, pon: 10, do: 15 } }, { serije: 2, pon: 10, do: 15, sek: false }, 'Podizanje kolena u visu', 0, '2026-12-21').razlog.includes('mali teg'), true);
// stari upis bez raspona (lateralno 7×15 kad je cilj bio 3×12) prelazi u raspon bez skoka
const lat2 = { serije: 2, pon: 12, do: 20, sek: false };
assert.deepStrictEqual(N.predlog(latBio([[7, 15], [7, 15]]), lat2, 'Lateralno podizanje', 6, '2026-12-21').kg, 7);
assert.deepStrictEqual(N.predlog(latBio([[7, 15], [7, 15]]), lat2, 'Lateralno podizanje', 6, '2026-12-21').pon, 16);
// upis do otkaza gde je druga serija ispod donjeg broja nije promašaj za lakšu nedelju, a kad ni prva ne stigne jeste
assert.strictEqual(N.palo(ob([[22, 12], [22, 7]])), false);
assert.strictEqual(N.palo(ob([[22, 7], [22, 5]])), true);
// kucanje sa telefona
assert.strictEqual(N.srediTekst('Sklekovi 3x15'), 'Sklekovi 3×15');
assert.strictEqual(N.srediTekst('Pregib 2 x 8-12 do otkaza'), 'Pregib 2×8–12 do otkaza');
assert.strictEqual(N.srediTekst('Plank 3x30s'), 'Plank 3×30 s');
assert.strictEqual(N.srediTekst('Plank 2X45 sek'), 'Plank 2×45 s');
assert.strictEqual(N.srediTekst('Muscle up 3x5 sa trakom'), 'Muscle up 3×5 sa trakom');
assert.strictEqual(N.srediTekst('Sklekovi 3x10 sklekova'), 'Sklekovi 3×10 sklekova');
// rekordi: koliko si blizu i kad ga stižeš
assert.ok(Math.abs(N.jedanPut(100, 5) - 116.667) < 0.01);
assert.strictEqual(N.jedanPut(125, 1), 125);
const benc = (datum, kg, pon) => ({ [datum]: { a: { ime: 'Kosi benč', sets: [[kg - 5, pon], [kg, pon]], cilj, osecaj: 'taman' } } });
const tri = { ...benc('2026-11-30', 50, 5), ...benc('2026-12-07', 55, 5), ...benc('2026-12-14', 60, 5) };
const kr = N.kaRekordu({ ime: 'Kosi benč', kg: 100, pon: 5 }, tri, 75, '2026-12-16');
assert.ok(Math.abs(kr.udeo - 0.6) < 1e-9); // 60×5 od 100×5
assert.deepStrictEqual(kr.set, [60, 5]);
// +5 kg nedeljno je 0,833 procene dnevno; do 116,67 fali 46,67 → 56 dana
assert.strictEqual(kr.dana, 56);
assert.strictEqual(kr.datum, '2027-02-10');
assert.strictEqual(N.kaRekordu({ ime: 'Kosi benč', kg: 100, pon: 5 }, {}, 75, '2026-12-16').udeo, null);
assert.strictEqual(N.kaRekordu({ ime: 'Kosi benč', kg: 100, pon: 5 }, benc('2026-12-14', 60, 5), 75, '2026-12-16').dana, undefined); // jedna tačka: bez procene
assert.strictEqual(N.kaRekordu({ ime: 'Kosi benč', kg: 100, pon: 5 }, { ...benc('2026-12-01', 60, 5), ...benc('2026-12-14', 55, 5) }, 75, '2026-12-16').stoji, true);
assert.strictEqual(N.kaRekordu({ ime: 'Kosi benč', kg: 50, pon: 5 }, tri, 75, '2026-12-16').oboren, true);
// isti rezultat tri puta (nejednak razmak): tempo stoji, a ne pad zbog nagiba od 1e-32 (nezavisni pregled)
const ravno = (d) => ({ [d]: { a: { ime: 'Biceps pregib', sets: [[20, 10]], cilj, osecaj: 'taman' } } });
assert.strictEqual(N.kaRekordu({ ime: 'Biceps pregib', kg: 30, pon: 10 }, { ...ravno('2026-12-01'), ...ravno('2026-12-09'), ...ravno('2026-12-16') }, 75, '2026-12-16').stoji, true);
// spor, ali stvaran napredak: procena ostaje u granicama i datum je ispravan
const sporo = N.kaRekordu({ ime: 'Kosi benč', kg: 200, pon: 5 }, { ...benc('2026-11-30', 60, 5), '2026-12-14': { a: { ime: 'Kosi benč', sets: [[60, 6]], cilj, osecaj: 'taman' } } }, 75, '2026-12-16');
assert.ok(sporo.dana <= 3650 && /^\d{4}-\d{2}-\d{2}$/.test(sporo.datum));
// ručno upisano „sada“ je tačka kao i trening
const rs = N.kaRekordu({ ime: 'Kosi benč', kg: 100, pon: 5, sada: { kg: 50, pon: 5, datum: '2026-12-01' } }, benc('2026-12-14', 60, 5), 75, '2026-12-16');
assert.ok(rs.dana > 0);
// zgib: bez tega ponavljanja, sa tegom telo + teg
assert.strictEqual(N.kaRekordu({ ime: 'Zgib', kg: 0, pon: 40 }, { '2026-12-14': { a: { ime: 'Zgib', sets: [[0, 12], [0, 7]], cilj, osecaj: 'taman' } } }, 75, '2026-12-16').udeo, 0.3);
const tegom = N.kaRekordu({ ime: 'Zgib sa tegom', kg: 75, pon: 1 }, { '2026-12-14': { a: { ime: 'Zgib sa tegom', sets: [[15, 5]], cilj, osecaj: 'taman' } } }, 75, '2026-12-16');
assert.ok(Math.abs(tegom.udeo - (90 * (1 + 5 / 30)) / 150) < 1e-9);
// serije po mišiću
const razvrstane = N.RADE.flatMap(([, , vezbe]) => vezbe);
for (const ime of Object.keys(V.VEZBE)) if (ime !== 'Zagrevanje') assert.ok(razvrstane.includes(ime), ime); // svaka naša vežba ima mišić
assert.strictEqual(razvrstane.length, new Set(razvrstane).size); // i to u jednom redu
for (const [glavni, pomocni, vezbe] of N.RADE) {
  for (const m of [glavni, ...pomocni]) assert.ok(N.MISICI.includes(m), m);
  assert.ok(!pomocni.includes(glavni) && vezbe.every((ime) => V.VEZBE[ime]), glavni);
}
assert.deepStrictEqual(N.misiciVezbe('Ravni benč'), ['Grudi', 'Triceps', 'Prednje rame']);
assert.deepStrictEqual(N.misiciVezbe('Lateralno podizanje'), ['Bočno rame']);
assert.deepStrictEqual(N.misiciVezbe('Bugarski čučanj'), ['Prednja loža', 'Zadnjica', 'Zadnja loža']); // u open-exercisedb greškom „Chest“
assert.strictEqual(N.misiciVezbe('Hip thrust')[0], 'Zadnjica'); // tamo „Other“
// glavni broji celu seriju, pomoćni pola; vežba bez mišića se ne broji
assert.deepStrictEqual(N.serijePoMisicu([['Kosi benč', 4], ['Zgib', 4], ['Ravni benč', 3], ['Nešto moje', 3]]), { Grudi: 7, Triceps: 3.5, 'Prednje rame': 3.5, Leđa: 4, Biceps: 2 });
// vežba koju je sam ukucao: po poznatom početku imena (bez kvačica i velikih slova), ili po izboru
assert.deepStrictEqual(N.misiciVezbe('kosi benc'), N.misiciVezbe('Kosi benč'));
assert.strictEqual(N.misiciVezbe('Zgib uskim hvatom')[0], 'Leđa');
assert.strictEqual(N.misiciVezbe('Biceps pregib bucicama sedeći')[0], 'Biceps');
assert.strictEqual(N.misiciVezbe('Zgibovi'), undefined); // ne pogađa usred reči
assert.strictEqual(N.misiciVezbe('Muscle up'), undefined);
const svoji = { 'muscle up': ['Leđa', 'Triceps', 'Grudi'], [N.uprosti('Čučanj')]: ['Zadnjica'] };
assert.deepStrictEqual(N.serijePoMisicu([['Muscle up', 3]], svoji), { Leđa: 3, Triceps: 1.5, Grudi: 1.5 });
assert.deepStrictEqual(N.misiciVezbe('muscle UP', svoji), svoji['muscle up']);
assert.deepStrictEqual(N.misiciVezbe('Čučanj', svoji), ['Zadnjica']); // izbor ima prednost
// ceo plan faze 1, sabran ručno
const nedeljaPlana = Object.values(PLAN[0].dani).flat().filter((x) => N.mera(x)).map((x) => [V.nadjiVezbu(x), N.mera(x).serije]);
assert.deepStrictEqual(N.serijePoMisicu(nedeljaPlana), {
  Grudi: 10, Triceps: 12.5, 'Prednje rame': 8, 'Bočno rame': 9.5, 'Zadnje rame': 2, Leđa: 11, Biceps: 11, Podlaktice: 3, 'Prednja loža': 5, Zadnjica: 2.5, 'Zadnja loža': 5.5, 'Donja leđa': 2.5, Stomak: 6,
});
// izabrani mišići prolaze proveru kopije, a neispravni ne
assert.ok(L.ispravnoStanje({ ...st, misici: svoji }));
for (const lose of [[], { x: [] }, { x: 'Grudi' }, { x: [1] }, { x: ['Grudi', 'Grudi'] }, null]) assert.ok(!L.ispravnoStanje({ ...st, misici: lose }), JSON.stringify(lose));
assert.strictEqual(N.predlog({ ...plank, osecaj: 'tesko' }, { serije: 2, pon: 60, sek: true }, 'Plank', 0, '2026-12-22').pon, 60);
assert.strictEqual(N.predlog({ ...plank, sets: [[0, 40]] }, { serije: 2, pon: 60, sek: true }, 'Plank', 0, '2026-12-22').pon, 60);
const log = { '2026-12-14': { a: { ime: 'Zgib', sets: [[0, 8]], cilj, osecaj: 'taman' } } };
assert.strictEqual(N.istorija(log, 'Zgib', '2026-12-21').length, 1);
assert.strictEqual(N.istorija(log, 'Zgib', '2026-12-14').length, 0);
assert.ok(N.jeBolje([50, 9], [50, 8]) && !N.jeBolje([45, 12], [50, 8]));
assert.ok(L.ispravnoStanje({ ...st, log }));
assert.ok(!L.ispravnoStanje({ ...st, log: { d: { a: { ime: 'x', sets: [['<b>', 1]], cilj } } } }));

// meč i turniri
const m0 = L.noviMec('2026-12-12');
assert.deepStrictEqual([m0.ti, m0.pro, m0.zatvoren], [0, 0, '2026-12-11']);
assert.strictEqual(L.poeniSkrola(44), 2);
assert.strictEqual(L.dodajPoene(m0, -5, 3).ti, 0); // nikad ispod nule
assert.strictEqual(L.pobednik({ ti: 99, pro: 20 }), null);
assert.strictEqual(L.pobednik({ ti: 100, pro: 20 }), 'ti');
assert.strictEqual(L.pobednik({ ti: 40, pro: 101 }), 'pro');
assert.strictEqual(L.terenZa([]), 'beton');
assert.strictEqual(L.terenZa([{ pobeda: true }, { pobeda: false }]), 'trava');
assert.strictEqual(L.terenZa([1, 2, 3, 4].map(() => ({ pobeda: true }))), 'beton');
assert.deepStrictEqual(L.kaznaDana({ stavki: 5, stavkiUradjeno: 2, trening: 8, treningUradjeno: 0 }), { ti: 0, pro: 16 });
assert.deepStrictEqual(L.kaznaDana({ stavki: 3, stavkiUradjeno: 0, trening: 0, treningUradjeno: 0 }), { ti: -10, pro: 6 });
assert.deepStrictEqual(L.kaznaDana({ stavki: 3, stavkiUradjeno: 3, trening: 8, treningUradjeno: 8 }), { ti: 0, pro: 0 });
assert.deepStrictEqual(L.kaznaDana({ stavki: 0, stavkiUradjeno: 0, trening: 0, treningUradjeno: 0 }), { ti: 0, pro: 0 }); // nema šta da se štiklira
assert.deepStrictEqual(L.daniZaZatvaranje('2026-12-11', '2026-12-12', '2026-12-12'), []);
assert.deepStrictEqual(L.daniZaZatvaranje('2026-12-11', '2026-12-12', '2026-12-14'), ['2026-12-12', '2026-12-13']);
assert.strictEqual(L.daniZaZatvaranje('2026-11-01', '2026-11-01', '2026-12-12').length, 7);
assert.ok(L.ispravnoStanje({ ...st, mec: m0, turniri: [{ teren: 'beton', ti: 100, pro: 40, datum: '2026-12-10', pobeda: true }], kazne: { '2026-12-11': { ti: -10, pro: 6 } } }));
assert.ok(!L.ispravnoStanje({ ...st, mec: { ti: 'x', pro: 0, od: '2026-12-12', zatvoren: '2026-12-11' } }));
assert.ok(L.ispravnoStanje({ ...st, mec: { ...m0, baza: { ti: 2, pro: 0 } } }));
assert.ok(!L.ispravnoStanje({ ...st, mec: { ...m0, baza: { ti: '<b>', pro: 0 } } }));
assert.ok(!L.ispravnoStanje({ ...st, turniri: [{ teren: '<img>' }] }));
assert.ok(!L.ispravnoStanje({ ...st, turniri: [{ teren: 'beton', ti: '<img>', pro: 0, datum: '2026-12-10', pobeda: true }] }));

// nov početak: meč na nulu od tog dana, stari turniri i XP ne važe, istorija ostaje
const pre = { ...st, mec: { ...m0, ti: 40, pro: 12 }, kazne: { '2026-12-12': { ti: 0, pro: 2 } }, turniri: [{ teren: 'beton', ti: 100, pro: 3, datum: '2026-12-13', pobeda: true }] };
const posle = L.kreniOd(pre, '2026-12-14');
assert.deepStrictEqual([posle.mec.ti, posle.mec.pro, posle.mec.od, posle.mec.zatvoren], [0, 0, '2026-12-14', '2026-12-13']);
assert.deepStrictEqual([posle.turniri.length, Object.keys(posle.kazne).length], [0, 0]);
assert.strictEqual(L.ukupnoXp(posle), 0);
assert.strictEqual(posle.done, pre.done); // kvačice ostaju
assert.ok(L.ispravnoStanje(posle));
assert.ok(!L.ispravnoStanje({ ...st, pocetak: '<b>' }));

// svoje aktivnosti: sledeća slobodna boja, najviše dve, uvezena kopija ne sme da ubaci HTML
const a1 = L.novaAktivnost([], 'Gitara', 'a-1');
const a2 = L.novaAktivnost([a1], 'Šah', 'a-2');
assert.deepStrictEqual([a1.boja, a2.boja], L.DODATNE_BOJE);
assert.strictEqual(L.novaAktivnost([a1, a2], 'Treća', 'a-3'), null);
assert.strictEqual(L.novaAktivnost([a2], 'Nova', 'a-4').boja, a1.boja); // boja obrisane se ponovo koristi
assert.ok(L.ispravnoStanje({ ...st, aktivnosti: [a1, a2] }));
assert.ok(!L.ispravnoStanje({ ...st, aktivnosti: [{ ...a1, id: 'a-1" onclick="x' }] }));
assert.ok(!L.ispravnoStanje({ ...st, aktivnosti: [{ ...a1, boja: 'red;background:url(x)' }] }));
assert.ok(!L.ispravnoStanje({ ...st, aktivnosti: [a1, a2, { ...a1, id: 'a-3' }] }));

// rupe u pravilima: uspesi do 3 dnevno (poeni i XP)
const cetiri = [1, 2, 3, 4].map((i) => ({ id: `u${i}`, text: 'x', date: '2026-12-14' }));
assert.strictEqual(L.poeniUspeha(cetiri, '2026-12-14'), 9);
assert.strictEqual(L.ukupnoXp({ ...L.novoStanje('2026-12-14'), wins: cetiri }), 75);

// neupisan skrol: 4 poena Starom ja, ali samo od dana kad pravilo važi; 0 min je upisano
const novo = L.novoStanje('2026-12-14');
assert.strictEqual(novo.skrolOd, '2026-12-14');
assert.strictEqual(L.skrolFali(novo, '2026-12-14'), true);
assert.strictEqual(L.skrolFali({ ...novo, time: { '2026-12-14': { skrol: 0 } } }, '2026-12-14'), false);
assert.strictEqual(L.skrolFali(novo, '2026-12-13'), false);
assert.deepStrictEqual(L.kaznaZaDan({ ...novo, habits: [] }, '2026-12-14'), { ti: 0, pro: 4 });
assert.deepStrictEqual(L.kaznaZaDan({ ...novo, habits: [], tajmaut: ['2026-12-14'] }, '2026-12-14'), { ti: 0, pro: 0 });
assert.deepStrictEqual(L.kaznaZaDan({ ...novo, skrolOd: undefined }, '2026-12-14'), { ti: -10, pro: 6 }); // tri navike, bez skrola

// san od 7 h nosi 2; tajm-aut gasi poene Starog ja za skrol, ali ne tvoje
assert.deepStrictEqual(L.poeniVremena({ san: 420, skrol: 45 }), { ti: 2, pro: 3 });
assert.deepStrictEqual(L.poeniVremena({ san: 419, skrol: 45 }, true), { ti: 0, pro: 0 });
assert.deepStrictEqual(L.poeniVremena(undefined), { ti: 0, pro: 0 });
assert.deepStrictEqual(L.poeniZaDan({ ...novo, done: { '2026-12-14': { h0: 'a' } }, time: { '2026-12-14': { san: 480 } }, wins: cetiri }, '2026-12-14'), { ti: 12, pro: 0 });
// tajm-aut na više dana: kraj niza, i posle prekida se ne nastavlja
const bolest = { tajmaut: ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-05'] };
assert.strictEqual(L.tajmautDo(bolest, '2026-12-31'), '2027-01-02');
assert.strictEqual(L.tajmautDo(bolest, '2027-01-05'), '2027-01-05');
// merenje za vikend, samo ako ove nedelje još nije upisano
assert.strictEqual(L.trebaMerenje({}, '2026-12-18'), false); // petak
assert.strictEqual(L.trebaMerenje(undefined, '2026-12-19'), true); // subota
assert.strictEqual(L.trebaMerenje({ '2026-12-13': 75 }, '2026-12-20'), true); // prošla nedelja se ne računa
assert.strictEqual(L.trebaMerenje({ '2026-12-14': 75 }, '2026-12-20'), false);

// izveštaj nedelje: samo od početka i najdalje do danas, sa kaznama za završene dane
const ned = {
  ...L.novoStanje('2026-12-15'), habits: [],
  time: { '2026-12-15': { san: 480, skrol: 30 }, '2026-12-16': { san: 360 } },
  done: { '2026-12-15': { a: 'x' } },
  wins: [{ id: 'w', text: 'w', date: '2026-12-16' }],
  tezina: { '2026-12-15': 75.4 },
};
const iz = L.statistikaNedelje(ned, '2026-12-14', '2026-12-16');
assert.deepStrictEqual([iz.dana, iz.ti, iz.pro, iz.kvacice, iz.san, iz.skrol, iz.skrolDana, iz.uspesi, iz.tezina], [2, 6, 2, 1, 420, 30, 1, 1, 75.4]);
assert.strictEqual(L.statistikaNedelje(ned, '2026-12-07', '2026-12-16'), null); // pre početka nema ničega
// trening: planiran i odrađen dan se broji, danas se ne broji dok nije odrađen
const sa = { ...ned, training: [{ id: 't', text: 'Zgib 3×8', day: 1, from: '2026-12-15' }, { id: 'u', text: 'Čučanj 3×8', day: 2, from: '2026-12-15' }] };
assert.deepStrictEqual((({ trening, treningPlan }) => [trening, treningPlan])(L.statistikaNedelje(sa, '2026-12-14', '2026-12-16')), [0, 1]);
assert.deepStrictEqual((({ trening, treningPlan }) => [trening, treningPlan])(L.statistikaNedelje({ ...sa, done: { '2026-12-16': { u: 'x' } } }, '2026-12-14', '2026-12-16')), [1, 2]);

// nova polja prolaze proveru kopije (inače bi aplikacija pri sledećem otvaranju krenula prazna)
assert.ok(L.ispravnoStanje({ ...novo, tajmaut: ['2026-12-14'], tezina: { '2026-12-14': 75 }, izvestaj: '2026-12-14' }));
assert.ok(L.ispravnoStanje({ ...st, skrolOd: undefined })); // podaci od pre nove verzije
for (const lose of [{ tajmaut: ['<b>'] }, { tajmaut: {} }, { tezina: { x: 75 } }, { tezina: { '2026-12-14': '<img>' } }, { skrolOd: 5 }, { izvestaj: 'x' }]) {
  assert.ok(!L.ispravnoStanje({ ...novo, ...lose }), JSON.stringify(lose));
}
assert.ok(L.STARI_JA.length > 4);

// mini tenis: brojanje poena
const T = require('./tenis.js');
const r = (a, b) => { const x = T.rezultatGema(a, b); return x.pobednik || `${x.ti}:${x.pro}`; };
assert.deepStrictEqual([r(0, 0), r(2, 1), r(3, 0), r(3, 3), r(4, 3), r(3, 4), r(4, 4), r(5, 3), r(4, 1), r(2, 4)], ['0:0', '30:15', '40:0', '40:40', 'AD:40', '40:AD', '40:40', 'ti', 'ti', 'pro']);

// igra bez crtanja, ekran kao telefon
const EKRAN = { W: 375, H: 812, gore: 170 };
const P = T.pogledTerena(EKRAN);
let seme = 7;
const kockica = () => { seme = (seme * 16807) % 2147483647; return (seme - 1) / 2147483646; };
// dodir se računa samo kad reket stvarno pređe preko loptice, i kad je brz zamah preskoči
const d = T.noviGem(0, kockica, EKRAN);
d.faza = 'pauza'; // loptica za servis prati reket, ovde je zadajemo sami
const poz = { x: 0, y: T.G_MOJA, z: 2.6 };
const [lx, ly] = P(poz.x, poz.y, poz.z);
T.novDodir(d, lx, ly + 200, 0);
assert.strictEqual(T.dodir(d, poz), false);
T.pomeriReket(d, lx, ly + 20, 0.05);
assert.strictEqual(T.dodir(d, poz), true);
T.novDodir(d, 20, ly, 1);
assert.strictEqual(T.dodir(d, poz), false);
T.pomeriReket(d, 355, ly, 1.02);
assert.strictEqual(T.dodir(d, poz), true);
// dodir i zamah u istom trenutku (brz potez): servis se i dalje vidi
const brz = T.noviGem(0, kockica, EKRAN);
brz.cekanje = 0;
T.novDodir(brz, 150, 700, 5);
T.pomeriReket(brz, 230, 300, 5.001);
T.korakGema(brz, 1 / 60);
assert.strictEqual(brz.faza, 'razmena');
// kuda zamahneš reketom, na tu stranu terena ide loptica; brži zamah = brža loptica
// reket ide od (odX, 700) do visine loptice za `traje` sekundi, korak po korak kao prst
const zamahni = (odX, doX, traje = 0.03) => {
  const g = T.noviGem(0, kockica, EKRAN);
  g.cekanje = 0;
  T.pomeriReket(g, odX, 700, 0);
  T.korakGema(g, 1 / 60);
  const doY = P(0, T.G_MOJA, 2.6)[1];
  const koraka = Math.max(1, Math.round(traje * 60));
  for (let i = 1; i <= koraka && g.faza === 'servis'; i++) {
    const k = i / koraka;
    T.pomeriReket(g, odX + (doX - odX) * k, 700 + (doY - 700) * k, (traje * i) / koraka);
    T.korakGema(g, 1 / 60);
  }
  assert.strictEqual(g.faza, 'razmena');
  return g.u;
};
const udarac = (odX, doX, traje) => zamahni(odX, doX, traje).cilj.x;
assert.ok(udarac(150, 220) > 1, 'udesno');
assert.ok(udarac(220, 150) < -1, 'ulevo');
assert.ok(udarac(330, 345) > 0, 'i sa desne ivice, zamah udesno šalje udesno');
assert.ok(Math.abs(udarac(188, 188)) < 1.5, 'pravo nagore ide ka sredini');
// preciznost: blago koso ide blago u stranu, jako koso šire; ugao odlučuje, ne brzina
const blago = udarac(178, 198, 0.08);
const koso = udarac(140, 236, 0.08);
assert.ok(blago > 0 && blago < koso, `blago ${blago} < koso ${koso}`);
assert.ok(Math.abs(udarac(178, 198, 0.03) - blago) < 1, 'isti ugao, drugačija brzina: ista strana');
// jačina se oseti: brz zamah je mnogo brža loptica od laganog
const lagan = zamahni(188, 188, 0.25);
const jak = zamahni(188, 188, 0.025);
assert.ok(jak.T < lagan.T - 0.4, `jak ${jak.T} lagan ${lagan.T}`);
assert.ok(jak.snaga > 0.9 && lagan.snaga < 0.2);
// zamah skoro vodoravno ide u aut
assert.ok(Math.abs(udarac(100, 300, 0.05)) > 4.115, 'preširoko je aut');
// cela partija: reket u uglu gubi, ko prati lopticu i zamahne može da pobedi; gem se uvek završi
const odigraj = (bot) => {
  const g = T.noviGem(0, kockica, EKRAN);
  for (let i = 0; i < 60 * 600 && g.faza !== 'kraj'; i++) {
    bot(g, i / 60);
    T.korakGema(g, 1 / 60);
  }
  assert.strictEqual(g.faza, 'kraj');
  return T.rezultatGema(g.a, g.b).pobednik;
};
assert.strictEqual(odigraj((g, sad) => { T.pomeriReket(g, 20, 752, sad); if (g.faza === 'servis') T.serviraj(g); }), 'pro');
const vest = (g, sad) => {
  if (g.faza === 'servis') return T.pomeriReket(g, g.cekanje > 0 ? 170 : 215, g.cekanje > 0 ? 720 : P(0, T.G_MOJA, 2.6)[1], sad);
  if (g.faza !== 'razmena' || g.u.ko !== 'pro') return;
  const [x, y] = P(...Object.values(T.polozajLopte(g.u, T.dolazak(g.u))));
  const strana = g.razmena % 2 ? 1 : -1;
  if (T.dolazak(g.u) - g.t > 0.1) T.pomeriReket(g, x - 25 * strana, y + 80, sad);
  else T.pomeriReket(g, x + 10 * strana, y + 10, sad);
};
assert.ok([1, 2, 3, 4, 5].some(() => odigraj(vest) === 'ti'));
// predugačka loptica je aut
const aut = T.noviGem(0, kockica, EKRAN);
Object.assign(aut, { faza: 'razmena', t: 0, razmena: 2, u: T.noviUdarac('ti', { x: 0, y: 0.6, z: 1 }, { x: 0, y: 24.5 }, 0.9) });
while (aut.faza === 'razmena') T.korakGema(aut, 1 / 60);
assert.deepStrictEqual([aut.razlog, aut.poslednji], ['aut', 'pro']);
assert.ok(L.ispravnoStanje({ ...st, tenis: { dobijeni: 1, izgubljeni: 0, razmena: 9 } }));
assert.ok(!L.ispravnoStanje({ ...st, tenis: { dobijeni: '<b>' } }));

// oprema po nivoima i predlozi umesto skrola
assert.ok(L.NIVOI.every((n) => n.oprema));
assert.strictEqual(new Set(L.PREDLOZI).size, L.PREDLOZI.length); // bez duplikata
assert.ok(L.PREDLOZI.length >= 70 && L.PORUKE.length >= 40);
assert.strictEqual(new Set(L.PORUKE).size, L.PORUKE.length);
// poruka traje bar 5 s, duža rečenica duže, ali nikad preko 9 s
assert.strictEqual(L.trajePoruka('Kratko.'), 5000);
assert.ok(L.trajePoruka('x'.repeat(80)) > 5000 && L.trajePoruka('x'.repeat(500)) === 9000);
assert.deepStrictEqual(L.izborPredloga([], 0), L.PREDLOZI.slice(0, 3));
assert.ok(!L.izborPredloga([L.PREDLOZI[1]], 0).includes(L.PREDLOZI[1])); // već dodat se ne nudi
assert.deepStrictEqual(L.izborPredloga([], L.PREDLOZI.length - 1), [L.PREDLOZI.at(-1), L.PREDLOZI[0], L.PREDLOZI[1]]); // prelazi preko kraja
assert.strictEqual(L.izborPredloga(L.PREDLOZI.slice(1), 5).length, 1); // ostao samo jedan slobodan

// oprema: boja i sličica za svaki nivo, mirna slika kartice za svaki nivo
const { lik, predmet, BOJE_OPREME: B } = require('./lik.js');
assert.strictEqual(B.length, L.NIVOI.length);
for (let i = 0; i < 10; i++) assert.ok(lik(i).includes(`p-${i}.webp`) && predmet(i).includes('<svg') && predmet(i).includes(B[i]), `oprema ${i}`);
assert.ok(lik(99).includes('p-9.webp') && lik(NaN).includes('p-0.webp'));

// mišići od pravog treninga: deo tela po najboljoj seriji, prema punoj snazi (rekord ili dvostruka početna procena)
const sn = (log, rekordi, svoji) => N.snagaMisica(log, rekordi, 75, svoji);
const dan = (d, ime, sets) => ({ [d]: { [ime]: { ime, sets, cilj, osecaj: 'taman' } } });
assert.deepStrictEqual(sn({}), { grudi: 0, ledja: 0, ramena: 0, ruke: 0, noge: 0 });
const benc50 = dan('2026-12-14', 'Kosi benč', [[50, 8]]);
assert.ok(Math.abs(sn(benc50).grudi - 1 / 6) < 1e-9); // početna procena je pola pune snage
assert.strictEqual(sn({ ...benc50, ...dan('2026-12-21', 'Kosi benč', [[40, 5]]) }).grudi, sn(benc50).grudi); // loš dan ne smanjuje
assert.ok(sn({ ...benc50, ...dan('2026-12-21', 'Kosi benč', [[55, 8]]) }).grudi > sn(benc50).grudi);
assert.ok(sn(benc50, [{ ime: 'Kosi benč', kg: 100, pon: 5 }]).grudi > sn(benc50).grudi); // stari rekord je puna snaga
assert.strictEqual(sn(dan('2026-12-14', 'Kosi benč', [[200, 8]])).grudi, 1); // najviše 1
assert.ok(sn(dan('2026-12-14', 'Zgib', [[0, 12]])).ledja > 0.4); // zgib se meri sa telom
assert.strictEqual(sn(dan('2026-12-14', 'Sklekovi', [[0, 30]])).grudi, 0); // sklek bez tega nema meru
assert.strictEqual(sn(dan('2026-12-14', 'Biceps pregib', [[40, 8]])).ruke, 0.5); // ruke su prosek bicepsa i tricepsa
assert.ok(Math.abs(sn(dan('2026-12-14', 'Cable fly', [[20, 12]]), [], { 'cable fly': ['Grudi'] }).grudi - 1 / 6) < 1e-9); // svoja vežba: od prvog upisa
assert.strictEqual(sn(dan('2026-12-14', 'Nešto moje', [[20, 12]])).grudi, 0);
// staro „Ramena“ u svojim vežbama postaje prednje rame, bez duplikata
assert.deepStrictEqual(N.bezRamena({ a: ['Ramena', 'Triceps'], b: ['Grudi', 'Ramena', 'Prednje rame'] }), { a: ['Prednje rame', 'Triceps'], b: ['Grudi', 'Prednje rame'] });
// šipka: tegovi po strani i zagrevanje
assert.deepStrictEqual(N.tegovi(60), [20]);
assert.deepStrictEqual(N.tegovi(102.5), [25, 15, 1.25]);
assert.deepStrictEqual(N.tegovi(20), []);
assert.strictEqual(N.tegovi(61), null); // ne može se složiti
assert.deepStrictEqual(N.zagrevanje(100), [[20, 10], [50, 5], [70, 3], [85, 1]]);
assert.deepStrictEqual(N.zagrevanje(55), [[20, 10], [27.5, 5], [37.5, 3], [47.5, 1]]);
assert.deepStrictEqual(N.zagrevanje(30), [[20, 10], [25, 1]]); // bez serija lakših od prethodne
// ocena dana: šta ide uz bolje dane, tek posle 14 ocena i samo kad ima bar 3 dana sa obe strane
const ocenjeno = { ...L.novoStanje('2026-12-01'), training: [{ id: 't', text: 'Čučanj 3×5' }], ocene: {}, done: {}, time: {} };
for (let i = 0; i < 14; i++) {
  const k = L.pomeri('2026-12-01', i);
  ocenjeno.ocene[k] = i % 2 ? 4 : 2;
  if (i % 2) ocenjeno.done[k] = { t: 'x' };
  ocenjeno.time[k] = { san: 400 + i * 5 };
}
assert.strictEqual(L.staDize({ ...ocenjeno, ocene: { '2026-12-01': 5 } }), null);
const dize = L.staDize(ocenjeno);
assert.deepStrictEqual(dize[0], { ime: 'trening', razlika: 2 });
assert.ok(!dize.some((x) => x.ime === 'skrol do 30 min')); // skrol nije upisivan: nema poređenja
assert.ok(L.ispravnoStanje({ ...ocenjeno, obimi: { '2026-12-01': { ruka: 38.5, struk: 80 } } }));
for (const lose of [{ ocene: { '2026-12-01': 6 } }, { ocene: { x: 3 } }, { obimi: { '2026-12-01': { ruka: '<b>' } } }, { obimi: { '2026-12-01': 38 } }]) assert.ok(!L.ispravnoStanje({ ...ocenjeno, ...lose }), JSON.stringify(lose));
// poeni po težini zapamćenoj uz kvačicu; bez zapisa 1 (stari dani ostaju isti); ceo trening +3 tek od novog bodovanja
const tez = { ...L.novoStanje('2026-12-14'), habits: [{ id: 'v', text: 'Čaša vode', from: '2026-12-14', tezina: 1 }, { id: 'u', text: 'Uči', from: '2026-12-14', tezina: 3 }],
  training: [{ id: 't1', text: 'Kosi benč 3×5', from: '2026-12-14', day: 4 }, { id: 't2', text: 'Stigao sam u teretanu', from: '2026-12-14', day: 4 }] };
tez.done = { '2026-12-17': { v: 'x', u: 'x' }, '2026-12-18': { v: 'x', u: 'x', t1: 'x', t2: 'x' } };
tez.tez = { '2026-12-18': { u: 3, t1: 2 } };
assert.strictEqual(L.poeniZaDan(tez, '2026-12-17').ti, 2); // pre zapisa težine: po 1, kao ranije
assert.strictEqual(L.poeniZaDan(tez, '2026-12-18').ti, 1 + 3 + 2 + 1); // bonus za ceo trening tek kad je zapamćen uz kvačicu
const ceoTrening = { ...tez, tez: { '2026-12-18': { ...tez.tez['2026-12-18'], _trening: 3 } } };
assert.strictEqual(L.poeniZaDan(ceoTrening, '2026-12-18').ti, 1 + 3 + 2 + 1 + 3);
assert.strictEqual(L.poeniZaDan({ ...ceoTrening, training: [] }, '2026-12-18').ti, 1 + 3 + 2 + 1 + 3); // brisanje vežbe kasnije ne menja osvojeno
assert.strictEqual(L.ukupnoXp(ceoTrening), L.ukupnoXp(tez)); // bonus ne ulazi u XP (nije kvačica)
assert.ok(L.ispravnoStanje(ceoTrening));
assert.strictEqual(L.ukupnoXp(tez), (2 + 7) * 10); // XP prati iste težine
assert.ok(L.ispravnoStanje({ ...tez, bodovanjeOd: '2026-12-18', jutroV: 1, jutroSat: '06:45', sisanje: '2026-12-10' }));
for (const lose of [{ tez: { '2026-12-18': { u: 5 } } }, { tez: { x: { u: 2 } } }, { habits: [{ id: 'a', text: 'x', tezina: 4 }] }, { habits: [{ id: 'a', text: 'x', jutro: 'da' }] },
  { jutroSat: '04:00' }, { jutroSat: '07:10' }, { sisanje: '10.12.' }, { bodovanjeOd: 1 }]) assert.ok(!L.ispravnoStanje({ ...tez, ...lose }), JSON.stringify(lose));
// šišanje: kosa raste 6 nedelja, dani se broje i preko prelaza na letnje vreme
assert.strictEqual(L.kosaZa({}, '2026-12-18'), 0);
assert.strictEqual(L.kosaZa({ sisanje: '2026-12-18' }, '2026-12-18'), 0);
assert.strictEqual(L.kosaZa({ sisanje: '2026-11-27' }, '2026-12-18'), 0.5);
assert.strictEqual(L.kosaZa({ sisanje: '2026-09-01' }, '2026-12-18'), 1);
assert.strictEqual(L.danaIzmedju('2027-03-20', '2027-04-01'), 12);
// loš dan: tri urađene stvari i Stari ja ne dobija ništa za ostalo; bez tri, kazne kao inače; skrol se i dalje traži
assert.deepStrictEqual(L.kaznaDana({ stavki: 8, stavkiUradjeno: 3, trening: 6, treningUradjeno: 0, los: true }), { ti: 0, pro: 0 });
assert.deepStrictEqual(L.kaznaDana({ stavki: 8, stavkiUradjeno: 3, trening: 0, treningUradjeno: 0, los: true, skrolUpisan: false }), { ti: 0, pro: 4 });
const los = { ...L.novoStanje('2026-12-14'), skrolOd: undefined, habits: [1, 2, 3, 4].map((i) => ({ id: `h${i}`, text: 'x', from: '2026-12-14' })), losDani: ['2026-12-15'] };
assert.deepStrictEqual(L.kaznaZaDan({ ...los, done: { '2026-12-15': { h1: 'x', h2: 'x', h3: 'x' } } }, '2026-12-15'), { ti: 0, pro: 0 });
assert.deepStrictEqual(L.kaznaZaDan({ ...los, done: { '2026-12-15': { h1: 'x', h2: 'x' } } }, '2026-12-15'), { ti: 0, pro: 4 }); // dve nisu dovoljne
assert.ok(L.ispravnoStanje({ ...los }) && !L.ispravnoStanje({ ...los, losDani: ['juče'] }));
// niz: dani zaredom sa kvačicom; danas bez kvačice ne prekida, tajm-aut ne prekida, rupa prekida
const niz = { done: { '2026-12-14': { a: 1 }, '2026-12-15': { a: 1 }, '2026-12-17': { a: 1 } }, tajmaut: ['2026-12-16'] };
assert.strictEqual(L.nizDana(niz, '2026-12-18'), 3); // 17, (16 tajm-aut), 15, 14
assert.strictEqual(L.nizDana({ ...niz, done: { ...niz.done, '2026-12-18': { a: 1 } } }, '2026-12-18'), 4);
assert.strictEqual(L.nizDana({ ...niz, tajmaut: [] }, '2026-12-18'), 1);
assert.strictEqual(L.nizDana({ done: {} }, '2026-12-18'), 0);
// san na liku i raspoloženje Starog ja
assert.strictEqual(L.umorLika(L.novoStanje('2026-12-14'), '2026-12-14'), 0);
assert.strictEqual(L.umorLika({ time: { '2026-12-14': { san: 300 } } }, '2026-12-15'), 1); // jučerašnji upis važi dok nema današnjeg
assert.strictEqual(L.umorLika({ time: { '2026-12-15': { san: 360 } } }, '2026-12-15'), 0.5);
assert.strictEqual(L.umorLika({ time: { '2026-12-15': { san: 480 } } }, '2026-12-15'), 0);
assert.deepStrictEqual([{ ti: 30, pro: 20 }, { ti: 21, pro: 12 }, { ti: 5, pro: 15 }].map(L.raspolozenjeStarog), ['nervozan', 'miran', 'zavaljen']);
// teniseri na terenu su sličice 3D modela: list se bira po nivou, mišićima i kosi, kadar po stanju
const LK = require('./lik.js');
const fs = require('fs');
assert.strictEqual(LK.teniserSlika(0, { misici: 0 }), 'ti-0-0-0');
assert.strictEqual(LK.teniserSlika(3, { misici: 0.5, kosa: 0.5 }), 'ti-3-1-1');
assert.strictEqual(LK.teniserSlika(9, { misici: 1, kosa: 1 }), 'ti-9-2-0'); // ispod kačketa se kosa ne vidi
assert.strictEqual(LK.teniserSlika(2, { misici: { ruke: 1 } }), 'ti-2-0-0'); // jedan deo tela nije ceo lik
for (let i = 0; i < 10; i++) for (const m of [0, 0.5, 1]) for (const kosa of [0, 1]) for (const umor of [0, 1]) {
  const s = LK.teniserBocno(i, { misici: m, kosa, umor });
  assert.ok(fs.existsSync(s.match(/href="([^"]+)"/)[1]), `nema lista za nivo ${i}`);
  assert.ok(s.includes(LK.kadarTransform('ti', umor ? 'umor' : 'mir')) && !/NaN|undefined|Infinity/.test(s));
}
for (const st of ['miran', 'nervozan', 'zavaljen']) assert.ok(LK.stariJaBocno(st).includes(LK.kadarTransform('pro', st)) && LK.stariJaBocno(st).includes('stari.webp'));
assert.strictEqual(new Set(['miran', 'nervozan', 'zavaljen'].map(LK.stariJaBocno)).size, 3);
for (const f of ['bos', ...Array.from({ length: 10 }, (_, i) => `p-${i}`)]) assert.ok(fs.existsSync(`lik3d/slike/${f}.webp`), f);
for (const f of ['lik.gz', 'dlake.gz', 'scena.js', 'lik3d.js', 'koza.webp', 'oko.webp', 'patika.webp', 'patika_n.webp', 'three/three.module.js', 'three/three.core.js']) assert.ok(fs.existsSync(`lik3d/${f}`), f);
// servis: svaki kadar postoji na oba lista, udarac je iznad glave i ispred tela, trenuci idu redom
for (const ko of ['ti', 'pro']) {
  for (const t of LK.SERVIS_KADROVI) assert.ok(LK.LIST[ko].red.includes(`s${t}`) && LK.rukaU(ko, `s${t}`).every(Number.isFinite), `${ko} s${t}`);
  for (const k of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']) assert.ok(LK.LIST[ko].red.includes(k));
  assert.ok(LK.UDARAC[ko][1] > 2.2 && Math.sign(LK.UDARAC[ko][0]) === (ko === 'ti' ? 1 : -1), ko);
  const k = LK.kadroviZa(ko, [[0, LK.LIST[ko].red[0]], [500, 's0.72'], [1000, 'p1']], 1000);
  assert.deepStrictEqual(k.map((x) => x.offset), [0, 0.5, 1]);
  assert.ok(k.every((x) => /^translate\(-?[\d.]+px, -?[\d.]+px\)$/.test(x.transform)));
}
for (const k of ['f1', 'f2', 'f3', 'f4', 'f5']) assert.ok(LK.LIST.ti.red.includes(k));
assert.ok(LK.SERVIS_IZBACAJ < LK.SERVIS_UDAR && LK.SERVIS_UDAR < LK.SERVIS_KRAJ && LK.SERVIS_KADROVI.includes(LK.SERVIS_UDAR));
assert.ok(LK.LIK_TEREN_STIL.includes('prefers-reduced-motion'));

// podsetnik: server prima samo pravu pretplatu poznatog servisa za obaveštenja
import('./api/_podsetnik.mjs').then(({ proveriPretplatu, porukaZaDan }) => {
  const kljucevi = { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) };
  const dobra = { endpoint: 'https://web.push.apple.com/QGx2abc', keys: kljucevi, visak: '<b>' };
  assert.deepStrictEqual(proveriPretplatu(dobra), { endpoint: dobra.endpoint, keys: kljucevi });
  assert.ok(proveriPretplatu({ ...dobra, endpoint: 'https://fcm.googleapis.com/fcm/send/x' }));
  for (const losa of [null, {}, { ...dobra, endpoint: 'https://zlo.com/x' }, { ...dobra, endpoint: 'http://web.push.apple.com/x' },
    { ...dobra, endpoint: 'https://web.push.apple.com.zlo.com/x' }, { ...dobra, keys: { ...kljucevi, auth: '<script>' } },
    { ...dobra, keys: { p256dh: 'B' } }, { ...dobra, endpoint: `https://web.push.apple.com/${'x'.repeat(1000)}` }]) {
    assert.strictEqual(proveriPretplatu(losa), null, JSON.stringify(losa)?.slice(0, 80));
  }
  assert.ok(porukaZaDan(new Date('2026-12-15T21:15:00Z')).tekst.length > 10);
}).then(async () => {
  // jutarnje obaveštenje: samo datum šišanja i vreme jutra sa telefona; podsetnik na šišanje 12., 24. dana
  const { proveriDodatno, porukaJutra, zaJutro } = await import('./api/_podsetnik.mjs');
  assert.deepStrictEqual(proveriDodatno({ sisanje: '2026-12-06', jutro: '06:30', ime: 'x' }), { sisanje: '2026-12-06', jutro: '06:30' });
  assert.deepStrictEqual(proveriDodatno({ sisanje: '<b>', jutro: '04:00' }), {});
  assert.deepStrictEqual(proveriDodatno(null), {});
  const u7 = new Date('2026-12-18T06:00:00Z'); // 7:00 kod nas
  assert.ok(porukaJutra({ sisanje: '2026-12-06' }, u7).tekst.includes('12 dana od šišanja'));
  assert.ok(porukaJutra({ sisanje: '2026-11-24' }, u7).tekst.includes('24 dana od šišanja'));
  assert.ok(!porukaJutra({ sisanje: '2026-12-05' }, u7).tekst.includes('šišanja'));
  assert.ok(!porukaJutra({}, u7).tekst.includes('šišanja'));
  assert.deepStrictEqual(zaJutro([{ jutro: '06:30' }, {}, { jutro: '07:00' }], '07:00'), [{}, { jutro: '07:00' }]);
  assert.strictEqual(porukaJutra({}, u7).cilj, 'jutro');
  // telefon: jutarnje obaveštenje nosi svoju oznaku; dodir na njega samo otvara aplikaciju, večernje otvara Kraj dana
  const swObavestenja = (prozori) => {
    const h = {}; const otvoreno = []; const poslato = []; const prikazano = [];
    require('node:vm').runInNewContext(require('node:fs').readFileSync('./sw.js', 'utf8'), {
      self: { addEventListener: (v, f) => { h[v] = f; }, registration: { showNotification: async (t, o) => { prikazano.push(o); } },
        clients: { matchAll: async () => prozori.map(() => ({ postMessage: (m) => poslato.push(m), focus: async () => {} })), openWindow: async (u) => { otvoreno.push(u); } } },
      location: new URL('https://x/sw.js'), URL, Response, setTimeout, caches: {}, fetch: () => {},
    });
    const dogadjaj = async (vrsta, e) => { let p; h[vrsta]({ ...e, waitUntil: (x) => { p = x; } }); await p; };
    return { h, otvoreno, poslato, prikazano, dogadjaj };
  };
  const t1 = swObavestenja([]);
  await t1.dogadjaj('push', { data: { json: () => porukaJutra({}, u7) } });
  assert.deepStrictEqual([t1.prikazano[0].tag, t1.prikazano[0].data], ['jutro', 'jutro']);
  await t1.dogadjaj('notificationclick', { notification: { data: 'jutro', close: () => {} } });
  await t1.dogadjaj('notificationclick', { notification: { data: 'kraj-dana', close: () => {} } });
  assert.deepStrictEqual(t1.otvoreno, ['./', './?kraj']);
  const t2 = swObavestenja([1]);
  await t2.dogadjaj('notificationclick', { notification: { data: 'jutro', close: () => {} } });
  await t2.dogadjaj('notificationclick', { notification: { data: undefined, close: () => {} } });
  assert.deepStrictEqual([t2.otvoreno, t2.poslato], [[], ['kraj-dana']]);
  // pred spavanje: samo otvara aplikaciju (Danas nudi „Idem na spavanje“), ne Kraj dana
  const t3 = swObavestenja([]);
  await t3.dogadjaj('notificationclick', { notification: { data: 'san', close: () => {} } });
  assert.deepStrictEqual(t3.otvoreno, ['./']);
}).then(async () => {
  // zaključana kopija: ista lozinka daje isti ključ i id, svako zaključavanje nov iv, druga lozinka ne otključava
  const a = await L.izvediKljuc('tajna lozinka 1');
  const b = await L.izvediKljuc('tajna lozinka 1');
  assert.ok(a.id === b.id && /^[0-9a-f]{64}$/.test(a.id) && a.kljuc.length === 32);
  const tekst = JSON.stringify({ v: 1, ime: 'Čučanj 3×8' });
  const paket = await L.zakljucaj(tekst, a.kljuc);
  assert.ok(/^[A-Za-z0-9+/]+={0,2}\.[A-Za-z0-9+/]+={0,2}$/.test(paket) && !paket.includes('Čučanj'));
  assert.strictEqual(await L.otkljucaj(paket, b.kljuc), tekst);
  assert.notStrictEqual(await L.zakljucaj(tekst, a.kljuc), paket);
  await assert.rejects(L.otkljucaj(paket, (await L.izvediKljuc('druga lozinka 2')).kljuc));
  const velika = new Uint8Array(300000).map((_, i) => i % 251);
  assert.deepStrictEqual(L.iz64(L.u64(velika)), velika); // velika kopija se ne lomi na pretvaranju
  // server odbija sve što nije ispravno, pre nego što dirne skladište
  const { POST } = await import('./api/kopija.mjs');
  const zahtev = (telo, zaglavlja = {}) => POST(new Request('http://x/api/kopija', { method: 'POST', headers: zaglavlja, body: typeof telo === 'string' ? telo : JSON.stringify(telo) }));
  for (const [telo, status] of [['{', 400], [{ akcija: 'citaj', id: '../pretplate/x' }, 400], [{ akcija: 'citaj', id: 'A'.repeat(64) }, 400],
    [{ akcija: 'cuvaj', id: 'a'.repeat(64), paket: '<b>x</b>' }, 400], [{ akcija: 'cuvaj', id: 'a'.repeat(64) }, 400], [{ akcija: 'sve', id: 'a'.repeat(64) }, 400]]) {
    assert.strictEqual((await zahtev(telo)).status, status, JSON.stringify(telo));
  }
  assert.strictEqual((await zahtev({}, { 'content-length': '5000000' })).status, 413);
  assert.ok(L.ispravnoStanje({ ...L.novoStanje('2026-12-14'), kopija: '2026-12-18' }) && !L.ispravnoStanje({ ...L.novoStanje('2026-12-14'), kopija: 'juče' }));
  // service worker: strana se otvara iz kompleta bez čekanja mreže, nova objava važi od sledećeg otvaranja, a verzije se nikad ne mešaju
  // server = { put: tekst }, oznaka je sam tekst; skladište (keševi) preživi gašenje SW-a
  const adresaZa = (z) => (z.url || new URL(z, 'https://x/').href);
  const skladiste = () => {
    const k = new Map();
    const kes = (m) => ({
      put: async (z, o) => { if (k.pun) throw new Error('QuotaExceededError'); m.set(adresaZa(z), [z, await o.text(), Object.fromEntries(o.headers)]); },
      match: async (z) => { const n = m.get(adresaZa(z).split('?')[0]); return n && new Response(n[1], { headers: n[2] }); },
      keys: async () => [...m.values()].map(([z]) => z),
    });
    const open = async (ime) => { if (!k.has(ime)) k.set(ime, new Map()); return kes(k.get(ime)); };
    return Object.assign(k, { caches: { open, keys: async () => [...k.keys()], delete: async (ime) => k.delete(ime), match: async (z, { cacheName }) => (await open(cacheName)).match(z) } });
  };
  const noviSw = (kesevi, mreza) => {
    const h = {}; const poruke = []; let kraj = [];
    require('node:vm').runInNewContext(require('node:fs').readFileSync('./sw.js', 'utf8'), {
      self: { addEventListener: (v, f) => { h[v] = f; }, skipWaiting: () => {}, clients: { claim: async () => {}, matchAll: async () => [{ postMessage: (m) => poruke.push(m) }] } },
      location: new URL('https://x/sw.js'), URL, Request, Response, setTimeout, caches: kesevi.caches, fetch: async (z, o) => mreza(adresaZa(z).slice('https://x/'.length), o?.method || 'GET'),
    });
    const posao = async () => { while (kraj.length) { const p = kraj; kraj = []; await Promise.allSettled(p); } }; // sačekaj sve iz waitUntil
    const dogadjaj = (v, e = {}) => { let o; h[v]({ ...e, waitUntil: (p) => kraj.push(p), respondWith: (p) => { o = p; } }); return o; };
    return { poruke, posao, install: async () => { dogadjaj('install'); const [p] = kraj; await p; dogadjaj('activate'); await posao(); },
      trazi: async (put, mode = 'no-cors') => { const o = dogadjaj('fetch', { request: { method: 'GET', url: `https://x/${put}`, mode } }); return o && (await o).text(); } };
  };
  const fajloviSw = [...require('node:fs').readFileSync('./sw.js', 'utf8').match(/const FAJLOVI = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1].replace('./', ''));
  const objava = (v, veliki = v) => Object.fromEntries([...fajloviSw.map((f) => [f, `${f} ${v}`]), ['lik3d/lik.gz', `lik ${veliki}`], ['lik3d/koza.webp', 'koza']]);
  const sa = (server) => async (put, metod) => {
    const t = server.sada[put.split('?')[0]];
    if (t === undefined) return new Response('', { status: 404 });
    return new Response(metod === 'HEAD' ? null : t, { headers: { etag: `${metod === 'HEAD' ? '' : 'W/'}"${t}"` } });
  };
  const bezMreze = async () => { throw new TypeError('offline'); };
  const s1 = { sada: objava(1) };
  const k1 = skladiste();
  await k1.caches.open('gem-po-gem'); // keš od pre kompleta
  await noviSw(k1, sa(s1)).install();
  // bez mreže i sa mrežom koja ćuti: strana i skripte odmah, iz kompleta; ?kraj i index.html su ista strana
  for (const mreza of [bezMreze, () => new Promise(() => {})]) {
    const sw = noviSw(k1, mreza);
    const pocetak = Date.now();
    assert.deepStrictEqual([await sw.trazi('?kraj', 'navigate'), await sw.trazi('index.html', 'navigate'), await sw.trazi('logika.js')], [' 1', ' 1', 'logika.js 1']);
    assert.ok(Date.now() - pocetak < 300);
  }
  assert.strictEqual(k1.size, 1); // i keš od pre kompleta je obrisan
  // api se ne dira i ne pamti; druge strane i tuđe adrese takođe
  const s0 = noviSw(k1, sa(s1));
  assert.deepStrictEqual([await s0.trazi('api/kopija'), await s0.trazi('ikone/ikona-512.png', 'navigate')], [undefined, undefined]);
  // veliki fajlovi ulaze u komplet kad zatrebaju, pa rade i bez mreže
  assert.strictEqual(await s0.trazi('', 'navigate'), ' 1');
  await s0.trazi('lik3d/lik.gz'); await s0.trazi('lik3d/koza.webp');
  await s0.posao();
  assert.strictEqual(await noviSw(k1, bezMreze).trazi('lik3d/lik.gz'), 'lik 1');
  assert.deepStrictEqual(s0.poruke, []); // nema nove objave, nema poruke
  // nova objava: ovo otvaranje ostaje celo staro (i kad se SW ugasi usred rada), sledeće je celo novo i radi bez mreže
  s1.sada = { ...objava(2), 'lik3d/nov.webp': 'nov' };
  const s2 = noviSw(k1, sa(s1));
  assert.strictEqual(await s2.trazi('', 'navigate'), ' 1');
  await s2.posao();
  assert.deepStrictEqual(s2.poruke, ['nova-objava']);
  assert.deepStrictEqual([await s2.trazi('logika.js'), await noviSw(k1, sa(s1)).trazi('sah.js'), await noviSw(k1, sa(s1)).trazi('lik3d/lik.gz')], ['logika.js 1', 'sah.js 1', 'lik 1']);
  assert.strictEqual(await noviSw(k1, sa(s1)).trazi('lik3d/nov.webp'), ''); // čega u ovom kompletu nema, ne sme da dođe iz nove objave
  const s3 = noviSw(k1, bezMreze);
  assert.deepStrictEqual([await s3.trazi('', 'navigate'), await s3.trazi('logika.js'), await s3.trazi('lik3d/lik.gz'), await s3.trazi('lik3d/koza.webp')], [' 2', 'logika.js 2', 'lik 2', 'koza']);
  assert.strictEqual(k1.size, 1); // stari komplet je obrisan
  // promenjen samo veliki fajl je takođe nova objava; ako njegovo skidanje padne, ostalo je ipak spremno
  s1.sada = objava(2, 3);
  const s4 = noviSw(k1, async (put, metod) => { if (put === 'lik3d/lik.gz' && metod === 'GET') throw new TypeError('veza'); return sa(s1)(put, metod); });
  await s4.trazi('', 'navigate');
  await s4.posao();
  const s5 = noviSw(k1, sa(s1));
  assert.deepStrictEqual([await s5.trazi('', 'navigate'), await s5.trazi('lik3d/lik.gz')], [' 2', 'lik 3']);
  await s5.posao();
  // skidanje prekinuto na pola: sledeće otvaranje sačeka novu objavu; na sporoj mreži čeka najviše 1,5 s, pa otvara staru
  s1.sada = objava(4);
  let preostalo = 5;
  const prekid = noviSw(k1, async (put, metod) => { if (metod === 'GET' && preostalo-- <= 0) throw new TypeError('veza'); return sa(s1)(put, metod); });
  assert.strictEqual(await prekid.trazi('', 'navigate'), ' 2');
  await prekid.posao();
  assert.strictEqual(k1.size, 2);
  const k2 = skladiste(); for (const [ime, m] of k1) k2.set(ime, new Map(m));
  assert.strictEqual(await noviSw(k1, sa(s1)).trazi('', 'navigate'), ' 4');
  const pocetak = Date.now();
  assert.strictEqual(await noviSw(k2, () => new Promise(() => {})).trazi('', 'navigate'), ' 2');
  assert.ok(Date.now() - pocetak >= 1400 && Date.now() - pocetak < 2500, Date.now() - pocetak);
  // objava stigne usred skidanja (prvi fajlovi stari, ostali novi): takav komplet se nikad ne koristi
  const s6 = { sada: objava(5) };
  let odgovora = 0;
  const usred = noviSw(k1, async (put, metod) => { if (++odgovora === 12) s6.sada = objava(6); return sa(s6)(put, metod); });
  assert.strictEqual(await usred.trazi('', 'navigate'), ' 4');
  await usred.posao();
  assert.deepStrictEqual(usred.poruke, []);
  const posle = noviSw(k1, sa(s6));
  assert.deepStrictEqual([await posle.trazi('', 'navigate'), await posle.trazi('logika.js'), await posle.trazi('sah.js')], [' 6', 'logika.js 6', 'sah.js 6']);
  // fajl kog nema u kompletu ne sme da stigne iz nove objave ni dok provera još traje, ni kad se SW ugasio usred rada
  for (const otvori of [true, false]) {
    const s7 = { sada: objava(1) }; const k4 = skladiste();
    await noviSw(k4, sa(s7)).install();
    s7.sada = objava(2);
    const sw = noviSw(k4, sa(s7));
    if (otvori) assert.strictEqual(await sw.trazi('', 'navigate'), ' 1');
    assert.deepStrictEqual([await sw.trazi('lik3d/lik.gz'), await sw.trazi('sah.js')], ['', 'sah.js 1']);
  }
  // pun keš ne kvari odgovor sa mreže; bez ijednog kompleta ide mreža
  const k3 = skladiste(); k3.pun = true;
  await assert.rejects(noviSw(k3, sa(s6)).install());
  const pun = noviSw(k3, sa(s6));
  assert.deepStrictEqual([await pun.trazi('', 'navigate'), await pun.trazi('logika.js')], [' 6', 'logika.js 6']);
  await assert.rejects(noviSw(skladiste(), bezMreze).trazi('', 'navigate'));
  // svaka skripta strane (i ona koja se učitava kasnije) je u kompletu, i svaki fajl iz kompleta postoji
  const strana = require('node:fs').readFileSync('./index.html', 'utf8');
  for (const m of strana.matchAll(/<script src="([^"]+)"|ucitajSkriptu\('([^']+)'|url\("(fonts\/[^"]+)"|new Worker\('([^']+)'/g)) assert.ok(fajloviSw.includes(m[1] || m[2] || m[3] || m[4]), `nije u sw.js: ${m[0]}`);
  for (const f of fajloviSw) assert.ok(require('node:fs').existsSync(`./${f}`), f);
  console.log('Sve provere prolaze.');
}).catch((e) => { console.error(e); process.exit(1); });
