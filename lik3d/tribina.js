// Živ stadion: publika na pravim sedištima, sneg i kiša, i svetlo na liku koje prati doba dana.
// Prazne stadione i ljude pravi alati/stadioni (Blender); sedišta su iz iste tabele, pa gledaoci sede tačno na slici.
import * as THREE from './three/three.module.js';

// y0 je dubina prvog reda, z0 visina poda; prolazi su stepenice. „ostali“ stoje na balkonima. (Blender čita ovu tabelu iz ovog fajla.)
export const TRIBINE = /*TRIBINE*/{
  "beton": { "tribine": [{ "y0": 26.9, "redova": 6, "x0": -10.45, "x1": 10.45, "z0": 0.55, "korak": 0.74, "vis": 0.38, "prolazi": [-3.3, 3.3] }], "ostali": [[-8.35, 41.9, 10.0], [-15.35, 41.9, 7.3], [-11.85, 41.9, 18.1], [1.7, 52.9, 12.7], [5.2, 52.9, 7.3], [8.7, 52.9, 18.1], [5.2, 52.9, 23.5]] },
  "sljaka": { "tribine": [{ "y0": 26.8, "redova": 7, "x0": -13.2, "x1": 13.2, "z0": 0.95, "korak": 0.76, "vis": 0.38, "prolazi": [-4.4, 4.4] }], "ostali": [] },
  "trava": { "tribine": [{ "y0": 28.6, "redova": 13, "x0": -24.2, "x1": 24.2, "z0": 1.5, "korak": 0.82, "vis": 0.43, "prolazi": [-13.2, -4.4, 4.4, 13.2] }], "ostali": [] },
  "dvorana": { "tribine": [{ "y0": 28.6, "redova": 15, "x0": -25.3, "x1": 25.3, "z0": 1.45, "korak": 0.82, "vis": 0.44, "prolazi": [-13.2, -4.4, 4.4, 13.2] }], "ostali": [] },
  "noc": { "tribine": [{ "y0": 28.6, "redova": 20, "x0": -29.7, "x1": 29.7, "z0": 1.5, "korak": 0.82, "vis": 0.44, "prolazi": [-22, -13.2, -4.4, 4.4, 13.2, 22] }], "ostali": [] }
}/*KRAJ*/;

