// Lik pokazuje vežbu na pravoj spravi. Pokret se jednom izračuna iz opisa vežbe (vezbe-opis.js): šake nalaze ručku, zglob ostaje prav,
// lopatice prate ruku. Posle toga se samo pušta: nema računanja u svakoj slici.
import * as THREE from './three/three.module.js';
import { SJAJ, VEZBE_PUT, napravi, podSvetlima, poza, studio, ucitajOdelo, ucitajVezbu, uzmi, zaboraviVezbu } from './lik3d.js';
import { Gradnja, materijali } from './sprave.js';
import { VEZBE3D } from './vezbe-opis.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, D = Math.PI / 180, v3 = (a) => new V3(a[0], a[1], a[2]);
const ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const UZORAKA = 24; // poza po ponavljanju; između njih se prelazi pravo
const SIPKA = { osa: [0, .1514, .9559], c: [.0371, .0754, -.0092] }; // osa i sredina šipke u šaci: dlan, prsti, kažiprst (alati/lik-3d/h2_sipka.py)
export const slug = (ime) => ime.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'dj').replace(/[^a-z0-9]+/g, '-'); // isto kao u vezbe.js
for (const [ime, V] of Object.entries(VEZBE3D)) V.f = slug(ime);

/** Izračuna ceo pokret: položaj svake kosti u 25 trenutaka od početka (0) do kraja (1) ponavljanja. */
export function snimiPokret(lik, V, N = UZORAKA) {
  const S = {}, uz = [], ime = lik.kosti.map((b) => b.name), T = { tacka: lik.tacka, mesto: lik.mesto, smer: lik.smer };
  for (const s of ['l', 'r']) { const o = lik.sake[s], sl = (a) => o.dl.clone().multiplyScalar(a[0]).addScaledVector(o.pr, a[1]).addScaledVector(o.zg, a[2]); S[s] = { osa: sl(SIPKA.osa).normalize(), c: sl(SIPKA.c), o }; }
  const ogledalo = (h) => (h ? { ...h, h: h.h && [-h.h[0], h.h[1], h.h[2]], w: h.w && [-h.w[0], h.w[1], h.w[2]], ...Object.fromEntries(['a', 'e', 'd', 'n', 'g', 'f'].filter((k) => h[k]).map((k) => [k, [-h[k][0], h[k][1], h[k][2]]])) } : h);
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = { k: [0, 0, 0], kR: [0, 0, 0], l1: [0, 0, 0], l2: [0, 0, 0], gr: [0, 0, 0], vr: [0, 0, 0], gl: [0, 0, 0], rR: [0, 4, 0], rL: [0, -4, 0], dR: [-.3, .92, .1], dRe: [-.5, -.1, -1], dRo: [0, -.6, .8], dRn: [1, 0, 0], dL: [.3, .92, .1], dLe: [.5, -.1, -1], dLd: [0, -1, .1], dLn: [-1, 0, 0],
      nR: [-.13, .096, .01], nRk: [-.12, 0, 1], nRy: [-12, 0, 0], nL: [.13, .096, .01], nLk: [.12, 0, 1], nLy: [12, 0, 0], pD: [1, 0, 0], pL: [1, 0, 0], iz: [0, 0, 0], oc: [0, 0, 0], t: {}, ...V.telo(u) };
    lik.postavi(p, true); if (V.noge) { Object.assign(p, V.noge(u, T)); lik.postavi(p, true); }
    const H = {}, lop = V.lop ? V.lop(u) : [0, 0], pam = {};
    for (let k = 0; k < 4; k++) { // rame, lakat i šaka zavise jedno od drugog, pa se smire u nekoliko koraka
      const h0 = V.hvat(u, T); H.l = h0.l; H.r = h0.r || ogledalo(h0.l);
      for (const s of ['l', 'r']) { const h = H[s], z = s === 'l' ? 1 : -1, K = s.toUpperCase(), { osa, c, o } = S[s], ra = lik.mesto('upperarm_' + s), pol = v3(h.g || h.e || [.5 * z, -.6, -.6]); let W, R;
        if (h.g) { const g = v3(h.g).normalize(), f = v3(h.f).normalize(), A = v3(h.a); A.addScaledVector(f, -.75 * A.dot(f)).normalize(); W = ra.clone().addScaledVector(g, o.go.length()).addScaledVector(f, o.po.length()); R = lik.uKvat(osa, o.pr, A, f).premultiply(new Q4().setFromAxisAngle(A, -o.sg * (h.z || 0) * D)); } // zadati smerovi nadlaktice i podlaktice: ručka ide za šakom
        else if (h.w) { W = v3(h.w); R = lik.uKvat(o.pr, o.dl, v3(h.d), v3(h.n)); } // otvorena šaka ili oslonac: zadat ručni zglob
        else { const A = v3(h.a).normalize(), H_ = v3(h.h); let f = pam[s] || H_.clone().sub(ra).normalize(); for (let j = 0; j < 4; j++) { R = lik.uKvat(osa, o.pr, A, f).premultiply(new Q4().setFromAxisAngle(A, -o.sg * (h.z || 0) * D)); W = H_.clone().sub(c.clone().applyQuaternion(R)); f = lik.dveKosti(ra, o.go, o.po, W, pol)[1]; } pam[s] = f; }
        { const d = W.clone().sub(ra), mx = .9955 * (o.go.length() + o.po.length()); if (d.length() > mx) W = ra.clone().addScaledVector(d.normalize(), mx); } /* ispružen lakat, ali nikad zaključan */ const [g] = lik.dveKosti(ra, o.go, o.po, W, pol), gk = g.clone().applyQuaternion(lik.kost.spine_03.getWorldQuaternion(new Q4()).invert()), dig = Math.asin(Math.min(1, Math.max(-1, gk.y))) / D, lo = h.lop || lop, gore = 27 * ss(-20, 85, dig) + lo[0], nap = 13 * Math.max(0, gk.z) * (1 - ss(35, 80, dig)) - 9 * Math.max(0, -gk.z) + lo[1];
        p['d' + K] = W.toArray(); p['d' + K + 'e'] = pol.toArray(); const n = o.dl.clone().applyQuaternion(R); p[`d${K}n`] = n.toArray(); if (s === 'l') p.dLd = o.pr.clone().applyQuaternion(R).toArray(); else p.dRo = lik.osaReketa.clone().applyQuaternion(R).toArray(); p['r' + K] = [0, -z * nap, z * gore]; p[s === 'l' ? 'pL' : 'pD'] = [h.p ?? (h.w ? 0 : 1), 0, 0]; H[s].R = R; H[s].W = W; }
      lik.postavi(p, true); lik.grupa.updateMatrixWorld(true); }
    const drz = {}; for (const s of ['l', 'r']) { const q = lik.kost['hand_' + s].getWorldQuaternion(new Q4()); drz[s] = lik.mesto('hand_' + s).add(S[s].c.clone().applyQuaternion(q)); drz[s + 'a'] = S[s].osa.clone().applyQuaternion(q); }
    uz.push({ p, H, drz, q: lik.kosti.map((b) => b.quaternion.clone()), k: lik.kost.pelvis.position.clone(), jos: V.jos?.(u, T) });
  }
  const mrda = ime.map((_, j) => j).filter((j) => uz.some((x) => Math.abs(x.q[j].dot(uz[0].q[j])) < 1 - 1e-7)); for (const j of mrda) for (let i = 1; i <= N; i++) if (uz[i].q[j].dot(uz[i - 1].q[j]) < 0) uz[i].q[j].set(-uz[i].q[j].x, -uz[i].q[j].y, -uz[i].q[j].z, -uz[i].q[j].w);
  return { uz, N, mrda, ime };
}
/** Postavi kosti u trenutak u (0–1) snimljenog pokreta i vrati položaj ručki za spravu. */
export function pusti(lik, P, u) {
  const x = Math.min(P.N - 1e-6, Math.max(0, u * P.N)), i = Math.floor(x), f = x - i, a = P.uz[i], b = P.uz[i + 1]; for (const j of P.mrda) lik.kosti[j].quaternion.slerpQuaternions(a.q[j], b.q[j], f); lik.kost.pelvis.position.lerpVectors(a.k, b.k, f);
  return { u, l: a.drz.l.clone().lerp(b.drz.l, f), r: a.drz.r.clone().lerp(b.drz.r, f), la: a.drz.la.clone().lerp(b.drz.la, f), ra: a.drz.ra.clone().lerp(b.drz.ra, f), jos: a.jos && a.jos.map((v, k) => v3(v).lerp(v3(b.jos[k]), f)) };
}
/** Tri provere koje svaka vežba mora da prođe: šaka je na ručki, zglob nije prelomljen, ruka nije predugačka. */
export function provera(lik, V, P) {
  const o = { hvat: 0, zglob: 0, bocno: 0, lakat: 999 };
  P.uz.forEach((x) => { pusti(lik, P, P.uz.indexOf(x) / P.N); lik.grupa.updateMatrixWorld(true); for (const s of ['l', 'r']) { const h = x.H[s]; if (h.h) o.hvat = Math.max(o.hvat, x.drz[s].distanceTo(v3(h.h)) * 1000); const st = lik.sake[s], e = lik.mesto('lowerarm_' + s), w = lik.mesto('hand_' + s), f = w.clone().sub(e).normalize(), q = lik.kost['hand_' + s].getWorldQuaternion(new Q4()), pr = st.pr.clone().applyQuaternion(q), dl = st.dl.clone().applyQuaternion(q), zg = new V3().crossVectors(dl, pr); o.zglob = Math.max(o.zglob, Math.abs(Math.asin(Math.max(-1, Math.min(1, f.dot(dl)))) / D)); o.bocno = Math.max(o.bocno, Math.abs(Math.asin(Math.max(-1, Math.min(1, f.dot(zg)))) / D)); const g = e.clone().sub(lik.mesto('upperarm_' + s)).normalize(); o.lakat = Math.min(o.lakat, 180 - Math.acos(Math.max(-1, Math.min(1, g.dot(f)))) / D); } });
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(1)]));
}

