'use strict';
// Pokretanje: node test-ishrana.js (bez mreže: fetch je zamenjen, server se poziva direktno)
const assert = require('node:assert');
const fs = require('node:fs');
const I = require('./ishrana.js');

// ---------- dnevni cilj, izmišljeni profili, Mifflin–St Jeor ručno ----------
// m, 30 god, 180 cm, 80 kg, 1,55, masa: 800 + 1125 − 150 + 5 = 1780; ×1,55 ×1,1 = 3034,9 → 3030 kcal;
// proteini 2·80 = 160, masti 80, ugljeni (3030 − 640 − 720) / 4 = 417,5 → 418
const on = { pol: 'm', godine: 30, visina: 180, aktivnost: 1.55, cilj: 'masa' };
assert.deepStrictEqual(I.ciljevi(on, 80), { kcal: 3030, proteini: 160, ugljeni: 418, masti: 80 });
// z, 25 god, 165 cm, 60 kg, 1,375, definicija: 600 + 1031,25 − 125 − 161 = 1345,25; ×1,375 ×0,8 = 1479,8 → 1480;
// proteini 2,2·60 = 132, masti 0,8·60 = 48, ugljeni (1480 − 528 − 432) / 4 = 130
const ona = { pol: 'z', godine: 25, visina: 165, aktivnost: 1.375, cilj: 'definicija' };
assert.deepStrictEqual(I.ciljevi(ona, 60), { kcal: 1480, proteini: 132, ugljeni: 130, masti: 48 });
assert.strictEqual(I.ciljevi({ ...on, cilj: 'odrzavanje' }, 80).kcal, 2760); // 1780 × 1,55 = 2759
assert.ok(I.ciljevi({ ...on, cilj: 'rekompozicija' }, 80).proteini > I.ciljevi({ ...on, cilj: 'odrzavanje' }, 80).proteini);
assert.ok(I.ispravanProfil(on) && I.ispravanProfil(ona));
for (const [p, kg] of [[on, undefined], [on, 0], [on, NaN], [on, '80'], [on, 500], [{ ...on, pol: 'x' }, 80], [{ ...on, godine: undefined }, 80],
  [{ ...on, godine: 30.5 }, 80], [{ ...on, visina: 50 }, 80], [{ ...on, aktivnost: 3 }, 80], [{ ...on, cilj: 'toString' }, 80],
  [{ ...on, ime: 'x' }, 80], [null, 80], [[], 80]]) {
  assert.strictEqual(I.ciljevi(p, kg), null, JSON.stringify([p, kg]));
}

// ---------- tabela namirnica ----------
assert.ok(I.NAMIRNICE.length >= 120, I.NAMIRNICE.length);
for (const h of I.NAMIRNICE) {
  assert.ok([h.kcal, h.proteini, h.ugljeni, h.masti, h.por].every(Number.isFinite) && h.por > 0, h.naziv);
  // kcal se slaže sa makroima (4/4/9), osim alkohola, čije kalorije nisu u makroima
  const izMakroa = 4 * h.proteini + 4 * h.ugljeni + 9 * h.masti;
  if (h.kcal >= 20 && !['pivo', 'vino', 'rakija'].includes(h.naziv)) {
    assert.ok(Math.abs(izMakroa - h.kcal) <= Math.max(15, 0.2 * h.kcal), `${h.naziv}: ${h.kcal} kcal, iz makroa ${Math.round(izMakroa)}`);
  }
}
const sveReci = I.NAMIRNICE.flatMap((h) => h.reci.map((u) => u.map((r) => r.source).join(' ')));
assert.strictEqual(new Set(sveReci).size, sveReci.length); // ista reč ne sme voditi na dve namirnice