// Svetla su u redu: glavno, dopunsko, zadnje; položaji su pravci (x desno, y gore, z ka kameri), glavno je tamo gde je sunce na slici stadiona.
const S3 = (a, b, c, o) => ({ svetla: [a, b, c].map(([p, c_, i]) => ({ p, c: c_, i })), sredina: .55, izlozenost: 1.2, senka: .32, nebo: ['#fff1e0', '#bcd4ff', '#5a5048'], ...o });
const DOBA = {
  dan: S3([[-.62, 1.05, .92], '#fff1de', 4.1], [[1.7, .5, .6], '#d3e2fa', .75], [[.9, 1.2, -1.8], '#e2ecff', 2.7], { sredina: .44, izlozenost: 1.1, senka: .56 }),
  jutro: S3([[.86, .44, 1.28], '#ffdcb4', 3.8], [[-1.6, .6, .8], '#cfe0f8', .95], [[-.9, 1.0, -1.6], '#ffe6c6', 1.9], { sredina: .40, izlozenost: 1.12, senka: .46, nebo: ['#ffe2c0', '#c4d8f4', '#5c5248'] }),
  zalazak: S3([[-1.36, .46, 1.02], '#ffb27a', 3.9], [[1.5, .5, .9], '#b7b4d8', .85], [[.9, .9, -1.7], '#ff9d70', 2.8], { sredina: .36, izlozenost: 1.08, senka: .48, nebo: ['#ffc497', '#a9aede', '#5a4038'] }),
  noc: S3([[-1.0, 1.5, 1.2], '#fff0da', 2.5], [[1.6, .8, .8], '#ffe6c8', 1.0], [[.8, 1.3, -1.8], '#ffd6a0', 3.0], { sredina: .30, izlozenost: 1.14, senka: .44, nebo: ['#ffe9cc', '#8fa3d6', '#2a2c38'] }),
  sneg: S3([[-.8, 1.5, 1.0], '#eef4fd', 2.0], [[1.5, .8, .8], '#e6eefa', 1.3], [[.9, 1.2, -1.8], '#e8f0ff', 1.7], { sredina: .80, senka: .15, nebo: ['#f2f6fc', '#dfe8f6', '#b9c2cf'] }),
  snegnoc: S3([[-1.0, 1.5, 1.2], '#fff0dc', 2.4], [[1.6, .8, .8], '#dfe6f8', 1.1], [[.8, 1.3, -1.8], '#ffdcae', 2.8], { sredina: .40, izlozenost: 1.14, senka: .30, nebo: ['#fff0dc', '#a3b4dc', '#5c6476'] }),
  kisa: S3([[-.8, 1.5, 1.0], '#e2eaf5', 1.7], [[1.5, .8, .8], '#d9e3f2', 1.1], [[.9, 1.2, -1.8], '#dfe9fa', 1.7], { sredina: .62, izlozenost: 1.08, senka: .12, nebo: ['#dfe6f0', '#c4d0e2', '#5b6470'] }),
  kisanoc: S3([[-1.0, 1.5, 1.2], '#ffeed4', 2.2], [[1.6, .8, .8], '#dfe2f0', .9], [[.8, 1.3, -1.8], '#ffd090', 3.0], { sredina: .28, izlozenost: 1.10, senka: .26, nebo: ['#ffe9cc', '#8c9cc8', '#22252f'] }),
};
const MESTA = { dvorana: S3([[-1.1, 1.5, 1.6], '#ffeeda', 2.7], [[1.7, .5, .6], '#f2d8d6', 1.0], [[.9, 1.2, -1.8], '#ffc0a0', 2.9], { sredina: .42, senka: .38 }), noc: S3([[-1.1, 1.5, 1.4], '#f4f8ff', 2.8], [[1.7, .5, .6], '#cfdcf8', 1.0], [[.9, 1.2, -1.8], '#a9c8ff', 3.4], { sredina: .36, senka: .40, nebo: ['#f2f6ff', '#9fb8f0', '#2a3348'] }) };
export const svetloZa = (koji, doba) => MESTA[koji] || DOBA[doba] || DOBA.dan;

// Boja publike: množi sličice (one su slikane na dnevnom svetlu), pa sede u istom svetlu kao tribina.
const TON = { dan: [1, .99, .97], jutro: [1, .93, .84], zalazak: [1, .74, .60], noc: [.72, .64, .54], sneg: [.88, .92, .98], snegnoc: [.64, .62, .62], kisa: [.62, .67, .74], kisanoc: [.56, .51, .45] };
const TON_MESTA = { dvorana: [.66, .40, .34], noc: [.50, .60, .86], 'trava-noc': [.62, .78, .70], 'trava-snegnoc': [.60, .74, .70], 'trava-kisanoc': [.52, .66, .60], 'trava-dan': [.86, .90, .88], 'trava-kisa': [.50, .56, .60], 'trava-zalazak': [.94, .70, .52] };
const MAJICE = { beton: ['#f2efe6', '#d8482f', '#2a3f66', '#e6b13f', '#7fa06a', '#a9bfdc', '#4a505c', '#e0ceb0', '#b9473a', '#5f8fb8'], sljaka: ['#f5f1e6', '#ffffff', '#c9572f', '#2f5a86', '#e9c46a', '#7d9c5f', '#e6d2b4', '#8c2b3b', '#b7c9dc'], trava: ['#ffffff', '#f3efe4', '#e8e6df', '#c9d6e4', '#e9d9b8', '#2a3b5a', '#8aa276', '#e6b9a6', '#d9dde3', '#f0e3c8'], dvorana: ['#c98a86', '#5a4a58', '#e9dcc8', '#8d3a48', '#e0b48a', '#7a6a82', '#f0e6da', '#b06a55'], noc: ['#5a76b8', '#8fa6d4', '#e4e9f4', '#2f4270', '#c86a58', '#aab4cc', '#e8bc4a', '#3a4a78', '#f0f2f8'] };
const ZIMSKE = ['#2f3e5c', '#8c2b3b', '#3f4650', '#c9a14a', '#4f6b58', '#d9d2c2', '#5b7396', '#7a4a3a', '#23282f', '#b5563c'];