/* ---------- mišići koji rade ---------- */
let mapa_ = null; // 14 grupa iz napredak.js, vrednost po temenu lakog modela (alati/lik-3d/misici.py)
export const ucitajMisice = () => (mapa_ ||= uzmi(new URL(VEZBE_PUT + 'misici.gz', import.meta.url).href).then((b) => { const n = new Uint32Array(b, 0, 1)[0], z = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); return { ime: z.misici, delovi: Object.fromEntries(z.delovi.map((d) => [d.ime, { n: d.n, m: new Uint8Array(b, 4 + n + d.o, d.n * z.misici.length * 2) }])) }; }).catch((e) => { mapa_ = null; throw e; }));
/** Oboji mišiće: prvi je glavni, ostali pomažu. */
export function oboji(lik, mapa, [glavni, ...pomocni] = []) {
  const red = (ime) => mapa.ime.indexOf(ime); for (const [ime, { n, m }] of Object.entries(mapa.delovi)) { const g = lik.del[ime]?.geometry; if (!g || g.attributes.position.count !== n) continue; const a = new Uint8Array(n * 4), k = red(glavni), M = mapa.ime.length; if (k >= 0) for (let i = 0; i < n; i++) { a[i * 4] = m[k * n + i]; a[i * 4 + 2] = m[(M + k) * n + i]; } for (const p of pomocni) { const q = red(p); if (q >= 0) for (let i = 0; i < n; i++) if (m[q * n + i] > a[i * 4 + 1]) { a[i * 4 + 1] = m[q * n + i]; a[i * 4 + 3] = m[(M + q) * n + i]; } } g.setAttribute('misic', new THREE.BufferAttribute(a, 4, true)); }
}

