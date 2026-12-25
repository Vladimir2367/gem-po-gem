// Sprave i tegovi u 3D-u: sve se gradi iz mera u metrima, bez gotovih modela. x = levo od lika, y gore, z napred.
import * as THREE from './three/three.module.js';

const V3 = THREE.Vector3, GORE = new V3(0, 1, 0);
export const v3 = (a) => (a.isVector3 ? a.clone() : new V3(a[0], a[1], a[2]));
const osa = (d) => { const z = d.clone().normalize(), x = new V3().crossVectors(Math.abs(z.y) > .95 ? new V3(0, 0, 1) : GORE, z).normalize(); return new THREE.Matrix4().makeBasis(x, new V3().crossVectors(z, x), z); }; // z ide duž pravca, y što više nagore

/* ---------- oblici: skupljaju se po materijalu, pa svaki materijal bude jedno crtanje ---------- */
class Zbir {
  constructor() { this.P = []; this.N = []; this.I = []; }
  tacka(p, n) { this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); return this.P.length / 3 - 1; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setIndex(this.I); return g; }
}
const zaobljen = (w, h, r, k = 3) => { // presek cevi ili obris jastuka: tačke i normale u krug
  const o = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= k; i++) { const a = (a0 + 90 * i / k) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); o.push([sx * (w / 2 - r) + r * c, sy * (h / 2 - r) + r * s, c, s]); } return o; };
const krug = (r, k) => Array.from({ length: k }, (_, i) => { const a = i / k * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [r * c, r * s, c, s]; });

/** Gradilište: sve što ne miruje dobije svoj deo (`deo()`), pa ga pokret pomera kao celinu. */
export class Gradnja {
  constructor(mat, roditelj = null) { this.mat = mat; this.g = new THREE.Group(); this.po = {}; this.delovi = []; this.sajle = []; if (roditelj) roditelj.g.add(this.g); }
  z(m) { return this.po[m] ??= new Zbir(); }
  deo() { const d = new Gradnja(this.mat, this); this.delovi.push(d); return d; }