const slucaj = (s) => { let h = s >>> 0; return () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; }; };
// Sva sedišta na tribini, od poslednjeg reda ka terenu (tako se i crtaju); rang kaže ko dolazi prvi: bliže terenu i sredini.
export function sedista(koji, sirina = 1e3) {
  const s = slucaj(41), iz = [], { tribine, ostali } = TRIBINE[koji];
  for (const t of tribine) for (let r = t.redova - 1; r >= 0; r--) for (let x = t.x0 + .275; x < t.x1 - .2; x += .55) {
    const a = s(), b = s(); if (Math.abs(x) > sirina || t.prolazi.some((p) => Math.abs(x - p) < .62)) continue;
    iz.push({ x: x + (a - .5) * .09, y: t.z0 + r * t.vis + .35, z: -(t.y0 + r * t.korak + .02), tezina: b + .55 * (r / t.redova) + .35 * Math.abs(x) / t.x1 });
  }
  for (const [x, y, z] of ostali) iz.unshift({ x, y: z - .1, z: -y, tezina: .25 + s() * .9 });
  [...iz].sort((a, b) => a.tezina - b.tezina).forEach((q, i) => { q.rang = (i + .5) / iz.length; });
  return iz;
}

const slike = {}; // jedna slika publike za celu aplikaciju
const ucitajSliku = (zima) => (slike[zima] ??= new THREE.TextureLoader().loadAsync(new URL(`./stadioni/publika-${zima ? 'zima' : 'leto'}.webp`, import.meta.url).href).then(async (t) => { await t.image.decode?.().catch(() => {}); t.flipY = false; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; return t; }, (g) => { slike[zima] = null; throw g; }));

/** Kamere kojima su slikani stadioni (alati/stadioni/stadion2.py); a = odnos strana te slike. „duel“ i „kartica“ postoje i po snegu i kiši, ostale samo za zoru, dan, zalazak i noć. */
export const KAMERE = {
  uvod: { slika: 'duel', a: .6, fov: 44, p: [0, 6.4, 12.5], m: [0, .25, -7], sva: 1, dz: 0 },
  kartica: { slika: 'kartica', a: 5 / 6, fov: 30, p: [0, .55, 5.13], m: [0, 1.25, 0], sva: 1 },
  odozdo: { slika: 'odozdo', a: 9 / 16, fov: 47, p: [-1.05, .20, 3.05], m: [.06, 1.42, 0] },
  bok: { slika: 'bok', a: 9 / 16, fov: 32, p: [-1.75, 1.22, 4.3], m: [.16, 1.22, 0] },
  preko: { slika: 'preko', a: 9 / 16, fov: 9.5, p: [1.5, 1.75, 3.4], m: [.12, 1.42, -23.9] },
  tunel: { slika: 'tunel', a: 5 / 6, fov: 44, p: [0, 1.45, 3.2], m: [0, 1.5, -8], sva: 1 }, // stadioni/tunel.webp je providan na izlazu, iza njega ide slika „kartica“ (alati/stadioni/tunel.py)
};
export const imaKadrove = (koji, doba) => koji === 'dvorana' || koji === 'noc' || ['jutro', 'dan', 'zalazak', 'noc'].includes(doba);