// ---------- procena bez interneta: [rečenica, [[namirnica, grami], ...], nepoznato] ----------
const naziviIGrami = (t) => I.proceniLokalno(t).stavke.map((s) => [s.namirnica, s.grami]);
for (const [tekst, ocekivano, nepoznato = []] of [
  ['2 jaja, parče hleba, jogurt', [['jaje', 110], ['hleb', 40], ['jogurt', 250]]],
  ['tanjir pasulja', [['pasulj', 350]]],
  ['150g piletine i pirinač', [['piletina', 150], ['pirinač', 200]]],
  ['burek sa sirom i čaša jogurta', [['burek', 250], ['jogurt', 250]]],
  ['burek sa jogurtom', [['burek', 250], ['jogurt', 250]]],
  ['Doručak: 3 jaja, 2 kriske tosta i kafa sa mlekom', [['jaje', 165], ['tost', 50], ['kafa s mlekom', 200]]],
  ['porcija cevapa sa lukom, lepinja', [['ćevapi', 250], ['luk', 50], ['lepinja', 120]]],
  ['5 ćevapa u lepinji sa lukom', [['ćevapi', 125], ['lepinja', 120], ['luk', 50]]],
  ['pola pice i pivo', [['pica', 300], ['pivo', 500]]],
  ['ovsene pahuljice 60 g sa mlekom i bananom', [['ovsene pahuljice', 60], ['mleko', 250], ['banana', 120]]],
  ['kuvana jaja 2 komada i krastavac', [['jaje', 110], ['krastavac', 150]]],
  ['sarma 3 komada i kiselo mleko', [['sarma', 300], ['kiselo mleko', 200]]],
  ['musaka, šopska salata i hleb', [['musaka', 350], ['šopska salata', 250], ['hleb', 80]]],
  ['proteinski šejk sa mlekom 300 ml', [['protein', 30], ['mleko', 300]]],
  ['šaka badema i jabuka', [['bademi', 30], ['jabuka', 180]]],
  ['velika porcija pomfrita, pljeskavica i kečap', [['pomfrit', 225], ['pljeskavica', 200], ['kečap', 15]]],
  ['kafa bez šećera i 2 kocke čokolade', [['kafa', 100], ['čokolada', 10]]],
  ['palacinke sa nutelom', [['palačinke', 150], ['čokoladni namaz', 20]]],
  ['2 deci soka od pomorandže', [['sok', 200]]],
  ['tunjevina iz konzerve, paradajz i 2 parceta integralnog hleba', [['tunjevina', 100], ['paradajz', 150], ['integralni hleb', 80]]],
  ['piletina na žaru 200g, pire krompir, zelena salata', [['piletina', 200], ['pire krompir', 200], ['salata', 200]]],
  ['tanjir supe, sarma i čaša crnog vina', [['supa', 350], ['sarma', 300], ['vino', 150]]],
  ['piletina 150g pirinač 100g', [['piletina', 150], ['pirinač', 100]]],
  ['2-3 jaja', [['jaje', 138]]],
  ['mali jogurt', [['jogurt', 175]]],
  ['0,5 l mleka', [['mleko', 500]]],
  ['jaja i grblje', [['jaje', 110]], ['grblje']],
  ['kinoa sa tofuom', [['kinoa', 150], ['tofu', 150]], []],
  ['šaka badema i 2 kašike meda', [['bademi', 30], ['med', 40]], []],
]) {
  assert.deepStrictEqual(naziviIGrami(tekst), ocekivano, tekst);
  assert.deepStrictEqual(I.proceniLokalno(tekst).nepoznato, nepoznato, tekst);
}
const p = I.proceniLokalno('2 jaja, parče hleba, 150g piletine');
assert.deepStrictEqual(p.stavke.map((s) => s.naziv), ['2 jaja', 'parče hleba', '150g piletine']);
assert.deepStrictEqual(p.stavke[0], { naziv: '2 jaja', namirnica: 'jaje', grami: 110, kcal: 157, proteini: 13.9, ugljeni: 0.8, masti: 10.5 });
assert.deepStrictEqual(p.ukupno, I.zbir(p.stavke));
assert.strictEqual(p.izvor, 'lokalno');
// isto sa kvačicama, bez njih i velikim slovima; padeži
const piletina = naziviIGrami('pileća prsa 150 g');
assert.deepStrictEqual(piletina, [['piletina', 150]]);
assert.deepStrictEqual(naziviIGrami('pileca prsa 150 g'), piletina);
assert.deepStrictEqual(naziviIGrami('PILEĆA PRSA 150 G'), piletina);
for (const r of ['jaje', 'jaja', 'jajeta', 'jajima']) assert.strictEqual(naziviIGrami(r)[0][0], 'jaje', r);
for (const r of ['piletina', 'piletine', 'piletinu', 'piletinom']) assert.strictEqual(naziviIGrami(r)[0][0], 'piletina', r);
assert.deepStrictEqual(naziviIGrami('čaša mleka'), naziviIGrami('casa mleka'));
assert.deepStrictEqual(naziviIGrami('dva jajeta'), [['jaje', 110]]);
// čudan unos ne ruši procenu, HTML ne prolazi u naziv
for (const x of ['', null, undefined, 123, '!!!', 'a'.repeat(5000)]) assert.ok(Array.isArray(I.proceniLokalno(x).stavke));
assert.ok(!/[<>]/.test(I.proceniLokalno('2 <b>jaja</b>').stavke[0].naziv));

