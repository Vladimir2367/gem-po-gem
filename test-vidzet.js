// Vidžet: skripta za Scriptable radi u svim veličinama (sa lažnim Scriptable okruženjem), a server prima samo male, obične sažetke.
const assert = require('node:assert');
const vm = require('node:vm');
const { gemVidzet, skriptaVidzeta } = require('./vidzet.js');

const danas = new Date();
const dan = `${danas.getFullYear()}-${String(danas.getMonth() + 1).padStart(2, '0')}-${String(danas.getDate()).padStart(2, '0')}`;
const PUN = { v: 1, dan, u: Date.now(), boja: '#2457a6', okolina: '#0d1b33', mec: { ti: 12, pro: 140 }, ostalo: { n: 3, od: 9 }, sledece: 'Popij suplemente',
  trening: { ura: 2, od: 9 }, ishrana: { kcal: 820, cilj: 2600 }, niz: 21, nivo: { broj: 4, ime: 'Marija Kiri' }, spisak: ['Čaša vode', 'Pozovi nekog dragog'] };

// Najmanje od Scriptable-a što skripta koristi; svaki tekst se pamti da test vidi šta je nacrtano.
function okruzenje(porodica, parametar, podaci, status = 200) {
  const ispisano = [];
  const prekrivaSve = []; // pun pravougaonik preko cele slike: u „Tinted“ izgledu postaje ravan pravougaonik
  const cvor = () => {
    const c = {
      addText: (t) => { ispisano.push(t); return { centerAlignText() {} }; },
      addStack: cvor, addSpacer() {}, addImage: () => ({ applyFittingContentMode() {} }), layoutVertically() {}, layoutHorizontally() {}, centerAlignContent() {}, bottomAlignContent() {}, setPadding() {},
    };
    return c;
  };
  let postavljen = null;
  const sb = {
    Color: function Color(hex, a) { this.hex = hex; this.a = a; },
    Font: Object.assign(function Font(ime, n) { this.ime = ime; this.n = n; }, { semiboldSystemFont: () => ({}), mediumSystemFont: () => ({}), systemFont: () => ({}) }),
    Size: function Size(w, h) { this.width = w; this.height = h; }, Rect: function Rect(x, y, w, h) { Object.assign(this, { x, y, w, h }); },
    LinearGradient: function LinearGradient() {},
    Point: function Point() {}, Path: function Path() { Object.assign(this, { move() {}, addLine() {}, closeSubpath() {}, addRoundedRect() {} }); },
    DrawContext: function DrawContext() {
      Object.assign(this, { setFillColor() {}, setStrokeColor() {}, setLineWidth() {}, fillRect(r) { if (r.w >= this.size.width && r.h >= this.size.height) prekrivaSve.push(r); }, fillEllipse() {}, strokeEllipse() {}, addPath() {}, fillPath() {}, strokePath() {},
        setFont() {}, setTextColor() {}, setTextAlignedLeft() {}, setTextAlignedRight() {}, setTextAlignedCenter() {}, drawTextInRect: (t) => { ispisano.push(t); }, getImage: () => ({}) });
    },
    ListWidget: function ListWidget() { Object.assign(this, cvor(), { presentMedium: async () => {} }); },
    Request: function Request(url) { this.url = url; this.loadJSON = async () => { assert.deepStrictEqual(JSON.parse(this.body), { akcija: 'citaj', id: 'a'.repeat(32) }); this.response = { statusCode: status }; return podaci; }; },
    Script: { setWidget: (w) => { postavljen = w; }, complete() {} },
    config: { widgetFamily: porodica, runsInWidget: true }, args: { widgetParameter: parametar },
    JSON, Date, Math, String,
  };
  return { sb, ispisano, prekrivaSve, postavljen: () => postavljen };
}

(async () => {
  for (const porodica of ['small', 'medium', 'large', 'accessoryRectangular', 'accessoryCircular', 'accessoryInline']) {
    for (const parametar of ['', 'danas', 'trening', 'mec']) {
      for (const podaci of [PUN, { ...PUN, dan: '2000-01-01' }, null]) {
        const o = okruzenje(porodica, parametar, podaci, podaci ? 200 : 404);
        await vm.runInNewContext(`(${gemVidzet})('${'a'.repeat(32)}', 'https://x/api/vidzet')`, o.sb);
        assert.ok(o.postavljen(), `${porodica} ${parametar}: vidžet je postavljen`);
        assert.strictEqual(o.prekrivaSve.length, 0, `${porodica} ${parametar}: slika mora da bude providna`);
        if (podaci && !porodica.startsWith('accessory')) assert.ok(o.postavljen().backgroundGradient && !o.postavljen().backgroundImage, `${porodica}: boja terena je pozadina vidžeta, ne slika`);
        assert.ok(o.ispisano.every((t) => !/undefined|NaN|\[object/.test(String(t))), `${porodica} ${parametar}: ${o.ispisano.join(' | ')}`);
      }
    }
  }
  // stari podaci (juče): ne piše „3 ostalo“ kao da je danas
  const staro = okruzenje('medium', '', { ...PUN, dan: '2000-01-01' });
  await vm.runInNewContext(`(${gemVidzet})('${'a'.repeat(32)}', 'x')`, staro.sb);
  assert.ok(staro.ispisano.includes('Otvori Gem po gem') && !staro.ispisano.some((t) => /ostalo/i.test(t)), staro.ispisano.join(' | '));
  const sad = okruzenje('accessoryRectangular', '', PUN);
  await vm.runInNewContext(`(${gemVidzet})('${'a'.repeat(32)}', 'x')`, sad.sb);
  assert.deepStrictEqual(sad.ispisano, ['TI 12 : 140 STARI JA', 'još 3 · Popij suplemente']);
  // srednji: rezultat, krug dana i sledeće su nacrtani
  const sred = okruzenje('medium', '', PUN);
  await vm.runInNewContext(`(${gemVidzet})('${'a'.repeat(32)}', 'x')`, sred.sb);
  for (const t of ['TI', 'STARI JA', '12', '140', '3', 'OSTALO', 'SLEDEĆE', 'Popij suplemente']) assert.ok(sred.ispisano.includes(t), `srednji: ${t}`);

  // tekst za lepljenje: ispravan JavaScript sa await na vrhu, i nosi tačno taj ključ
  const skripta = skriptaVidzeta('b'.repeat(32), 'https://gem-po-gem.vercel.app/api/vidzet');
  new vm.Script(`(async () => { ${skripta} })`);
  assert.ok(skripta.includes(`"${'b'.repeat(32)}"`) && /catch \(e\)/.test(skripta), 'greška se prikazuje na vidžetu');

  // server: obični podaci prolaze, sve drugo ne
  const { ispravanSazetak } = await import('./api/vidzet.mjs');
  assert.ok(ispravanSazetak(PUN));
  assert.ok(!ispravanSazetak({ ...PUN, sledece: 'x'.repeat(121) }));
  assert.ok(!ispravanSazetak({ 'los kljuc': 1 }));
  assert.ok(!ispravanSazetak({ a: { b: { c: { d: { e: 1 } } } } }));
  assert.ok(!ispravanSazetak({ a: () => 1 }));
  console.log('Vidžet: sve provere prolaze.');
})().catch((e) => { console.error(e); process.exit(1); });