/** Publika za stadion. `puno` 0–1 je koliko je sedišta popunjeno; `mutno` je za karticu, gde je tribina van fokusa. */
export async function napraviPubliku({ koji, doba, puno = 1, zima = false, mutno = 1.6, sirina = 9.5 }) {
  const mapa = await ucitajSliku(zima && koji !== 'dvorana'), S = sedista(koji, sirina), n = S.length, s = slucaj(97), boje = (zima && koji !== 'dvorana' ? ZIMSKE : MAJICE[koji]).map((b) => [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16) / 255));
  const mesto = new Float32Array(n * 4), ko = new Float32Array(n * 4), maj = new Float32Array(n * 3); let pre = -1;
  S.forEach((q, i) => { mesto.set([q.x, q.y, q.z, q.rang], i * 4); let p = Math.floor(s() * 24); if (p === pre) p = (p + 7) % 24; pre = p; ko.set([p, s(), s(), s() < .5 ? -1 : 1], i * 4); const b = boje[Math.floor(s() * boje.length)], k = .86 + s() * .28; maj.set(b.map((v) => v * k), i * 3); });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  g.setAttribute('mesto', new THREE.InstancedBufferAttribute(mesto, 4)); g.setAttribute('ko', new THREE.InstancedBufferAttribute(ko, 4)); g.setAttribute('majica', new THREE.InstancedBufferAttribute(maj, 3));
  const t0 = TRIBINE[koji].tribine[0], tonZa = (d) => TON_MESTA[`${koji}-${d}`] || TON_MESTA[koji] || TON[d] || TON.dan, mrakZa = (d) => /noc$/.test(d) || koji === 'noc' || koji === 'dvorana', ton = tonZa(doba), mrak = mrakZa(doba), u = { uMapa: { value: mapa }, uT: { value: 0 }, uPuno: { value: 0 }, uTon: { value: new THREE.Vector3(...ton) }, uMutno: { value: mutno }, uSta: { value: 0 }, uOd: { value: 0 }, uJako: { value: 0 }, uBlic: { value: mrak ? 1 : 0 }, uRed: { value: new THREE.Vector2(t0.z0 + .35, t0.z0 + .35 + (t0.redova - 1) * t0.vis) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    // uSta: 0 mirno, 1 aplauz, 2 slavlje (ustaju), 3 talas; uJako je koliko ljudi učestvuje
    vertexShader: `attribute vec4 mesto; attribute vec4 ko; attribute vec3 majica; uniform float uT, uPuno, uSta, uOd, uJako; uniform vec2 uRed; varying vec2 vUv, vUm, vU; varying vec3 vM; varying float vBlic, vVrh, vPreliv, vRazlika, vSvetlo;
      float h(float n){ return fract(sin(n * 78.233 + 4.17) * 43758.5453); }
      void main(){ if (mesto.w > uPuno) { gl_Position = vec4(2., 2., 2., 1.); return; }
        float t = uT + ko.y * 40., per = 7. + 9. * ko.z, red = floor(t / per), poza = h(red + ko.y * 91.) < .52 ? 0. : 1., bila = h(red - 1. + ko.y * 91.) < .52 ? 0. : 1., gore = 0., u = uT - uOd; vPreliv = smoothstep(0., .55 / per, fract(t / per));
        float tap = step(.5, fract(t * (2.3 + ko.z))) > .5 ? 2. : 3.;
        if (uSta > .5 && ko.y < uJako && u > ko.z * .35) { vPreliv = 1.;
          if (uSta < 1.5) poza = tap;
          else if (uSta < 2.5) { if (h(ko.y * 311.) < .78) { poza = ko.z < .62 ? 4. : 5.; gore = .10 * abs(sin(t * (5.2 + ko.z * 2.))); } else poza = tap; }
          else { float f = fract((mesto.x + 11.) / 22. - u * .42 + 1.); poza = f < .16 ? 4. : f < .34 ? tap : poza; gore = f < .16 ? .10 * sin(f / .16 * 3.1416) : 0.; } }
        vec2 c = position.xy; vU = c; float k = .90 + .17 * fract(ko.z * 7.31); vec3 p = mesto.xyz + vec3(c.x * k, c.y * 1.875 * k + gore + (fract(ko.y * 13.7) - .5) * .08, 0.);
        vSvetlo = mix(1.06, .64, smoothstep(uRed.x, uRed.y + .01, mesto.y)) * (.84 + .30 * h(ko.y * 57. + ko.z));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); float x = ko.w > 0. ? c.x + .5 : .5 - c.x; vUv = vec2((ko.x + x) / 24., (poza + 1. - c.y) / 12.); vRazlika = (bila - poza) / 12.; vUm = vUv + vec2(0., .5); vM = majica; vVrh = poza < 3.5 ? .80 : .972; vBlic = step(.9972, h(floor(uT * 7.) * .37 + ko.y * 613.)); }`,
    fragmentShader: `uniform sampler2D uMapa; uniform vec3 uTon; uniform float uMutno, uBlic; varying vec2 vUv, vUm, vU; varying vec3 vM; varying float vBlic, vVrh, vPreliv, vRazlika, vSvetlo;
      void main(){ if (vU.y > vVrh || vU.y < .012 || abs(vU.x) > .488) discard; vec4 a = texture2D(uMapa, vUv, uMutno); float m = texture2D(uMapa, vUm, uMutno).r; if (vPreliv < .999) { vec2 q = vec2(0., vRazlika); a = mix(texture2D(uMapa, vUv + q, uMutno), a, vPreliv); m = mix(texture2D(uMapa, vUm + q, uMutno).r, m, vPreliv); } if (a.a < .02) discard; vec3 b = mix(a.rgb, a.rgb * vM * 1.18, m) * mix(.56, 1., smoothstep(.02, .46, vU.y)) * vSvetlo; b = mix(vec3(dot(b, vec3(.3, .59, .11))), b, .66) * uTon;
        float bl = uBlic * vBlic * smoothstep(.16, .0, length((vU - vec2(.0, .40)) * vec2(1., 1.8))); gl_FragColor = vec4(b + bl * vec3(.95, .98, 1.), max(a.a, bl)); }`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -10; o.add(ograda(koji)); let cilj = puno, kraj = 0;
  return {
    o, ima: () => n,
    postavi(p) { cilj = p; },
    /** Koliko je tribina van fokusa (kao `mutno` pri pravljenju). */
    mutnoca(v) { u.uMutno.value = v; },
    /** Boja publike za drugo doba dana (snimak nedelje ide od zore do noći). */
    doba(d) { u.uTon.value.set(...tonZa(d)); u.uBlic.value = mrakZa(d) ? 1 : 0; },
    /** Koliko puta u sekundi publiku vredi iznova nacrtati. */
    slika: () => (u.uSta.value ? 30 : u.uPuno.value !== cilj ? 20 : 8),
    /** 'aplauz', 'slavlje' ili 'talas' na `sek` sekundi; `jako` 0–1 je koliko ljudi se pridruži. */
    reaguj(sta, sek = 3, jako = .85) { u.uSta.value = { aplauz: 1, slavlje: 2, talas: 3 }[sta] || 0; u.uOd.value = u.uT.value; u.uJako.value = jako; kraj = u.uT.value + sek; },
    korak(dt) { u.uT.value += dt; const r = cilj - u.uPuno.value; u.uPuno.value = Math.abs(r) < .01 ? cilj : u.uPuno.value + r * Math.min(1, dt * 2); if (kraj && u.uT.value > kraj) { u.uSta.value = 0; kraj = 0; } },
    odmah() { u.uPuno.value = cilj; },
    otpusti() { o.children[0].geometry.dispose(); o.children[0].material.dispose(); g.dispose(); m.dispose(); },
  };
}
// Ograda ispred prvog reda već je na slici stadiona. Ovde se na njenom mestu publika samo obriše, pa ljudi sede iza ograde (mere su iz tribine() u alati/stadioni/stadion2.py).
function ograda(koji) {
  const P = [], I = [], kut = (x, y, z, w, h) => { const n = P.length / 3; P.push(x - w / 2, y - h / 2, z, x + w / 2, y - h / 2, z, x + w / 2, y + h / 2, z, x - w / 2, y + h / 2, z); I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const t of TRIBINE[koji].tribine) { const z = -(t.y0 - .46), s = t.x1 - t.x0, c = (t.x0 + t.x1) / 2; kut(c, t.z0 + .92, z, s, .06); kut(c, t.z0 + .48, z, s, .04); for (let x = t.x0; x < t.x1 + .1; x += 2.2) kut(x, t.z0 + .46, z, .05, .92); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -9; return o;
}
/** Publika se crta u svoju malu sliku, nekoliko puta u sekundi (češće dok slavi), a u svaki kadar ide samo ta slika.
 *  Stotine providnih ljudi se tako ne slažu iznova šezdeset puta u sekundi. Dodati `o` u scenu i zvati osvezi() pre crtanja. */
export function slikaPublike(p, razmera = .62) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), sc = new THREE.Scene(), v = new THREE.Vector2(); sc.add(p.o); let pre = -1, w = 0, h = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, is: { value: new THREE.Vector4(0, 0, 1, 1) } }, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; uniform vec4 is; varying vec2 u; void main(){ gl_FragColor = texture2D(t, is.xy + u * is.zw); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -10;
  /* `isecak` [x, y, širina, visina] u udelima cele slike: kad se kamera pomera, `k` je cela slika, pa se tribine ne crtaju iznova zbog svakog pomeraja */
  return { ...p, o, iznova() { pre = -1; }, osvezi(r, k, t, isecak = null) { if (isecak) m.uniforms.is.value.set(...isecak); r.getDrawingBufferSize(v); const a = Math.round(v.x * razmera), b = Math.round(v.y * razmera), nova = a !== w || b !== h; if (!nova && t - pre < 1 / p.slika() - .004) return; if (nova) { rt.setSize(a, b); w = a; h = b; } pre = t; const s = r.getRenderTarget(), x = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(rt); r.clear(); r.render(sc, k); r.setRenderTarget(s); r.shadowMap.enabled = x; },
    otpusti() { p.otpusti(); rt.dispose(); g.dispose(); m.dispose(); } };
}

