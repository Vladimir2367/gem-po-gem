// Provere za rast kose (kosa 0–1) u lik.js. Pokretanje: node test-kosa.js
const assert = require('node:assert');
const L = require('./lik.js');

const pogled = [['front', (n, o) => L.lik(n, o)], ['bocno', (n, o) => L.teniserBocno(n, o)]];
for (const [ime, crtaj] of pogled) {
  for (const n of [0, 3, 5, 6]) {
    assert.strictEqual(crtaj(n), crtaj(n, { kosa: 0 }), `${ime} nivo ${n}: podrazumevano mora biti isto kao kosa 0`);
    assert.notStrictEqual(crtaj(n, { kosa: 1 }), crtaj(n), `${ime} nivo ${n}: kosa 1 mora da se razlikuje`);
    assert.notStrictEqual(crtaj(n, { kosa: 0.5 }), crtaj(n, { kosa: 1 }), `${ime} nivo ${n}: kosa raste postepeno`);
  }
}

// tačke svih crta kose (boja L_KOSA) ostaju u okviru: front viewBox -60 -115 122 122, profil 64x70 oko (32 66)
const tacke = (svg) => [...svg.matchAll(/<path d="([^"]+)"[^>]*fill="#2a1d16"/g)]
  .flatMap((m) => [...m[1].matchAll(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g)].map((p) => [+p[1], +p[2]]));
const unutra = (pts, [x0, y0, x1, y1]) => pts.every(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
for (const n of [0, 3, 5, 6]) for (const k of [0.25, 0.5, 1]) {
  const f = tacke(L.lik(n, { kosa: k }));
  assert.ok(f.length > 10 && unutra(f, [-60, -115, 62, 7]), `front ${n} ${k}`);
  const b = tacke(L.teniserBocno(n, { kosa: k }));
  assert.ok(b.length > 10 && unutra(b, [-32, -66, 32, 4]), `bocno ${n} ${k}`);
}

// Stari ja nema kosu koja raste, a crtež mu je isti kao pre
for (const st of ['miran', 'nervozan', 'zavaljen']) assert.ok(L.stariJaBocno(st).includes('M6.9 -56 C6.8 -57 6.2 -57.6 5.6 -58'), st); // neravan vrh kose, nepromenjen
assert.ok(!/kosa/.test(L.stariJaBocno.toString()));
console.log('Kosa: sve provere prolaze.');