// ---------- zbir dana i krugovi ----------
assert.deepStrictEqual(I.zbir([{ kcal: 100.4, proteini: 10.04, ugljeni: 0, masti: 1 }, { kcal: 200, proteini: 5.02, ugljeni: 30, masti: 2.5 }, { kcal: NaN }]),
  { kcal: 300, proteini: 15.1, ugljeni: 30, masti: 3.5 });
assert.deepStrictEqual(I.zbir(undefined), { kcal: 0, proteini: 0, ugljeni: 0, masti: 0 });
const cilj = { kcal: 2000, proteini: 150, ugljeni: 200, masti: 70 };
const k = I.prstenovi(cilj, { kcal: 2300, proteini: 180, ugljeni: 100, masti: 70 });
assert.deepStrictEqual(k.kcal, { deo: 1.15, ostalo: -300, previse: true }); // preko cilja
assert.deepStrictEqual(k.proteini, { deo: 1.2, ostalo: -30, previse: false }); // proteini nikad nisu previše
assert.deepStrictEqual(k.ugljeni, { deo: 0.5, ostalo: 100, previse: false });
assert.deepStrictEqual(k.masti, { deo: 1, ostalo: 0, previse: false }); // tačno na cilju nije previše
assert.deepStrictEqual(I.prstenovi(cilj, I.zbir([])).kcal, { deo: 0, ostalo: 2000, previse: false });
assert.strictEqual(I.prstenovi(null, {}), null);

// ---------- čišćenje procene (model ili bilo koji izvor) ----------
const ocisceno = I.ocistiProcenu({
  stavke: [
    { naziv: '2 jaja', grami: 110, kcal: 160, proteini: 14, ugljeni: 1, masti: 10 },
    { naziv: '<img src=x onerror=alert(1)>pica', grami: 1e9, kcal: 99999, proteini: -5, ugljeni: 50.04, masti: 20 },
    { naziv: '', kcal: 1, proteini: 1, ugljeni: 1, masti: 1 }, { naziv: 'x', kcal: '100', proteini: 1, ugljeni: 1, masti: 1 },
    { naziv: 'y', kcal: NaN, proteini: 1, ugljeni: 1, masti: 1 }, null, 'tekst',
  ],
  nepoznato: ['kinoa', 5, '', 'a'.repeat(100)],
}, 'ai');
assert.deepStrictEqual(ocisceno.stavke, [
  { naziv: '2 jaja', grami: 110, kcal: 160, proteini: 14, ugljeni: 1, masti: 10 },
  { naziv: 'img src=x onerror=alert(1)pica', grami: 5000, kcal: 10000, proteini: 0, ugljeni: 50, masti: 20 },
]);
assert.deepStrictEqual(ocisceno.ukupno, { kcal: 10160, proteini: 14, ugljeni: 51, masti: 30 });
assert.deepStrictEqual(ocisceno.nepoznato, ['kinoa', '5', 'a'.repeat(40)]);
const mnogo = Array.from({ length: 25 }, (_, i) => ({ naziv: `s${i}`, grami: 1, kcal: 1, proteini: 0, ugljeni: 0, masti: 0 }));
assert.strictEqual(I.ocistiProcenu({ stavke: mnogo }, 'ai').stavke.length, 20);
assert.deepStrictEqual(I.ocistiProcenu(null, 'ai').stavke, []);