  /** Niz prstenova iste veličine; svaki prsten je [tačka, normala]… */
  omotaj(m, prst, zatvori = true) {
    const Z = this.z(m), n = prst[0].length, i0 = prst.map((r) => r.map(([p, q]) => Z.tacka(p, q)));
    for (let a = 0; a + 1 < prst.length; a++) for (let j = 0; j < (zatvori ? n : n - 1); j++) { const k = (j + 1) % n, [p, q, r, s] = [i0[a][j], i0[a][k], i0[a + 1][k], i0[a + 1][j]]; Z.I.push(p, q, r, p, r, s); }
    return i0;
  }
  poklopac(m, tacke, n, okreni = false) { const Z = this.z(m), c = tacke.reduce((a, p) => a.add(p), new V3()).multiplyScalar(1 / tacke.length), s = Z.tacka(c, n), i = tacke.map((p) => Z.tacka(p, n)); i.forEach((a, j) => { const b = i[(j + 1) % i.length]; Z.I.push(...(okreni ? [s, b, a] : [s, a, b])); }); }
  /** Isti presek od a do b, sa oborenim ivicama. presek: [[x, y, nx, ny]…] */
  izvuci(m, a, b, presek, ivica = .004, okret = 0) {
    a = v3(a); b = v3(b); const d = b.clone().sub(a), L = d.length(), M = osa(d); if (okret) M.multiply(new THREE.Matrix4().makeRotationZ(okret)); const D = d.normalize(), e = Math.min(ivica, L / 3), R = presek.reduce((q, p) => Math.max(q, Math.hypot(p[0], p[1])), 0), k = 1 - e / R;
    const red = (t, s, nz) => presek.map(([x, y, nx, ny]) => [new V3(x * s, y * s, 0).applyMatrix4(M).add(a).addScaledVector(D, t), new V3(nx, ny, 0).transformDirection(M).addScaledVector(D, nz).normalize()]);
    const r = [red(0, k, -1), red(e, 1, -.25), red(L - e, 1, .25), red(L, k, 1)]; this.omotaj(m, r); this.poklopac(m, r[0].map((q) => q[0]), D.clone().negate(), true); this.poklopac(m, r[3].map((q) => q[0]), D); return this;
  }
  /** Četvrtasta cev (ram sprave); `w` je širina vodoravno, `h` upravno na nju. */
  cev(a, b, w = .06, h = w, m = 'ram', okret = 0) { { const A = v3(a), d = v3(b).sub(A), L = d.length(), M = osa(d), x = new V3(), y = new V3(), z = new V3(); if (okret) M.multiply(new THREE.Matrix4().makeRotationZ(okret)); M.extractBasis(x, y, z); (this.cevi ??= []).push({ a: A, d: z, L, x, y, w, h, ime: m + (this.cevi?.length ?? 0) }); } return this.izvuci(m, a, b, zaobljen(w, h, Math.min(w, h) * .2, 2), .004, okret); }
  sipka(a, b, r = .0145, m = 'hrom', k = 16) { return this.izvuci(m, a, b, krug(r, k), Math.min(.003, r / 3)); }
  /** Rotaciono telo oko ose: profil je [[poluprečnik, duž ose]…]; oštri uglovi ostaju oštri. */
  obrt(m, c, os, profil, k = 40) {
    c = v3(c); const M = osa(v3(os)), D = v3(os).normalize(), q = []; // za svaku ivicu profila po dva prstena, glatko samo kad je ugao mali
    const n = profil.slice(1).map(([r, z], i) => { const dr = r - profil[i][0], dz = z - profil[i][1], l = Math.hypot(dr, dz) || 1; return [dz / l, -dr / l]; }), glat = (i, j) => (n[i] && n[j] && n[i][0] * n[j][0] + n[i][1] * n[j][1] > .8 ? [(n[i][0] + n[j][0]) / 2, (n[i][1] + n[j][1]) / 2] : n[i]);
    const pr = ([r, z], [nr, nz]) => krug(1, k).map(([x, y]) => [new V3(x * r, y * r, 0).applyMatrix4(M).add(c).addScaledVector(D, z), new V3(x * nr, y * nr, 0).applyMatrix4(M).addScaledVector(D, nz).normalize()]);
    for (let i = 0; i < n.length; i++) this.omotaj(m, [pr(profil[i], glat(i, i - 1)), pr(profil[i + 1], glat(i, i + 1))]); return this;
  }
  /** Tapacirung: c = sredina gornje površine, n = kuda gleda, duz = pravac dužine; blago ispupčen, sa opšavom. */
  jastuk(c, n, duz, w, l, h = .065, { ugao = .035, ivica = .018, kupola = .006, m = 'jastuk', opsav = true, ploca = true } = {}) {
    n = v3(n).normalize(); const y = v3(duz); y.addScaledVector(n, -y.dot(n)).normalize(); const x = new V3().crossVectors(y, n), O = v3(c), T = (a, b, z) => O.clone().addScaledVector(x, a).addScaledVector(y, b).addScaledVector(n, z), S = (a, b, z) => new V3().addScaledVector(x, a).addScaledVector(y, b).addScaledVector(n, z).normalize();
    (this.jastuci ??= []).push({ c: O.clone(), n, x, y, w, l, h, ime: 'j' + (this.jastuci?.length ?? 0) }); ugao = Math.max(ugao, ivica + .004); const ob = (d) => zaobljen(w - 2 * d, l - 2 * d, ugao - d, 5), red = (d, z, nb, nz) => ob(d).map(([a, b, p, q]) => [T(a, b, z), S(p * nb, q * nb, nz)]), R = [red(.004, -h, .7, -.7), red(0, -h + .005, 1, 0), red(0, -ivica, 1, 0)];
    for (let i = 1; i <= 4; i++) { const a = i / 4 * Math.PI / 2; R.push(red(ivica * (1 - Math.cos(a)), -ivica * (1 - Math.sin(a)), Math.cos(a), Math.sin(a))); }
    const u = ob(ivica); for (const s of [.72, .4]) R.push(u.map(([a, b]) => [T(a * s, b * s, kupola * (1 - s * s)), S(a * s * kupola * 8 / w, b * s * kupola * 8 / l, 1)])); this.omotaj(m, R); this.poklopac(m, u.map(([a, b]) => T(a * .4, b * .4, kupola * .84)), n); this.poklopac('ram', ob(.004).map(([a, b]) => T(a, b, -h)), n.clone().negate(), true);
    if (opsav) { const t = ob(-.0008).map(([a, b, p, q]) => [T(a, b, -ivica - .002), S(p, q, 0)]); this.creva('opsav', t.map((q) => q[0]), .0028, true, 5); }
    if (ploca) this.omotaj('ram', [ob(.02).map(([a, b, p, q]) => [T(a, b, -h), S(p, q, 0)]), ob(.02).map(([a, b, p, q]) => [T(a, b, -h - .012), S(p, q, 0)])].reverse());
    return this;
  }
  /** Okrugao jastuk oko šipke (valjak za noge, butine). */
  valjak(a, b, r = .05, m = 'jastuk') { a = v3(a); b = v3(b); const d = b.clone().sub(a), L = d.length(), e = Math.min(.014, r * .4), p = [[.008, 0]]; for (let i = 0; i <= 3; i++) { const q = i / 3 * Math.PI / 2; p.push([r - e + e * Math.sin(q), e * (1 - Math.cos(q))]); } const z = p.map(([x, y]) => [x, L - y]).reverse(); return this.obrt(m, a, d, [...p, ...z], 28); }
  /** Cev kroz tačke (savijena ručka, opšav); zatvori = prsten. */
  creva(m, tacke, r = .014, zatvori = false, k = 10) {
    const T = tacke.map(v3), n = T.length, R = []; let u = null;
    for (let i = 0; i < n; i++) { const a = T[zatvori ? (i + n - 1) % n : Math.max(0, i - 1)], b = T[zatvori ? (i + 1) % n : Math.min(n - 1, i + 1)], d = b.clone().sub(a).normalize(); if (!u) u = new V3().crossVectors(d, Math.abs(d.y) > .9 ? new V3(1, 0, 0) : GORE).normalize(); u.addScaledVector(d, -u.dot(d)).normalize(); const w = new V3().crossVectors(d, u), q = (s) => krug(1, k).map(([x, y]) => { const nn = u.clone().multiplyScalar(x).addScaledVector(w, y); return [T[i].clone().addScaledVector(nn, r * s), nn]; }); R.push(q(1)); }
    if (zatvori) R.push(R[0]); this.omotaj(m, R); if (!zatvori) { const d0 = T[0].clone().sub(T[1]).normalize(), d1 = T[n - 1].clone().sub(T[n - 2]).normalize(); this.poklopac(m, R[0].map((q) => q[0]), d0, true); this.poklopac(m, R[n - 1].map((q) => q[0]), d1); } return this;
  }
  /** Glatka krivina kroz date tačke, pa cev po njoj. */
  savijena(m, tacke, r = .014, delova = 24, k = 10) { return this.creva(m, new THREE.CatmullRomCurve3(tacke.map(v3), false, 'centripetal').getPoints(delova), r, false, k); }