/** Tempo: gde je ponavljanje u sekundi t. Vraća { u, faza, napor }. */
export function ritam(V, t) {
  if (V.krug) { const x = ((t / V.krug) % 1 + 1) % 1; return { u: x, faza: V.fazaKruga?.(x) ?? 0, x, napor: .55 + .3 * Math.sin(2 * Math.PI * x * 2 - .6), lopta: .5 - .5 * Math.cos(4 * Math.PI * x), put: V.put?.(t / V.krug) }; } // hod i bicikl nemaju početak i kraj
  const [a, b, c, d] = V.tempo || [1.15, .35, 2.1, .4], T = a + b + c + d, s = ((t % T) + T) % T, me = (x) => .5 - .5 * Math.cos(Math.PI * x), obr = V.obrnuto; // obrnuto: teže je kad se vraća (čučanj, mrtvo, potisak odozgo)
  if (s < a) { const x = s / a; return { u: me(x), faza: 0, x, napor: obr ? .35 + .25 * x : .45 + .55 * Math.sin(Math.PI * Math.min(1, x * .75)) }; }
  if (s < a + b) return { u: 1, faza: 1, x: (s - a) / b, napor: obr ? .7 : .92 };
  if (s < a + b + c) { const x = (s - a - b) / c; return { u: 1 - me(x), faza: 2, x, napor: obr ? .45 + .55 * Math.sin(Math.PI * Math.min(1, x * .75)) : .60 - .25 * x }; }
  return { u: 0, faza: 3, x: (s - a - b - c) / d, napor: .32 };
}