// ---------- obroci za čuvanje ----------
const sada = new Date(2026, 11, 18, 8, 5);
const o = I.noviObrok('  2 jaja <script>x</script>, hleb ', { kcal: 263.4, proteini: 17.5, ugljeni: 21.1, masti: 13.8 }, 'lokalno', sada);
assert.ok(/^o-[a-z0-9]+$/.test(o.id) && o.vreme === '08:05' && o.kcal === 263 && o.izvor === 'lokalno', JSON.stringify(o));
assert.strictEqual(o.tekst, '2 jaja scriptx/script, hleb');
const o2 = I.noviObrok('x'.repeat(500), { kcal: 1e6, proteini: -1, ugljeni: NaN }, 'nesto', sada);
assert.ok(o2.tekst.length === 300 && o2.kcal === 10000 && o2.proteini === 0 && o2.ugljeni === 0 && o2.masti === 0 && o2.izvor === 'rucno');
const dobar = { id: 'o-abc123', vreme: '13:45', tekst: 'tanjir pasulja', kcal: 385, proteini: 22.8, ugljeni: 45.5, masti: 12.3, izvor: 'ai' };
assert.ok(I.ispravniObroci({}));
assert.ok(I.ispravniObroci({ '2026-12-18': [dobar, o, o2], '2026-12-17': [] }));
assert.ok(I.ispravniObroci(JSON.parse(JSON.stringify({ '2026-12-18': [o] })))); // posle čuvanja i učitavanja
const bezMasti = { ...dobar };
delete bezMasti.masti;
for (const [opis, losi] of [
  ['HTML u tekstu', { '2026-12-18': [{ ...dobar, tekst: '<img src=x onerror=alert(1)>' }] }],
  ['id bez o-', { '2026-12-18': [{ ...dobar, id: 'x-abc' }] }], ['id velikim slovima', { '2026-12-18': [{ ...dobar, id: 'o-ABC' }] }],
  ['prazan id', { '2026-12-18': [{ ...dobar, id: 'o-' }] }], ['id kao niz', { '2026-12-18': [{ ...dobar, id: ['o-abc'] }] }],
  ['negativno', { '2026-12-18': [{ ...dobar, kcal: -1 }] }], ['NaN', { '2026-12-18': [{ ...dobar, proteini: NaN }] }],
  ['beskonačno', { '2026-12-18': [{ ...dobar, masti: Infinity }] }], ['previše', { '2026-12-18': [{ ...dobar, kcal: 20000 }] }],
  ['broj kao tekst', { '2026-12-18': [{ ...dobar, kcal: '385' }] }],
  ['mesec 13', { '2026-13-01': [dobar] }], ['30. februar', { '2026-02-30': [dobar] }], ['datum rečima', { juče: [dobar] }],
  ['vreme 24:00', { '2026-12-18': [{ ...dobar, vreme: '24:00' }] }], ['vreme 7:5', { '2026-12-18': [{ ...dobar, vreme: '7:5' }] }],
  ['nepoznat izvor', { '2026-12-18': [{ ...dobar, izvor: 'chatgpt' }] }], ['višak polja', { '2026-12-18': [{ ...dobar, stavke: [] }] }],
  ['fali polje', { '2026-12-18': [bezMasti] }], ['dan nije niz', { '2026-12-18': dobar }],
  ['predug tekst', { '2026-12-18': [{ ...dobar, tekst: 'x'.repeat(301) }] }], ['null', null], ['niz', []], ['tekst', 'obroci'],
]) {
  assert.ok(!I.ispravniObroci(losi), opis);
}

