// Barkod: sintetičke slike (zamućene, sa šumom i senkom, okrenute, sitne) moraju da se pročitaju, a pokvarene ne.
const assert = require('node:assert');
const B = require('./barkod.js');

let seme = 7;
const slucajno = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };
// slika: moduli razvučeni na px po modulu, uspravno visina, pa zamućenje, šum i senka sleva nadesno
const slika = (kod, { px = 3, visina = 60, okreni = false, obrni = false, sum = 25 } = {}) => {
  let m = B.moduli(kod);
  if (obrni) m = [...m].reverse();
  const sir = Math.round(m.length * px);
  const red = Array.from({ length: sir }, (_, x) => (m[Math.min(m.length - 1, Math.floor(x / px))] ? 40 : 220));
  const mut = red.map((_, x) => (red[Math.max(0, x - 1)] + red[x] + red[Math.min(sir - 1, x + 1)]) / 3);
  const lum = [];
  for (let y = 0; y < visina; y++) for (let x = 0; x < sir; x++) lum.push(Math.max(0, Math.min(255, mut[x] - (x / sir) * 50 + (slucajno() - 0.5) * sum)));
  if (!okreni) return [lum, sir, visina];
  const t = [];
  for (let x = 0; x < sir; x++) for (let y = 0; y < visina; y++) t.push(lum[y * sir + x]);
  return [t, visina, sir];
};

for (const kod of ['8600043000023', '5901234123457', '0036000291452', '4006381333931']) {
  assert.strictEqual(B.citaj(...slika(kod)), kod, kod);
  assert.strictEqual(B.citaj(...slika(kod, { px: 2.4 })), kod, `${kod} sitno`);
  assert.strictEqual(B.citaj(...slika(kod, { obrni: true })), kod, `${kod} naopako`);
  assert.strictEqual(B.citaj(...slika(kod, { okreni: true, px: 3.3 })), kod, `${kod} uspravno`);
}
assert.strictEqual(B.citaj(...slika('96385074')), '96385074', 'EAN-8');
// pogrešna kontrolna cifra i prazna slika: ništa
assert.strictEqual(B.citaj(...slika('5901234123458')), null);
assert.strictEqual(B.citaj(new Array(100 * 40).fill(200), 100, 40), null);
console.log('Barkod: sve provere prolaze.');
