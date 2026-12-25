'use strict';
// Svaka vežba iz vezbe.js ima svoj pokret u 3D-u, sliku i odeću, i svi se slažu oko broja foldera.
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { VEZBE, VEZBE_PUT, slugVezbe, slikaVezbe } = require('./vezbe.js');
const cit = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const imena = Object.keys(VEZBE);

assert.equal(new Set(imena.map(slugVezbe)).size, imena.length, 'dve vežbe ne smeju da dele fajl');
assert.ok(imena.map(slugVezbe).every((s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)));
const broj = VEZBE_PUT.match(/vezbe\/(\d+)\/$/)[1];
assert.ok(cit('lik3d/lik3d.js').includes(`VEZBE_PUT = 'vezbe/${broj}/'`), 'lik3d.js čita isti folder');
assert.ok(cit('sw.js').includes(`VEZBE_SADA = VEZBE + '${broj}/'`), 'sw.js čuva isti folder');
assert.ok(cit('lik3d/vezbe3d.js').includes(String.raw`ime.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'dj').replace(/[^a-z0-9]+/g, '-')`), 'ime fajla se svuda pravi isto');
assert.deepEqual(fs.readdirSync(path.join(__dirname, 'lik3d/vezbe')), [broj], 'stari folderi ne ostaju na sajtu');
const n = (f) => fs.statSync(path.join(__dirname, f)).size;
for (const ime of imena) {
  assert.ok(n(slikaVezbe(ime)) < 60e3, `${ime}: slika`);
  assert.ok(n(`${VEZBE_PUT}${slugVezbe(ime)}.gz`) < 180e3, `${ime}: odeća`);
}
assert.equal(fs.readdirSync(path.join(__dirname, VEZBE_PUT)).length, imena.length * 2 + 1, 'nema viška fajlova'); // i mapa mišića
// Odeća vežbe važi samo za temena lakog modela; ako se model promeni a vežbe ne, lik bi tiho ostao bez nabora.
const zaglavlje = (f) => { const b = zlib.gunzipSync(fs.readFileSync(path.join(__dirname, f))); return JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()); };
const temena = Object.fromEntries(zaglavlje('lik3d/mali/lik.gz').delovi.map((d) => [d.ime, d.n]));
for (const m of ['lik3d/', 'lik3d/mali/']) { const t = Object.fromEntries(zaglavlje(`${m}lik.gz`).delovi.map((d) => [d.ime, d.n])); for (const f of ['udarci', 'pehar', 'bez', 'hod']) for (const d of zaglavlje(`${m}${f}.gz`).poze) assert.equal(d.n, t[d.ime], `${m}${f}.gz: ${d.ime}`); }
// Objavljen fajl vežbe ne sme da se promeni pod istim brojem: telefon ga više ne proverava, pa bi zauvek ostao stari.
const git = (...a) => { try { return require('node:child_process').execFileSync('git', a, { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } }; // bez gita nema s čim da se poredi
if (git('ls-tree', '--name-only', 'origin/main', `lik3d/vezbe/${broj}/`)) assert.equal(git('diff', '--name-only', '--diff-filter=MD', 'origin/main', '--', `lik3d/vezbe/${broj}`, 'lik3d/mali/lik.gz'), '', 'promenjeno pod istim brojem: povećaj broj foldera');
const pokreti = import('./lik3d/vezbe-opis.js');
for (const d of zaglavlje(`${VEZBE_PUT}misici.gz`).delovi) assert.equal(temena[d.ime], d.n, `mišići: ${d.ime}`);
pokreti.then(({ VEZBE3D }) => {
  assert.deepEqual(Object.keys(VEZBE3D).sort(), [...imena].sort());
  for (const [ime, v] of Object.entries(VEZBE3D)) {
    assert.ok(typeof v.telo === 'function' && typeof v.hvat === 'function' && v.kamera, ime);
    const s = slugVezbe(ime), z = zaglavlje(`${VEZBE_PUT}${s}.gz`).poze, kljucevi = Array.from({ length: v.krug ? 8 : 5 }, (_, i) => `v|${s}|${i}`); // trenuci() u vezbe3d.js
    for (const deo of ['majica', 'sorc', 'kragna', 'paspul']) assert.ok(z.some((d) => d.ime === deo), `${ime}: ${deo} nema svoju tkaninu`);
    for (const d of z) { assert.equal(d.n, temena[d.ime], `${ime}: ${d.ime}`); assert.deepEqual(Object.keys(d.poze).sort(), kljucevi, `${ime}: ${d.ime}`); }
    assert.ok(v.faze.length >= 1 && v.faze.length <= 3 && v.faze.every((f) => f.length <= 34 && !/[.!]$/.test(f)), `${ime}: ${v.faze}`);
  }
  console.log('Vežbe u 3D-u: sve provere prolaze.');
}).catch((e) => { console.error(e); process.exit(1); });