// ---------- u pregledaču je jedino globalno ime ISHRANA (napredak.js već ima `broj` i `mera` na vrhu) ----------
const vrh = (f) => [...fs.readFileSync(f, 'utf8').matchAll(/^(?:const|let|var|function|class)\s+([\w$]+)/gm)].map((m) => m[1]);
assert.deepStrictEqual(vrh('./ishrana.js'), ['ISHRANA']);
for (const f of ['index.html', 'logika.js', 'ormar.js', 'sala.js', 'obim.js', 'stadion.js', 'pocetna.js', 'san.js', 'duel.js', 'napredak.js', 'trener.js', 'plan.js', 'vezbe.js', 'lik.js', 'tenis.js', 'izvestaj.js', 'zzfx.js']) {
  assert.ok(!vrh(f).includes('ISHRANA'), f);
}

// ---------- server: loš zahtev odbija pre mreže; mreža je zamenjena, pravi fetch se ne poziva ----------
const pozivi = [];
let mreza = () => { throw new Error('test ne sme na pravu mrežu'); };
// ---------- izbor namirnice, količine, tvoje namirnice i Open Food Facts ----------
assert.deepStrictEqual(I.trazi('pil').slice(0, 2).map((h) => h.naziv), ['piletina', 'pileći batak']);
assert.deepStrictEqual(I.trazi('piletine').map((h) => h.naziv), ['piletina'], 'padež');
assert.deepStrictEqual(I.trazi('p'), [], 'jedno slovo: bez predloga');
const moja = I.novaMojaNamirnica({ naziv: 'Proteinski puding <b>', kcal: '72', proteini: 10.04, ugljeni: 6, masti: 1.5, por: 200, pak: 200, barkod: '3800205871234' });
assert.strictEqual(moja.naziv, 'Proteinski puding b');
assert.ok(I.ispravneMojeNamirnice([moja]));
assert.strictEqual(I.trazi('prot', [moja])[0], moja, 'tvoje namirnice prve');
assert.deepStrictEqual(I.mere(moja), [['pak', 'pakovanje', 200], ['por', 'porcija', 200]]);
assert.deepStrictEqual(I.mere(I.NAMIRNICE.find((h) => h.naziv === 'jaje')), [['kom', 'komad', 55], ['por', 'porcija', 110]]);
assert.deepStrictEqual(I.naGrame(I.NAMIRNICE.find((h) => h.naziv === 'piletina'), 150), { kcal: 248, proteini: 46.5, ugljeni: 0, masti: 5.4 });
for (const lose of [[{ ...moja, kcal: 2000 }], [{ ...moja, barkod: 'abc' }], [{ ...moja, x: 1 }], [{ ...moja, naziv: '' }], [{ ...moja, por: 0 }], {}]) assert.ok(!I.ispravneMojeNamirnice(lose), JSON.stringify(lose));
assert.strictEqual(I.novaMojaNamirnica({ naziv: '  ' }), null);
const off = I.izOFF({ product: { product_name: 'Plazma keks', brands: 'Bambi,Coca-Cola HBC', serving_quantity: 25, product_quantity: '300', nutriments: { 'energy-kcal_100g': 430, proteins_100g: 10.5, carbohydrates_100g: 68, fat_100g: 12 } } }, '8600043000023');
assert.deepStrictEqual({ ...off, id: 'x' }, { id: 'x', naziv: 'Bambi Plazma keks', kcal: 430, proteini: 10.5, ugljeni: 68, masti: 12, por: 25, pak: 300, barkod: '8600043000023' });
assert.strictEqual(I.izOFF({ product: { product_name: 'Bambi Plazma', brands: 'Bambi', nutriments: { energy_100g: 1811 } } }, '86').naziv, 'Bambi Plazma', 'marka već u imenu');
assert.strictEqual(I.izOFF({ status: 0 }, '1'), null);
assert.strictEqual(I.izOFF({ product: { product_name: 'Voda', nutriments: {} } }, '1'), null, 'bez energije nema procene');