/** Trenuci za koje je tkanina izračunata (alati/lik-3d/vezbe.py). */
export const trenuci = (V) => (V.krug ? [0, .125, .25, .375, .5, .625, .75, .875] : [0, .25, .5, .75, 1]);
const vlasnik = {}; // ko je poslednji otvorio vežbu: samo on briše njenu tkaninu, jer je dele svi prikazi iste vežbe
/** Sprema scenu jedne vežbe: spravu, lika i pokret. Koristi je i prikaz u aplikaciji i alat za slike. */
export async function scena(ime, { izgled, boje, kg = null, probno = false, jos = () => true }) {
  const V = VEZBE3D[ime], moj = vlasnik[V.f] = {}, d = await ucitajOdelo([izgled.odelo]), pustiTkaninu = () => { if (vlasnik[V.f] === moj) zaboravi(d, V.f); }; if (!probno) await ucitajVezbu(V.f).catch((e) => console.warn('vežba bez svoje tkanine:', V.f, e.message)); if (!jos()) { pustiTkaninu(); return null; } // u međuvremenu zatvorena ili zamenjena: ne pravi se ništa
  const lik = podSvetlima(SVETLO, () => napravi(d, { ...izgled, vezba: true })), mat = materijali(boje), G = new Gradnja(mat), P = snimiPokret(lik, V), prvi = pusti(lik, P, 0), s = V.sprava?.(G, { P, prvi, kraj: pusti(lik, P, 1), kg, tacka: lik.tacka, mesto: lik.mesto }) || {}; G.gotovo(); s.stavi?.(prvi);
  const U = trenuci(V), kl = (i) => `v|${V.f}|${i}`, t0 = kl(0) in d.geo.majica.userData.poze, n = U.length; // odeća je izračunata u nekoliko trenutaka; između njih se nabori mešaju
  if (t0) U.forEach((u, i) => { const o = lik.kroji.filter((k) => k.u.poze?.[kl(i)] && !k.u.nor?.[kl(i)]); if (!o.length) return; pusti(lik, P, u); lik.grupa.updateMatrixWorld(true); lik.skelet.update(); for (const k of o) k.normaleZa(kl(i), lik.skelet.boneMatrices); });
  const udeo = (u) => { if (!t0) return { stoji: 1 }; const x = V.krug ? (u % 1) * n : u * (n - 1), i = Math.min(n - (V.krug ? 1 : 2), Math.floor(x)), f = x - i; return { [kl(i)]: 1 - f, [kl((i + 1) % n)]: f }; };
  const kadar = (() => { const t = [], v = new V3(); for (let i = 0; i <= 8; i++) { pusti(lik, P, i / 8); lik.grupa.updateMatrixWorld(true); for (const k of ['hand_l', 'hand_r', 'ball_l', 'ball_r', 'lowerarm_l', 'lowerarm_r', 'calf_l', 'calf_r', 'pelvis', 'upperarm_l', 'upperarm_r']) t.push([lik.mesto(k), k[0] === 'h' ? .11 : .09]); t.push([lik.tacka('head', [0, 1.80, .02]), .10], [lik.tacka('ball_l', [.262, .015, .125]), .03], [lik.tacka('ball_r', [-.262, .015, .125]), .03]); }
    const b = { x: [9, -9], z: [9, -9] }; for (const [p, r] of t) for (const o of 'xz') { b[o][0] = Math.min(b[o][0], p[o] - r); b[o][1] = Math.max(b[o][1], p[o] + r); } return { cx: (b.x[0] + b.x[1]) / 2 * .6, cz: (b.z[0] + b.z[1]) / 2, tacke: [...t, [v3([0, 0, .25]), 0], [v3([0, 0, -.25]), 0]] }; })();
  const stavi = (u, lice = [0, .05, .05], oc = [0, 0, 0]) => { const q = pusti(lik, P, u); lik.lice(lice, oc); lik.oblikuj(udeo(u)); s.stavi?.(q); return q; };
  return { V, lik, G, P, stavi, s, mat, kadar, otpusti() { lik.otpusti(); G.otpusti(); Object.values(mat).forEach((m) => m.dispose()); pustiTkaninu(); } };
}
export const senka = (r) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, `rgba(0,0,0,${r})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); };
export { SJAJ, THREE, VEZBE3D, VEZBE_PUT, napravi, poza, studio };

/* ---------- prostor: podloga u boji terena, svetlo, kamera koja kruži ---------- */
const SVETLO = { svetla: [{ p: [-1.3, 2.0, 1.5], c: '#fff4e6', i: 2.7 }, { p: [1.8, .9, .7], c: '#dfe7f7', i: 1.25 }, { p: [.8, 1.5, -2.0], c: '#cfe0ff', i: 2.9 }], nebo: ['#fff1e0', '#bcd4ff', '#4a5468'] };
export const izgledProbe = { odelo: { majica: { kroj: 'bez', tip: 0, boja: '#4b5361', okov: '#e9e7e0' }, sorc: { boja: '#1d2230', pruga: '#3a4254' }, patike: { osn: '#f6f5f1', boja: '#c9ced8' }, carape: { boja: '#f1f0ec' }, sat: '#1b1e26' }, misici: { grudi: .45, ledja: .45, ramena: .45, ruke: .45, noge: .45 }, kosa: 0 };
export function postavka(platno, { w, h, dpr, cuvaj = false, teren = '#2457a6' }) {
  const st = studio(platno, { dpr, senke: 1024, cuvaj, svetlo: SVETLO }), { r, s, pod } = st, k = new THREE.PerspectiveCamera(24, w / h, .1, 40); r.setSize(w, h, false); s.environmentIntensity = .62; r.toneMappingExposure = 1.18; st.kadar(1.0, 1.75); st.sv[0].shadow.mapSize.set(1024, 1024);
  const boja = new THREE.Color(teren), ploca = new THREE.Mesh(new THREE.CircleGeometry(1.62, 96), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { b: { value: boja }, put: { value: -1 }, dno: { value: h * r.getPixelRatio() * .16 } }, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', // teren sa kredom, koji se gubi ka ivici
    fragmentShader: 'varying vec2 q; uniform vec3 b; uniform float put, dno; void main() { float d = length(q), w = fwidth(d) + 1e-4, y = put < 0. ? q.y + 1.02 : mod(q.y - put + .55, 1.1) - .55; float l = max(smoothstep(.026 + w, .026 - w, abs(q.x + 1.02)), smoothstep(.026 + w, .026 - w, abs(y))); vec3 c = mix(b * .92, vec3(.93, .95, .92), l * .85); gl_FragColor = vec4(c, smoothstep(1.62, .85, d) * .95 * smoothstep(0., dno, gl_FragCoord.y));\n#include <colorspace_fragment>\n }' })); ploca.rotation.x = -Math.PI / 2; ploca.position.y = -.001; ploca.renderOrder = -1; s.add(ploca); pod.position.y = .0005; pod.material.opacity = .46;
  /** Kadar iz svakog ugla: ceo pokret (tacke iz scena()) staje i po visini i po širini, pa se udaljenost ne menja dok se lik okreće. */
  const uklopi = ({ cx = 0, cz = 0, tacke }, nagib) => {
    const T = Math.tan(12 * D), n = nagib * D, q = new V3(); let R = 6, cy = 1; for (let i = 0; i < 6; i++) { let x = 0, y0 = 9, y1 = -9; for (let j = 0; j < 12; j++) { const a = j * 30 * D; for (const [p, r] of tacke) { q.set(p.x - cx, p.y - cy, p.z - cz); const nap = q.x * Math.sin(a) + q.z * Math.cos(a), d = R - (nap * Math.cos(n) + q.y * Math.sin(n)), v = q.y * Math.cos(n) - nap * Math.sin(n); x = Math.max(x, (Math.abs(q.x * Math.cos(a) - q.z * Math.sin(a)) + r * .8) / d); y0 = Math.min(y0, (v - r * .6) / d); y1 = Math.max(y1, (v + r) / d); } } cy += (y0 + y1) / 2 * R; R *= Math.max(x / k.aspect / .97, (y1 - y0) / 2 / .93) / T; } return { R, cy };
  };
  let kljuc = null, nadjen = null;
  const kamera = ({ ugao = 30, cx = 0, cy = 1, cz = 0, vis = 2.2, tacke = null, nagib = 7 }) => { k.aspect = w / h; let R = vis / 2 / Math.tan(12 * D); if (tacke) { if (kljuc !== tacke || nadjen.a !== k.aspect) { kljuc = tacke; nadjen = { a: k.aspect, ...uklopi({ cx, cz, tacke }, nagib) }; } ({ R, cy } = nadjen); } const a = ugao * D, n = nagib * D; k.position.set(cx + Math.sin(a) * Math.cos(n) * R, cy + Math.sin(n) * R, cz + Math.cos(a) * Math.cos(n) * R); k.lookAt(cx, cy, cz); k.updateProjectionMatrix(); };
  return { ...st, k, kamera, ploca, velicina(a, b) { w = a; h = b; r.setSize(w, h, false); ploca.material.uniforms.dno.value = h * r.getPixelRatio() * .16; } };
}
/** Koliko telo ulazi u jastuke (mm, treba 3–25), i u cevi rama i tegove (treba 0); za proveru svake vežbe. */
export function dodir(s) {
  const { lik, G } = s, o = {}, v = new V3(), q = new V3(), TELO = ['majica', 'sorc', 'noge', 'ruke', 'rame', 'patike', 'sake', 'glava'], losi = {}; let naj = 0;
  const svi = [], obidji = (g) => { svi.push(g); g.delovi.forEach(obidji); }; obidji(G);
  for (const u of [0, .5, 1]) { s.stavi(u); lik.grupa.updateMatrixWorld(true); G.g.updateMatrixWorld(true);
    const T = TELO.flatMap((ime) => { const m = lik.del[ime]; if (!m) return []; const n = m.geometry.attributes.position.count, k = n > 1500 ? 2 : 1, r = []; for (let i = 0; i < n; i += k) { m.getVertexPosition(i, v); r.push([ime, v.x, v.y, v.z]); } return r; });
    for (const g of svi) { const inv = g.g.matrixWorld.clone().invert();
      for (const J of g.jastuci || []) { let d = 9, ko = ''; for (const [ime, x, y, z] of T) { q.set(x, y, z).applyMatrix4(inv).sub(J.c); if (Math.abs(q.dot(J.x)) < J.w / 2 - .015 && Math.abs(q.dot(J.y)) < J.l / 2 - .015) { const h = q.dot(J.n); if (h > -.12 && h < d) { d = h; ko = ime; } } } (o[J.ime] ??= []).push(d < 9 ? `${Math.round(-d * 1000)} ${ko}` : '-'); }
      for (const C of g.cevi || []) for (const [ime, x, y, z] of T) { q.set(x, y, z).applyMatrix4(inv).sub(C.a); const t = q.dot(C.d); if (t < .01 || t > C.L - .01) continue; const a = Math.abs(q.dot(C.x)) - C.w / 2, b = Math.abs(q.dot(C.y)) - C.h / 2, d = Math.max(a, b); if (d < -.004) { const kl = `${ime}→${C.ime}`; losi[kl] = Math.max(losi[kl] || 0, Math.round(-d * 1000)); } }
      (g.diskovi || []).forEach((C, i) => { for (const [ime, x, y, z] of T) { q.set(x, y, z).applyMatrix4(inv).sub(C.c); const t = q.dot(C.d), d = Math.min(C.R - Math.sqrt(Math.max(0, q.lengthSq() - t * t)), t - C.a, C.b - t); if (d > .004 && ime !== 'sake') { const kl = `${ime}→teg${i}`; losi[kl] = Math.max(losi[kl] || 0, Math.round(d * 1000)); } } }); } }
  return { jastuci: o, ...(Object.keys(losi).length ? { KROZ: losi } : {}) };
}

/* ---------- živ prikaz u aplikaciji ---------- */
let stalno = null, ostrina = Math.min(2.25, globalThis.devicePixelRatio || 1); // platno, renderer i oštrina koju telefon stiže ostaju između dve vežbe, pa se sledeća otvori odmah; ako miruju minut, oslobode se
const ugasi = () => { if (!stalno) return; stalno.st.stari?.(); stalno.st.s.environment?.dispose(); stalno.st.r.dispose(); stalno.st.r.forceContextLoss(); stalno = null; };
/** Trenutak pokreta na slici koja čeka dok se prikaz ne učita; odatle živ prikaz i kreće. */
export const pocetak = (V) => (V.krug ? .25 : .5); // u hodu je to dubok korak, a ne stajanje
/**
 * Lik radi vežbu u `el` (u njemu je već slika). `na(r)` stiže u svakoj slici: { u, faza, napor }. Vraća { pauza(da), radi, otpusti() } ili null ako je prozor u međuvremenu zatvoren.
 */
export async function prikazi(el, ime, { izgled, teren, kg = null, misici = [], mirno = false, na = () => {}, jos = () => el.isConnected }) {
  const [s, mapa] = await Promise.all([scena(ime, { izgled, boje: { teren }, kg, jos }), ucitajMisice().catch(() => null)]); if (!s || !jos()) { s?.otpusti(); return null; }
  let w = el.clientWidth, h = el.clientHeight; clearTimeout(stalno?.ceka); if (stalno?.st.r.getContext().isContextLost()) ugasi();
  if (!stalno) { const c = document.createElement('canvas'); c.addEventListener('webglcontextlost', () => { if (stalno?.c !== c) return; clearTimeout(stalno.ceka); ugasi(); c.dispatchEvent(new CustomEvent('ugaslo', { bubbles: true })); }); /* vraćeno platno ne bi imalo odsjaj neba, pa se pravi novo */ stalno = { c, st: podSvetlima(SVETLO, () => postavka(c, { w, h, dpr: ostrina, teren })) }; } const { c, st } = stalno; st.r.setPixelRatio(ostrina); st.velicina(w, h); st.ploca.material.uniforms.b.value.set(teren); st.ploca.material.uniforms.put.value = -1;
  if (mapa) oboji(s.lik, mapa, misici); st.s.add(s.lik.grupa, s.G.g); c.className = 'vezba-platno'; c.style.opacity = 0; el.append(c);
  const { V } = s, a0 = V.kamera.ugao; let sat = V.krug ? V.krug * pocetak(V) : (V.tempo?.[0] ?? 1.15) / 2, ugao = a0, brzina = 0, pre = 0, raf = 0, stoji = mirno, dirano = false, vuce = null, trep = 2.4, kasni = [], vidi = true, gotovo = false;
  const crtaj = (dt = 0) => { const r = ritam(V, sat), t = Math.max(0, 1 - Math.abs(trep) / .09), e = r.napor; s.stavi(r.u, [t, .06 + .16 * e, .02 - .22 * e], [0, 0, -.45 * e]); SJAJ.uSnaga.value += (e - SJAJ.uSnaga.value) * (dt ? Math.min(1, dt * 7) : 1); if (r.put !== undefined) st.ploca.material.uniforms.put.value = r.put % 1.1; st.kamera({ ...s.kadar, ugao: ugao + (dirano || mirno ? 0 : 7 * Math.sin(sat * .55)) }); st.r.render(st.s, st.k); na({ ...r, lopta: r.lopta ?? r.u }); };
  const slika = (ms) => { raf = requestAnimationFrame(slika); const dt = Math.min(.05, (ms - (pre || ms)) / 1000); pre = ms; if (document.hidden || !vidi || !c.isConnected) return; const okrece = Math.abs(brzina) > 1; if (stoji && !vuce && !okrece) return;
    if (!stoji) { sat += dt; trep -= dt; if (trep < -.09) trep = 2 + Math.random() * 3.2; } if (!vuce && okrece) { ugao += brzina * dt; brzina *= Math.exp(-dt * 3.4); } crtaj(dt);
    if (dt) { kasni.push(dt); if (kasni.length === 50) { const a = kasni.sort((x, y) => x - y), m = a[25]; kasni = []; if (m > .0205 && (m < .030 || a[41] - a[8] > .004) && ostrina > 1.3) { ostrina = Math.max(1.3, ostrina * .84); st.r.setPixelRatio(ostrina); st.velicina(w, h); crtaj(); } } } }; // tačno 30 slika bez kolebanja je štednja baterije (kao u scena.js); nova veličina briše platno, pa se odmah crta
  const dole = (e) => { if (!gotovo || !e.isPrimary || e.target.closest('button')) return; vuce = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, okrece: false }; brzina = 0; }, pomeri = (e) => { if (!vuce || !e.isPrimary) return; const dx = e.clientX - vuce.x; if (!vuce.okrece && Math.abs(e.clientX - vuce.x0) > 5) { vuce.okrece = true; if (!dirano) { ugao += mirno ? 0 : 7 * Math.sin(sat * .55); dirano = true; } el.setPointerCapture?.(e.pointerId); el.dispatchEvent(new CustomEvent('okrenuto', { bubbles: true })); } if (vuce.okrece) { ugao -= dx * .52; const dt = Math.max(.008, (e.timeStamp - vuce.t) / 1000); brzina = brzina * .6 - dx * .52 / dt * .4; } vuce.x = e.clientX; vuce.t = e.timeStamp; }, gore = (e) => { if (!vuce || !e.isPrimary) return; const v = vuce; vuce = null; if (v.okrece) { if (e.timeStamp - v.t > 90) brzina = 0; brzina = Math.max(-420, Math.min(420, brzina)); } else if (e.type === 'pointerup' && Math.hypot(e.clientX - v.x0, e.clientY - v.y0) < 6) el.dispatchEvent(new CustomEvent('dodirnuto', { bubbles: true })); };
  el.addEventListener('pointerdown', dole); el.addEventListener('pointermove', pomeri); el.addEventListener('pointerup', gore); el.addEventListener('pointercancel', gore);
  const ro = new ResizeObserver(() => { if (!el.clientWidth || (el.clientWidth === w && el.clientHeight === h)) return; w = el.clientWidth; h = el.clientHeight; st.velicina(w, h); if (gotovo) crtaj(); }), io = new IntersectionObserver(([x]) => { vidi = x.isIntersecting; }); ro.observe(el); io.observe(el);
  await st.r.compileAsync(st.s, st.k).catch(() => {}); if (!jos()) { otpusti(); return null; } st.stari?.(); st.stari = null; crtaj(); gotovo = true; c.style.opacity = 1; raf = requestAnimationFrame(slika);
  function otpusti() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); for (const [k, f] of [['pointerdown', dole], ['pointermove', pomeri], ['pointerup', gore], ['pointercancel', gore]]) el.removeEventListener(k, f); if (c.parentNode === el) c.remove(); st.s.remove(s.lik.grupa, s.G.g); st.stari?.(); st.stari = s.otpusti; /* materijali čekaju da sledeća vežba prevede svoje: tako programi ostaju, a ne prevode se iznova */ if (stalno?.st !== st) s.otpusti(); else if (!c.parentNode) { clearTimeout(stalno.ceka); stalno.ceka = setTimeout(ugasi, 60000); } } // platno koje je već uzela druga vežba ne sme da se ugasi
  return { get radi() { return !stoji; }, pauza(da) { stoji = da; pre = 0; }, slikaj(u) { if (!u) return; crtaj(); u.width = c.width; u.height = c.height; u.getContext('2d').drawImage(c, 0, 0); }, otpusti };
}
/** Tkanina zatvorene vežbe ne ostaje u memoriji (na disku jeste). */
const zaboravi = (d, f) => { delete vlasnik[f]; for (const { userData: u } of Object.values(d.geo)) for (const o of [u.poze, u.nor]) for (const k in o || {}) if (k.startsWith(`v|${f}|`)) delete o[k]; zaboraviVezbu(f); };
