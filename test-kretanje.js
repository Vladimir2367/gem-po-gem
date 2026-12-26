// Kretanje (lik3d/kretanje.js): koraci se ponavljaju bez skoka, stopalo ne propada, igrač stiže tačno tamo gde i kad treba, a poza nikad ne preskoči.
const assert = require('node:assert');
(async () => {
  const K = await import('./lik3d/koraci.js');
  for (const [ime, C, brz] of [['hod', K.HOD, [0.7, 1.6]], ['trk', K.TRK, [3, 5.2]]]) {
    assert.strictEqual(C.p.length, ime === 'trk' ? 32 : 16, ime);
    assert.ok(C.p.every((q) => q.length === K.KLJUCEVI.length && q.flat().every(Number.isFinite)), `${ime}: brojevi`);
    const v = C.put / C.traje;
    assert.ok(v > brz[0] && v < brz[1], `${ime}: brzina ${v}`);
    for (const n of ['nR', 'nL', 'k']) { const j = K.KLJUCEVI.indexOf(n); C.p.forEach((q, i) => { const s = C.p[(i + 1) % C.p.length][j]; const d = Math.hypot(...q[j].map((x, a) => x - s[a])); assert.ok(d < 0.42, `${ime} ${n} ${i}: skok ${d}`); }); }
    for (const n of ['nR', 'nL']) { const j = K.KLJUCEVI.indexOf(n); assert.ok(Math.min(...C.p.map((q) => q[j][1])) > 0.05, `${ime}: članak ispod poda`); }
  }
  let M;
  try { M = await import('./lik3d/kretanje.js'); } catch (g) { if (!/three|document|window|self/.test(String(g))) throw g; console.log('Kretanje: koraci prolaze (3D deo traži pregledač).'); return; }
  const V = (x, y, z) => ({ x, y, z, multiplyScalar(s) { return V(this.x * s, this.y * s, this.z * s); } });
  const lik = { grupa: { scale: { setScalar() {} }, updateMatrixWorld() {}, position: { set() {} }, rotation: {} }, postavi() {}, vrhReketa: () => V(-0.9, 1.05, 0.7) };
  const mera = (a, b) => Math.max(...['k', 'nR', 'nL', 'dR', 'dL'].map((k) => Math.hypot(...a[k].map((x, i) => x - b[k][i]))));
  for (const [od, x, vrsta, klizi] of [[0, 2.2, 'forhend', 1], [0.5, -2, 'bekhend', 0.6], [0, 0.6, 'forhend', 0], [-1, 3, 'forhend', 1]]) {
    const ig = new M.Igrac(lik, { x: od, z: 0.5, lice: Math.PI });
    ig.doskoci(0.1);
    ig.idi(x, { od: 0.15, dok: 1.3 }).udari(vrsta, 1.35, { klizi });
    ig.idi(0, { od: 1.85, dok: 2.7 });
    let pre = ig.kadar(0);
    for (let t = 1 / 120; t < 3.4; t += 1 / 120) {
      const k = ig.kadar(t);
      assert.ok(Math.abs(k.x - pre.x) < 0.09, `skok mesta u ${t.toFixed(2)}`);
      assert.ok(mera(k.p, pre.p) < 0.16, `skok poze ${mera(k.p, pre.p).toFixed(3)} u ${t.toFixed(2)} (${vrsta} do ${x})`);
      pre = k;
    }
    assert.ok(Math.abs(ig.gde(1.5).x - x) < 1e-6 && Math.abs(ig.gde(3).x) < 1e-6, 'stigao je na svoje mesto');
  }
  const ig = new M.Igrac(lik, { lice: Math.PI });
  assert.ok(Math.abs(ig.mesto('forhend', ig.stani('forhend', 1.7))[0] - 1.7) < 1e-9, 'reket je tačno na loptici');
  // stopalo koje stoji na zemlji ne klizi: ni u sporom trku, ni kad je igrač uvećan (protivnik na terenu je 1,35 puta)
  for (const [vis, brzina] of [[1, 3.8], [1, 2.2], [1.35, 3], [1.35, 5]]) {
    const r = new M.Igrac(lik, { lice: 0, vis });
    r.idi(0, { od: 0, dok: 4, z: brzina * 4, nacin: 'trk', ubrza: .05, uspori: .05 });
    let pre = null, klizanje = 0, telo = 0;
    for (let t = 1; t < 3; t += 1 / 240) {
      const k = r.kadar(t), noge = ['nL', 'nR'].map((n) => ({ z: k.z + k.p[n][2] * vis, y: k.p[n][1] }));
      if (pre) noge.forEach((s, i) => { if (s.y < .11 && pre.noge[i].y < .11) { klizanje += Math.abs(s.z - pre.noge[i].z); telo += Math.abs(k.z - pre.z); } });
      pre = { noge, z: k.z };
    }
    assert.ok(telo > 0 && klizanje / telo < .2, `stopalo klizi ${(klizanje / telo).toFixed(2)} puta koliko telo ide (veličina ${vis}, ${brzina} m/s)`);
  }
  // gusti udarci: ključevi i dužina svake slike, petlja bez skoka, stopala u udarcu stoje na mestu
  const { ZAMASI, ZAMAH_KLJUC } = await import('./lik3d/zamasi.js'), { zamah } = await import('./lik3d/lik3d.js');
  for (const [ime, S] of Object.entries(ZAMASI)) {
    assert.ok(S.p.every((q) => q.length === ZAMAH_KLJUC.length * 3 && q.every(Number.isInteger)), `${ime}: brojevi`);
    const kraj = S.od + (S.p.length - 1) / S.fps; let pre = zamah(ime, S.od);
    for (let t = S.od; t < (S.petlja ? 2 * kraj : kraj); t += 1 / 120) { const q = zamah(ime, t); assert.ok(mera(q, pre) < .16, `${ime}: skok ${mera(q, pre).toFixed(3)} u ${t.toFixed(2)}`); assert.ok(Math.abs(Object.values(q.t).reduce((a, b) => a + b, 0) - 1) < 1e-6, `${ime}: zbir nabora`); pre = q; }
  }
  for (const vrsta of ['forhend', 'bekhend', 'servis']) {
    const r = new M.Igrac(lik, { lice: Math.PI }), pod = {}; r.udari(vrsta, 2); let najvise = 0;
    for (let t = 0; t < 3.6; t += 1 / 60) { const k = r.kadar(t), c = Math.cos(k.y), s = Math.sin(k.y); for (const S of ['R', 'L']) { const o = r.stope[S], n = k.p['n' + S], w = [k.x + n[0] * c + n[2] * s, k.z + n[2] * c - n[0] * s]; if (o.na && pod[S]) najvise = Math.max(najvise, Math.hypot(w[0] - pod[S][0], w[1] - pod[S][1])); pod[S] = o.na ? w : null; } }
    assert.ok(najvise < 1e-6, `${vrsta}: zakucano stopalo se pomerilo ${najvise}`);
  }
  // nasumične razmene, sa promenom pravca usred trka: telo i šake nikad ne preskoče (druga razlika mesta između tri slike)
  let sem = 1; const rnd = () => (sem = sem * 16807 % 2147483647) / 2147483647, RK = { forhend: [-.75, .97, .58], bekhend: [.49, .95, .60] };
  for (let n = 0; n < 40; n++) {
    const r = new M.Igrac(lik, { z: .55, lice: Math.PI }); r.nemir = rnd() * 6; for (const v in RK) r.reket[v] = { x: RK[v][0], y: RK[v][1], z: RK[v][2] }; let c = .9;
    for (let i = 0; i < 4; i++) {
      const lx = (rnd() * 2 - 1) * 3.2, u = c + 1 + rnd() * .3, v = lx >= r.gde(c).x - .1 ? 'forhend' : 'bekhend', x = r.stani(v, lx), d = Math.abs(x - r.gde(c + .14).x); r.doskoci(c);
      r.idi(x, { od: c + .14, dok: Math.max(c + .44, u - (d < 1.4 ? .44 : .28)), ka: .62 }).udari(v, u, { klizi: d > 2 ? .5 : 0 }); const kuda = (rnd() - .5) * .6, q = Math.abs(r.x - kuda); r.idi(kuda, { od: u + .46, dok: u + .46 + Math.max(.5, q / 2.3), nacin: q > 2 ? 'trk' : 'bok' }); c = u + 1 + rnd() * .2;
    }
    const niz = []; for (let t = 0; t < c; t += 1 / 60) {
      const k = r.kadar(t), C = Math.cos(k.y), S = Math.sin(k.y), w = (v) => [k.x + v[0] * C + v[2] * S, v[1], k.z + v[2] * C - v[0] * S]; niz.push(['k', 'dR', 'dL'].map((a) => w(k.p[a]))); if (niz.length < 3) continue; const [a, b, e] = niz.slice(-3);
      e.forEach((v, j) => { const s = Math.hypot(...v.map((z, m) => z - 2 * b[j][m] + a[j][m])); assert.ok(s < (j ? .125 : .085), `trzaj ${(s * 100).toFixed(1)} cm (${['kukovi', 'desna', 'leva'][j]}) u ${t.toFixed(2)}, razmena ${n}`); });
    }
  }
  console.log('Kretanje: sve provere prolaze.');
})().catch((g) => { console.error(g); process.exitCode = 1; });
import('./lik3d/kretanje.js').then((M) => { // grublji nabori: udeli i dalje daju ceo zbir
  for (const t of [{ a: 1 }, { a: 0.5, b: 0.5 }, { a: 0.1, b: 0.12, c: 0.78 }, { a: 0.33, b: 0.33, c: 0.34 }]) for (const n of [3, 4, 12]) assert.ok(Math.abs(Object.values(M.grublje(t, n)).reduce((x, y) => x + y, 0) - 1) < 1e-9);
}, () => {});