globalThis.fetch = async (url, opcije) => {
  pozivi.push({ url, opcije });
  return mreza(url, opcije);
};
delete process.env.AI_GATEWAY_API_KEY;
delete process.env.VERCEL_OIDC_TOKEN;
const pravaGreska = console.error;
const logovi = [];
console.error = (...a) => logovi.push(a.join(' '));

import('./api/obrok.mjs').then(async ({ POST }) => {
  const zahtev = (telo, zaglavlja = {}) => POST(new Request('http://x/api/obrok', {
    method: 'POST', headers: zaglavlja, body: typeof telo === 'string' ? telo : JSON.stringify(telo),
  }));
  for (const telo of ['', '{', 'null', '[]', '5', {}, { tekst: '' }, { tekst: '   ' }, { tekst: 5 }, { tekst: ['2 jaja'] }, { tekst: 'x'.repeat(301) }]) {
    const r = await zahtev(telo);
    assert.strictEqual(r.status, 400, JSON.stringify(telo));
    assert.strictEqual(r.headers.get('cache-control'), 'no-store');
  }
  assert.strictEqual((await zahtev({ tekst: '2 jaja' }, { 'content-length': '5000' })).status, 413);
  // bez tokena (OIDC nije uključen ili lokalno): 502 odmah, aplikacija računa sama
  const bez = await zahtev({ tekst: '2 jaja' });
  assert.ok(bez.status === 502 && (await bez.json()).greska.includes('telefonu'));
  assert.strictEqual(pozivi.length, 0);

  // ispravan odgovor modela: brojevi i tekst se ipak proveravaju na serveru
  const odModela = (sadrzaj, status = 200, kraj = 'end_turn') => () => new Response(JSON.stringify({
    type: 'message', stop_reason: kraj, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(sadrzaj) }],
  }), { status });
  mreza = odModela({
    stavke: [{ naziv: '2 jaja', grami: 110, kcal: 160, proteini: 14, ugljeni: 1, masti: 10 }, { naziv: '<b>hleb</b>', grami: 40, kcal: 99999, proteini: 3, ugljeni: 20, masti: -2 }],
    nepoznato: ['grblje'],
  });
  const tekst = '2 jaja, hleb i grblje';
  const ok = await zahtev({ tekst }, { 'x-vercel-oidc-token': 'oidc-test' });
  assert.strictEqual(ok.status, 200);
  assert.strictEqual(ok.headers.get('cache-control'), 'no-store');
  assert.deepStrictEqual(await ok.json(), {
    stavke: [{ naziv: '2 jaja', grami: 110, kcal: 160, proteini: 14, ugljeni: 1, masti: 10 }, { naziv: 'bhleb/b', grami: 40, kcal: 10000, proteini: 3, ugljeni: 20, masti: 0 }],
    ukupno: { kcal: 10160, proteini: 17, ugljeni: 21, masti: 10 }, nepoznato: ['grblje'], izvor: 'ai',
  });
  const { url, opcije } = pozivi.at(-1);
  assert.strictEqual(url, 'https://ai-gateway.vercel.sh/v1/messages');
  assert.strictEqual(opcije.headers.authorization, 'Bearer oidc-test');
  assert.ok(opcije.signal instanceof AbortSignal);
  const poslato = JSON.parse(opcije.body);
  assert.strictEqual(poslato.model, 'anthropic/claude-haiku-5.5');
  assert.deepStrictEqual(poslato.messages, [{ role: 'user', content: tekst }]);
  assert.strictEqual(poslato.output_config.format.type, 'json_schema');
  // ključ iz okruženja ima prednost nad OIDC tokenom
  process.env.AI_GATEWAY_API_KEY = 'kljuc-test';
  await zahtev({ tekst }, { 'x-vercel-oidc-token': 'oidc-test' });
  assert.strictEqual(pozivi.at(-1).opcije.headers.authorization, 'Bearer kljuc-test');
  delete process.env.AI_GATEWAY_API_KEY;

  // svaka greška je 502, a u log ide samo status ili vrsta greške, nikad tekst obroka
  logovi.length = 0;
  for (const [opis, m] of [
    ['nema kartice', () => new Response(JSON.stringify({ error: { type: 'customer_verification_required', message: 'x' } }), { status: 403 })],
    ['nema kredita', () => new Response(JSON.stringify({ error: { type: 'insufficient_funds' } }), { status: 402 })],
    ['odgovor prekinut', odModela({ stavke: [] }, 200, 'max_tokens')], ['odbijeno', odModela({ stavke: [] }, 200, 'refusal')],
    ['nije JSON', () => new Response('<html>502</html>', { status: 502 })],
    ['tekst modela nije JSON', () => new Response(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'Evo: 2 jaja su 160 kcal' }] }))],
    ['nema teksta', () => new Response(JSON.stringify({ stop_reason: 'end_turn', content: [] }))],
    ['mreža pala', () => { throw new TypeError('fetch failed'); }],
    ['isteklo vreme', () => { throw new DOMException('isteklo', 'TimeoutError'); }],
  ]) {
    mreza = m;
    assert.strictEqual((await zahtev({ tekst }, { 'x-vercel-oidc-token': 'oidc-test' })).status, 502, opis);
  }
  assert.strictEqual(logovi.length, 9);
  assert.ok(logovi.every((l) => !/jaja|hleb|grblje|kcal/.test(l)), logovi.join('\n'));
  console.error = pravaGreska;
  // stvarna potrošnja iz vage: formula greši za 300 kcal, a posle četiri nedelje merenja i polovičnih obroka greška je mnogo manja
{
  let seme = 9; const sl = () => { seme = (seme * 1664525 + 1013904223) >>> 0; return seme / 2 ** 32; };
  const gr = () => Math.sqrt(-2 * Math.log(sl() + 1e-12)) * Math.cos(6.2831853 * sl());
  const dan = (i) => new Date(Date.parse('2026-11-23') + i * 864e5).toISOString().slice(0, 10);
  let greska = 0;
  let savet = 0;
  for (let q = 0; q < 60; q++) {
    const prava = 3130; const formula = 2830; let kg = 80; const mer = []; const uneto = {};
    for (let i = 0; i <= 28; i++) { if (i % 3 === 0) mer.push([dan(i), Math.round((kg + 0.5 * gr()) * 10) / 10]); const jeo = 2850 + 260 * gr(); if (sl() < 0.75) uneto[dan(i)] = Math.round(jeo); kg += (jeo - prava) / 7700; }
    const r = I.izVage(mer, uneto, formula, 'rekompozicija', dan(28));
    assert.strictEqual(r.nacin, 'obroci');
    greska += Math.abs(r.potrosnja - prava) / 60;
    const v = I.izVage(mer, {}, formula, 'rekompozicija', dan(28)); // bez obroka: težina pada, pa savet kaže „jedi više“
    assert.strictEqual(v.nacin, 'vaga');
    savet += v.razlika / 60;
  }
  assert.ok(greska < 170, `greška ${greska}`);
  assert.ok(savet > 120 && savet < 320, `savet ${savet}`);
  assert.strictEqual(I.izVage([['2026-12-20', 80]], {}, 2800, 'masa', '2026-12-21').spremno, false);
  const p = { pol: 'm', godine: 21, visina: 185, aktivnost: 1.55, cilj: 'rekompozicija' };
  assert.strictEqual(I.ciljevi(p, 80, 3000).kcal, 3000);
  assert.strictEqual(I.ciljevi(p, 80).kcal, I.poFormuli(p, 80));
}
console.log('Sve provere ishrane prolaze.');
}).catch((e) => {
  pravaGreska(e);
  process.exit(1);
});