/** Sneg ili kiša oko lika: pahulje prolaze i ispred i iza njega. `dubina` je do koje daljine pada (kartica 9 m, duel 30 m). */
export function napraviPadavine(vrsta, { dubina = 9, mrak = false } = {}) {
  const sneg = vrsta === 'sneg', n = sneg ? 420 : 520, s = slucaj(7), p = new Float32Array(n * 4), g = new THREE.InstancedBufferGeometry(); for (let i = 0; i < n; i++) p.set([s(), s(), s(), s()], i * 4);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('p', new THREE.InstancedBufferAttribute(p, 4)); g.instanceCount = n;
  const u = { uT: { value: 0 }, uD: { value: dubina }, uB: { value: new THREE.Color(...(sneg ? (mrak ? [.92, .90, .86] : [1, 1, 1]) : mrak ? [.92, .84, .70] : [.86, .91, .98])) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 p; uniform float uT, uD; varying vec2 vU; varying float vA; void main(){ vU = position.xy * 2.; float z = 3.4 - p.z * uD, sir = 2.6 + (3.4 - z) * .42; ${sneg
      ? `float v = .55 + .5 * p.w, y = mod(p.y * 6. - uT * v, 6.) - .4, x = (p.x - .5) * 2. * sir + sin(uT * (.6 + p.w) + p.x * 40.) * .22 + uT * .10; x = mod(x + sir, 2. * sir) - sir; vec4 q = viewMatrix * vec4(x, y, z, 1.); q.xy += position.xy * (.020 + .022 * p.w); vA = .55 + .45 * p.w;`
      : `float v = 7.5 + 2.5 * p.w, y = mod(p.y * 6. - uT * v, 6.) - .4, x = (p.x - .5) * 2. * sir - y * .06; vec4 q = viewMatrix * vec4(x + position.y * .018, y + position.y * .34, z, 1.); q.x += position.x * .0065; vA = .16 + .16 * p.w;`} gl_Position = projectionMatrix * q; }`,
    fragmentShader: `uniform vec3 uB; varying vec2 vU; varying float vA; void main(){ float a = ${sneg ? 'smoothstep(1., .25, length(vU))' : '(1. - abs(vU.x)) * smoothstep(1., .2, abs(vU.y))'} * vA; if (a < .01) discard; gl_FragColor = vec4(uB, a); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 20; return { o, korak(dt) { u.uT.value += dt; }, otpusti() { g.dispose(); m.dispose(); } };
}