  /* ---------- gotovi delovi teretane ---------- */
  /** Gumirana ručka na šipci, sa metalnim prstenom na oba kraja. */
  rucka(a, b, r = .0165) { a = v3(a); b = v3(b); const d = b.clone().sub(a).normalize(); this.sipka(a, b, r, 'guma', 18); for (const [p, s] of [[a, 1], [b, -1]]) this.obrt('hrom', p, d.clone().multiplyScalar(s), [[r * .3, -.004], [r + .003, -.004], [r + .004, .002], [r + .004, .008], [r + .002, .010]], 18); return this; }
  /** Ploča na šipci: sredina, osa, kilaža. Veličine kao gumirane ploče iz teretane. */
  ploca(c, os, kg) { const [R, w] = PLOCE[kg], h = w / 2, u = R * .30, k = R * .84; (this.diskovi ??= []).push({ c: v3(c).clone(), d: v3(os).clone().normalize(), R, a: -h, b: h }); return this.obrt('ploca', c, os, [[.026, -h], [u, -h], [u + .006, -h + .008], [k, -h + .008], [k + .008, -h], [R - .008, -h], [R - .002, -h + .004], [R, -h + .010], [R, h - .010], [R - .002, h - .004], [R - .008, h], [k + .008, h], [k, h - .008], [u + .006, h - .008], [u, h], [.026, h]], 48).obrt('oznaka', c, os, [[k - .010, -h + .0072], [k - .004, -h + .0072]], 48).obrt('oznaka', c, os, [[k - .004, h - .0072], [k - .010, h - .0072]], 48).obrt('hrom', c, os, [[.0252, -h - .001], [.036, -h - .001], [.038, -h + .003]], 24).obrt('hrom', c, os, [[.038, h - .003], [.036, h + .001], [.0252, h + .001]], 24); }
  /** Ploče jedna do druge od tačke c ka spolja; vraća gde se završavaju. */
  ploce(c, os, spisak) { const p = v3(c), d = v3(os).normalize(); for (const kg of spisak) { const w = PLOCE[kg][1]; p.addScaledVector(d, w / 2 + .001); this.ploca(p, d, kg); p.addScaledVector(d, w / 2); } return p; }
  /** Velika šipka: sredina c, pravac d; ploče na oba kraja. */
  velika(c, d = [1, 0, 0], ploce = [20], pola = .64, rukavac = .33) {
    c = v3(c); d = v3(d).normalize(); const t = (x) => c.clone().addScaledVector(d, x); this.sipka(t(-pola), t(pola), .0145, 'hrom', 18);
    for (const s of [1, -1]) { const e = d.clone().multiplyScalar(s); this.obrt('hrom', t(s * pola), e, [[.010, -.004], [.036, -.004], [.038, 0], [.038, .024], [.036, .028], [.025, .028], [.025, rukavac - .004], [.021, rukavac], [0, rukavac]], 28); const k = this.ploce(t(s * (pola + .029)), e, ploce); this.obrt('guma', k, e, [[.025, .001], [.040, .001], [.043, .005], [.043, .026], [.040, .030], [.025, .030]], 24); }
    return this;
  }
  /** EZ šipka: krivudava sredina, kraće ploče. */
  ez(c, ploce = [10], hvat = .19) { const [x, y, z] = v3(c).toArray(), T = [[.42, 0], [.30, 0], [.255, .018], [hvat + .05, .016], [hvat - .05, -.016], [.09, -.018], [.05, 0], [0, 0]]; const L = [...T.map(([a, b]) => [x + a, y + b, z]), ...T.slice(0, -1).reverse().map(([a, b]) => [x - a, y + b, z])]; this.savijena('hrom', L, .0135, 72, 14); for (const s of [1, -1]) { this.obrt('hrom', [x + s * .42, y, z], [s, 0, 0], [[.010, -.004], [.034, -.004], [.036, 0], [.036, .020], [.025, .024], [.025, .180], [.021, .184], [0, .184]], 26); const k = this.ploce([x + s * .446, y, z], [s, 0, 0], ploce); this.obrt('guma', k, [s, 0, 0], [[.025, .001], [.038, .001], [.041, .005], [.041, .022], [.038, .026], [.025, .026]], 22); } return this; }
  /** Okrugla gumirana bučica, veličina prema kilaži. */
  bucica(c, os, kg = 15) { const d = v3(os).normalize(), R = .034 + .0155 * Math.sqrt(kg / 2.5) * .92, w = .028 + .0125 * Math.sqrt(kg), u = .066; c = v3(c); this.sipka(c.clone().addScaledVector(d, -u - .01), c.clone().addScaledVector(d, u + .01), .0150, 'hrom', 16);
    for (const s of [1, -1]) { const e = d.clone().multiplyScalar(s), p = c.clone().addScaledVector(e, u); (this.diskovi ??= []).push({ c: p, d: e, R, a: 0, b: w }); this.obrt('ploca', p, e, [[.014, 0], [R * .62, 0], [R - .010, .004], [R - .003, .009], [R, .016], [R, w - .016], [R - .003, w - .009], [R - .010, w - .003], [R * .70, w], [R * .66, w - .003], [0, w - .003]], 32).obrt('oznaka', p, e, [[R * .52, w - .0024], [R * .46, w - .0024]], 32); } return this; }
  /** Točkić preko kog ide sajla. */
  kotur(c, os, R = .055) { return this.obrt('guma', c, os, [[.008, -.012], [R * .5, -.012], [R * .55, -.008], [R * .84, -.008], [R, -.012], [R, -.009], [R - .007, 0], [R, .009], [R, .012], [R * .84, .008], [R * .55, .008], [R * .5, .012], [.008, .012]], 32).obrt('hrom', c, os, [[0, -.020], [.010, -.020], [.012, -.018], [.012, .018], [.010, .020], [0, .020]], 16); }
  /** Stubić tegova: vraća deo koji se diže. c = sredina poda stubića, broj ploča ukupno i koliko ih ide gore. */
  slog(c, { n = 14, gore = 7, w = .30, d = .115, t = .028 } = {}) {
    const [x, y, z] = v3(c).toArray(), red = (G, i) => G.izvuci('teg', [x, y + i * (t + .003), z], [x, y + i * (t + .003) + t, z], zaobljen(w, d, .010, 2), .003);
    for (let i = 0; i < n - gore; i++) red(this, i); const D = this.deo(); for (let i = n - gore; i < n; i++) red(D, i); const vr = y + n * (t + .003); D.sipka([x, vr - .01, z], [x, vr + .10, z], .010, 'hrom'); D.cev([x, vr, z], [x, vr + .02, z], .07, .05, 'ram'); D.sipka([x + .02, y + (n - gore) * (t + .003) + t / 2, z + d / 2], [x + .02, y + (n - gore) * (t + .003) + t / 2, z + d / 2 + .035], .006, 'oznaka'); // klin
    for (const s of [-1, 1]) this.sipka([x + s * w * .36, y - .03, z], [x + s * w * .36, y + 1.35, z], .009, 'hrom', 12); D.vrh = new V3(x, vr + .10, z); return D;
  }
  /** Sajla kroz tačke; `put([...])` je svaki put zategne iznova. */
  sajla(n, r = .0032, boja = 'sajla') { const g = new THREE.BufferGeometry(), K = 6, P = new Float32Array((n - 1) * 2 * K * 3), N = new Float32Array(P.length), I = []; for (let a = 0; a < n - 1; a++) for (let j = 0; j < K; j++) { const o = a * 2 * K, k = (j + 1) % K; I.push(o + j, o + k, o + K + k, o + j, o + K + k, o + K + j); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, this.mat[boja]); m.castShadow = true; m.frustumCulled = false; this.g.add(m); this.sajle.push(g);
    return { put(T) { T = T.map(v3); let pre = null; const Ok = T.map((p, i) => { const d = (T[i + 1] || p).clone().sub(T[i - 1] || p); if (d.lengthSq() < 1e-10) d.copy(GORE); d.normalize(); const x = pre ? pre.clone().addScaledVector(d, -pre.dot(d)) : new V3(); if (x.lengthSq() < 1e-4) x.setFromMatrixColumn(osa(d), 0); pre = x.normalize(); return [pre, new V3().crossVectors(d, pre)]; }); for (let a = 0; a < n - 1; a++) { const i0 = Math.min(a, T.length - 1), i1 = Math.min(a + 1, T.length - 1); krug(1, K).forEach(([x, y], j) => { for (const [e, p, o] of [[0, T[i0], Ok[i0]], [1, T[i1], Ok[i1]]]) { const q = o[0].clone().multiplyScalar(x).addScaledVector(o[1], y); const i = ((a * 2 + e) * K + j) * 3; P[i] = p.x + q.x * r; P[i + 1] = p.y + q.y * r; P[i + 2] = p.z + q.z * r; N[i] = q.x; N[i + 1] = q.y; N[i + 2] = q.z; } }); } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; } }; }
  /** Karabiner između sajle i ručke. */
  karabiner(p) { p = v3(p); const T = [[0, .040], [.010, .034], [.012, .015], [.008, 0], [0, -.004], [-.008, 0], [-.012, .015], [-.010, .034]].map(([a, b]) => [p.x + a, p.y + b, p.z]); return this.creva('hrom', T, .0032, true, 6); }
  /** Gumene stope rama. */
  stope(tacke, r = .035) { for (const [x, z] of tacke) this.obrt('guma', [x, 0, z], [0, 1, 0], [[r, 0], [r, .012], [r - .006, .018], [.01, .018]], 20); return this; }

