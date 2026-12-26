// Živa odeća: majica i šorts se računaju u svakoj slici, kao u igrama. Svako teme ima svoje mesto na telu (kosti) i sme da se odmakne od njega najviše `dalje` metara, a u telo najviše `unutra`.
// Tkanina je u metrima sveta, pa trk, okret i zamah sami daju zalet, kašnjenje i nabore; ivice pamte dužinu iz mirnog stajanja.
import * as THREE from './three/three.module.js';

const st = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, G = 9.81, KORAK = 1 / 120;
const mirna = new THREE.Bone(), MIRNI = () => new THREE.Skeleton([mirna], [new THREE.Matrix4()]);
/** Koliko teme sme od svog mesta na telu (m), po visini i strani u mirnom položaju. */
const DALJE = {
  majica: (x, y) => .006 * st(1.44, 1.38, y) + .028 * st(1.36, 1.12, y) + .018 * st(1.10, .90, y),
  rukavi: (x, y) => .001 + .026 * st(.20, .36, Math.hypot(Math.abs(x), (1.45 - y) * .6)),
  sorc: (x, y) => .002 + .045 * st(.90, .60, y),
};

/** `delovi`: [{ ime, mesh, kroj }]; spajaju se po mestu temena, pa šav između rukava i majice nikad ne pukne. */
export function zivaTkanina(delovi, skelet, osaRuke) {
  const mapa = new Map(), n = [], poc = []; let N = 0;
  for (const d of delovi) { const P = d.osnova = d.kroj.osnova(), P0 = d.mesh.geometry.attributes.position.array, m = P.length / 3, u = d.u = new Uint32Array(m), Z = d.kroj.u.mirno; for (let i = 0; i < m; i++) { const k = `${Z[i * 3].toFixed(4)},${Z[i * 3 + 1].toFixed(4)},${Z[i * 3 + 2].toFixed(4)}`; let j = mapa.get(k); if (j === undefined) { mapa.set(k, j = N++); poc.push([d, i]); } u[i] = j; } }
  const B = new Float64Array(N * 3), si = new Uint16Array(N * 4), sw = new Float64Array(N * 4), dalje = new Float64Array(N), unutra = new Float64Array(N);
  poc.forEach(([d, i], j) => { const g = d.mesh.geometry.attributes; for (let a = 0; a < 3; a++) B[j * 3 + a] = d.osnova[i * 3 + a]; let z = 0; for (let a = 0; a < 4; a++) { si[j * 4 + a] = g.skinIndex.array[i * 4 + a] * 16; z += sw[j * 4 + a] = g.skinWeight.array[i * 4 + a]; } for (let a = 0; a < 4; a++) sw[j * 4 + a] /= z; const x = Math.abs(B[j * 3]), y = B[j * 3 + 1], pazuh = d.ime === 'sorc' ? 0 : st(.085, .035, Math.hypot(x - .185, y - 1.345)); dalje[j] = DALJE[d.ime](x, y) + .016 * pazuh; unutra[j] = Math.min(.004, dalje[j] * .12) + .003 * pazuh; }); // u pazuhu se tkanina slobodno presavije, inače se kad je ruka gore iskrza
  // trouglovi i ivice preko svih delova
  const T = [], iv = new Map(); for (const d of delovi) { const I = d.mesh.geometry.index.array; for (let i = 0; i < I.length; i += 3) { const t = [d.u[I[i]], d.u[I[i + 1]], d.u[I[i + 2]]]; if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; T.push(...t); for (let a = 0; a < 3; a++) { const x = Math.min(t[a], t[(a + 1) % 3]), y = Math.max(t[a], t[(a + 1) % 3]), k = x * 65536 + y, o = t[(a + 2) % 3]; if (iv.has(k)) iv.get(k).push(o); else iv.set(k, [x, y, o]); } } }
  const tr = new Uint32Array(T), E = [], raz = (a, b) => Math.hypot(B[a * 3] - B[b * 3], B[a * 3 + 1] - B[b * 3 + 1], B[a * 3 + 2] - B[b * 3 + 2]);
  for (const [x, y, o, p] of iv.values()) { E.push([x, y, raz(x, y), .95, .30]); if (p !== undefined && o !== p) E.push([o, p, raz(o, p), .20, .10]); } // ivica: skoro se ne rasteže, lako se nabira; preko ivice: savijanje
  E.sort((a, b) => b[3] - a[3]); const IV = E.findIndex((e) => e[3] < .5); // savijanje (posle IV) ide samo u prvom prolazu
  const e0 = Uint32Array.from(E, (e) => e[0] * 3), e1 = Uint32Array.from(E, (e) => e[1] * 3), L = Float64Array.from(E, (e) => e[2]), kr = Float64Array.from(E, (e) => e[3] * .5), ks = Float64Array.from(E, (e) => e[4] * .5), M = E.length;
  // susedi za glačanje: unutrašnje teme gleda sve oko sebe, a teme na rubu samo svoj rub, pa porub ostane ravna linija
  const sus = Array.from({ length: N }, () => []), rub = Array.from({ length: N }, () => []); for (const [x, y, , p] of iv.values()) { sus[x].push(y); sus[y].push(x); if (p === undefined) { rub[x].push(y); rub[y].push(x); } }
  const s0 = new Uint32Array(N + 1), sN = []; for (let j = 0; j < N; j++) { for (const q of rub[j].length > 1 ? rub[j] : sus[j]) sN.push(q * 3); s0[j + 1] = sN.length; } const sn = Uint32Array.from(sN);
  const glacaj = (A, R, k) => { for (let j = 0, i = 0; j < N; j++, i += 3) { let x = 0, y = 0, z = 0; const a = s0[j], b = s0[j + 1]; for (let q = a; q < b; q++) { const o = sn[q]; x += A[o]; y += A[o + 1]; z += A[o + 2]; } const m = k / (b - a || 1), c = 1 - k; R[i] = A[i] * c + x * m; R[i + 1] = A[i + 1] * c + y * m; R[i + 2] = A[i + 2] * c + z * m; } };
  const Y = new Float64Array(N * 3), Y2 = new Float64Array(N * 3); // korak napred i korak nazad (Taubin): sitni prelomi nestanu, a obim ostane isti
  const n0 = new Float64Array(N * 3), C = new Float64Array(N * 3), CP = new Float64Array(N * 3), CN = new Float64Array(N * 3), X = new Float64Array(N * 3), XP = new Float64Array(N * 3), T_ = new Float64Array(N * 3), nor = new Float64Array(N * 3);
  const normale = (P, R) => { R.fill(0); for (let i = 0; i < tr.length; i += 3) { const a = tr[i] * 3, b = tr[i + 1] * 3, c = tr[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; R[a] += x; R[a + 1] += y; R[a + 2] += z; R[b] += x; R[b + 1] += y; R[b + 2] += z; R[c] += x; R[c + 1] += y; R[c + 2] += z; } for (let i = 0; i < R.length; i += 3) { const l = 1 / (Math.sqrt(R[i] ** 2 + R[i + 1] ** 2 + R[i + 2] ** 2) || 1); R[i] *= l; R[i + 1] *= l; R[i + 2] *= l; } };
  normale(B, n0);
  // svaki deo dobije geometriju u svetu: ista šara i trouglovi, samo mesto i normala stižu odavde
  for (const d of delovi) { const g0 = d.mesh.geometry, g = d.g = new THREE.BufferGeometry(), m = d.u.length; for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(m * 3), 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(m * 4), 4)); const w = new Uint8Array(m * 4); for (let i = 0; i < m; i++) w[i * 4] = 255; g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); d.kosti = MIRNI(); d.g0 = g0; }
  let krenulo = false, ostatak = 0;
  // Rukav klizi po ruci: kad se nadlaktica zavrti oko svoje ose, tkanina se okrene samo trećinu toga, inače se u ramenu uvrne kao krpa.
  const K = new Float32Array(skelet.bones.length * 16), ruke = ['l', 'r'].map((s) => { const i = skelet.bones.findIndex((b) => b.name === 'upperarm_' + s); return { i, b: skelet.bones[i], o: osaRuke[s].clone().normalize() }; }), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), m0 = new THREE.Matrix4(), JED = new THREE.Vector3(1, 1, 1);
  const kosti = () => { K.set(skelet.boneMatrices.subarray(0, K.length)); for (const { i, b, o } of ruke) { const q = b.quaternion, u = 2 * Math.atan2(q.x * o.x + q.y * o.y + q.z * o.z, q.w), v = u > Math.PI ? u - 2 * Math.PI : u < -Math.PI ? u + 2 * Math.PI : u; q0.setFromAxisAngle(o, -v * .68); q1.copy(q).multiply(q0); m0.compose(b.position, q1, JED).premultiply(b.parent.matrixWorld).multiply(skelet.boneInverses[i]).toArray(K, i * 16); } };
  const cilj = () => { kosti(); // gde bi tkanina bila da je zalepljena za telo
    for (let i = 0, j = 0; i < N * 3; i += 3, j += 4) { let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, k = 0, p = 0, q = 0, r = 0; for (let s = 0; s < 4; s++) { const w = sw[j + s]; if (!w) continue; const o = si[j + s]; a += w * K[o]; b += w * K[o + 1]; c += w * K[o + 2]; d += w * K[o + 4]; e += w * K[o + 5]; f += w * K[o + 6]; g += w * K[o + 8]; h += w * K[o + 9]; k += w * K[o + 10]; p += w * K[o + 12]; q += w * K[o + 13]; r += w * K[o + 14]; }
      const x = B[i], y = B[i + 1], z = B[i + 2], u = n0[i], v = n0[i + 1], w = n0[i + 2]; C[i] = a * x + d * y + g * z + p; C[i + 1] = b * x + e * y + h * z + q; C[i + 2] = c * x + f * y + k * z + r; let nx = a * u + d * v + g * w, ny = b * u + e * v + h * w, nz = c * u + f * v + k * w; const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); CN[i] = nx * l; CN[i + 1] = ny * l; CN[i + 2] = nz * l; }
  };
  const ivicna = Uint32Array.from([...rub.keys()].filter((j) => rub[j].length > 1)), D1 = new Float64Array(N * 3), D2 = new Float64Array(N * 3);
  const peglaj = (A) => { glacaj(A, Y2, .55); glacaj(Y2, Y, -.57); glacaj(Y, Y2, .55); glacaj(Y2, Y, -.57); glacaj(Y, Y2, .55); glacaj(Y2, Y, -.50); };
  const izgladi = () => { // na rubu se gladi odstojanje od tela, pa porub bude ravan
    peglaj(X); normale(Y, nor); for (let i = 0, j = 0; j < N; i += 3, j++) { const k = klizi[j]; if (k === 1) continue; const a = nor[i], b = nor[i + 1], c = nor[i + 2], x = Y[i] - X[i], y = Y[i + 1] - X[i + 1], z = Y[i + 2] - X[i + 2], h = (x * a + y * b + z * c) * (1 - k); Y[i] = X[i] + a * h + x * k; Y[i + 1] = X[i + 1] + b * h + y * k; Y[i + 2] = X[i + 2] + c * h + z * k; }
    for (const j of ivicna) for (let a = j * 3; a < j * 3 + 3; a++) D1[a] = X[a] - C[a];
    for (let k = 0; k < 4; k++) { for (const j of ivicna) { const n = s0[j + 1] - s0[j]; for (let a = 0; a < 3; a++) { let z = 0; for (let q = s0[j]; q < s0[j + 1]; q++) z += D1[sn[q] + a]; D2[j * 3 + a] = .4 * D1[j * 3 + a] + .6 * z / n; } } for (const j of ivicna) for (let a = j * 3; a < j * 3 + 3; a++) D1[a] = D2[a]; }
    for (const j of ivicna) for (let a = j * 3; a < j * 3 + 3; a++) Y[a] = C[a] + D1[a]; normale(Y, nor);
  };
  // Na trupu teme sme da klizi po tkanini (inače se pregib na stomaku izlomi), pa i šara prolazi isto glačanje. Kod šavova i traka ne klizi, da ostanu prave.
  const klizi = new Float64Array(N); poc.forEach(([d], j) => { klizi[j] = d.ime === 'majica' && rub[j].length < 2 ? st(1.36, 1.27, B[j * 3 + 1]) : 0; });
  { const Z = new Float64Array(N * 3), m = delovi.find((d) => d.ime === 'majica'), a = m?.g.attributes.mir; if (a) { for (const d of [...delovi].reverse()) { const c = d.g.attributes.mir; if (c) d.u.forEach((j, i) => { for (let q = 0; q < 3; q++) Z[j * 3 + q] = c.getComponent(i, q); }); } peglaj(Z); const b = new Float32Array(m.u.length * 3); m.u.forEach((j, i) => { for (let q = 0; q < 3; q++) b[i * 3 + q] = Z[j * 3 + q] + (Y[j * 3 + q] - Z[j * 3 + q]) * klizi[j]; }); m.g.setAttribute('mir', new THREE.BufferAttribute(b, 3)); } }
  const upisi = () => { izgladi(); for (const d of delovi) { const P = d.g.attributes.position, R = d.g.attributes.normal, a = P.array, b = R.array, u = d.u; for (let i = 0; i < u.length; i++) { const j = u[i] * 3, o = i * 3; a[o] = Y[j]; a[o + 1] = Y[j + 1]; a[o + 2] = Y[j + 2]; b[o] = nor[j]; b[o + 1] = nor[j + 1]; b[o + 2] = nor[j + 2]; } P.needsUpdate = R.needsUpdate = true; } };
  return {
    N, M,
    /** Živa tkanina na liku; ugašena: obična odeća, koju postavlja postavi(). Menja se samo šta se crta, pa je besplatno. */
    upali(da) { for (const d of delovi) { d.mesh.geometry = da ? d.g : d.g0; d.mesh.skeleton = da ? d.kosti : skelet; } },
    /** Posle postavi(): `dt` sekundi vremena scene (usporen snimak daje manje). dt = 0 ili veliki skok: tkanina krene ispočetka uz telo. */
    korak(dt) {
      CP.set(C); skelet.update(); cilj(); this.upali(true); let skok = 0; if (krenulo) for (let i = 0; i < N * 3; i += 300) skok = Math.max(skok, Math.abs(C[i] - CP[i]), Math.abs(C[i + 2] - CP[i + 2]));
      if (!krenulo || dt <= 0 || dt > .2 || skok > .6) { X.set(C); XP.set(C); krenulo = true; ostatak = 0; for (let k = 0; k < 14; k++) kor(1, 1); upisi(); return; }
      ostatak += dt; const n = Math.min(6, Math.floor(ostatak / KORAK + 1e-6)); ostatak -= n * KORAK; if (ostatak > KORAK) ostatak = 0; for (let k = 1; k <= n; k++) kor(k / n, n); upisi();
    },
    ugasi() { this.upali(false); for (const d of delovi) { d.g.dispose(); d.kosti.dispose(); } },
  };
  function kor(u) { // jedan mali korak; telo je na delu puta `u` između dve slike
    const g = G * KORAK * KORAK, n3 = N * 3, c0 = 1 - u;
    for (let i = 0; i < n3; i++) { const x = X[i], v = (x - XP[i]) * .965; XP[i] = x; const y = x + v - (i % 3 === 1 ? g : 0), c = CP[i] * c0 + C[i] * u; T_[i] = c; X[i] = y + (c - y) * .035; }
    for (let it = 0; it < 2; it++) {
      for (let k = 0, kraj = it ? IV : M; k < kraj; k++) { const a = e0[k], b = e1[k], x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], l = Math.sqrt(x * x + y * y + z * z) + 1e-9, r = l - L[k], s = r * (r > 0 ? kr[k] : ks[k]) / l, p = x * s, q = y * s, w = z * s; X[a] += p; X[a + 1] += q; X[a + 2] += w; X[b] -= p; X[b + 1] -= q; X[b + 2] -= w; }
      for (let i = 0, j = 0; j < N; i += 3, j++) { const c = T_[i], d = T_[i + 1], e = T_[i + 2], nx = CN[i], ny = CN[i + 1], nz = CN[i + 2], m = dalje[j], un = -unutra[j]; let x = X[i] - c, y = X[i + 1] - d, z = X[i + 2] - e; const h = x * nx + y * ny + z * nz; if (h < un) { const q = un - h; x += nx * q; y += ny * q; z += nz * q; } const l = x * x + y * y + z * z; if (l > m * m) { const q = m / Math.sqrt(l); x *= q; y *= q; z *= q; } X[i] = c + x; X[i + 1] = d + y; X[i + 2] = e + z; }
    }
  }
}