  gotovo() { for (const [m, Z] of Object.entries(this.po)) { const e = new THREE.Mesh(Z.geo(), this.mat[m]); e.castShadow = m !== 'opsav' && m !== 'oznaka'; e.receiveShadow = true; this.g.add(e); } this.po = {}; this.delovi.forEach((d) => d.gotovo()); return this; }
  otpusti() { this.g.traverse((o) => o.geometry?.dispose()); }
}
export const PLOCE = { 25: [.225, .054], 20: [.225, .044], 15: [.200, .040], 10: [.165, .034], 5: [.125, .028], 2.5: [.100, .021], 1.25: [.080, .017] };
/** Ploče za jednu stranu, od najteže; koliko stane do zadate kilaže. */
export const slozi = (kg, ima = [25, 20, 15, 10, 5, 2.5, 1.25]) => { const o = []; for (const p of [...ima].sort((a, b) => b - a)) while (kg >= p - 1e-6 && o.length < 5) { o.push(p); kg -= p; } return o; };

/** Materijali: grafit, hrom, guma i tapacirung u boji terena. */
export function materijali({ teren = '#2457a6' } = {}) {
  const M = (o) => new THREE.MeshPhysicalMaterial(o), t = new THREE.Color(teren), j = t.clone().lerp(new THREE.Color('#0b0f18'), .42);
  return { ram: M({ color: '#59616f', roughness: .46, metalness: .35, clearcoat: .35, clearcoatRoughness: .35 }), poluga: M({ color: '#a9b0bc', roughness: .38, metalness: .55, clearcoat: .3, clearcoatRoughness: .3 }), hrom: M({ color: '#d3d8df', roughness: .20, metalness: 1, envMapIntensity: 1.35 }), guma: M({ color: '#17191f', roughness: .82 }), jastuk: M({ color: j, roughness: .58, sheen: .25, sheenRoughness: .5, sheenColor: t.clone().lerp(new THREE.Color('#fff'), .4) }), opsav: M({ color: t.clone().lerp(new THREE.Color('#ffffff'), .30), roughness: .6 }), ploca: M({ color: '#23262d', roughness: .70, side: THREE.DoubleSide }), oznaka: M({ color: '#e9ebe6', roughness: .5, side: THREE.DoubleSide }), teg: M({ color: '#2b2f38', roughness: .5, metalness: .4 }), sajla: M({ color: '#1a1d24', roughness: .4, metalness: .4 }), lopta: M({ color: t.clone().lerp(new THREE.Color('#dfe6f2'), .45), roughness: .42, clearcoat: .25, clearcoatRoughness: .4 }) };
}
