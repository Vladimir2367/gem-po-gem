// 3D lik: ti (i „stari ja“) kao prava figura sa kostima, mišićima, tkaninom i dlakama. Modeli nastaju u alati/lik-3d.
import * as THREE from './three/three.module.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, v3 = (a) => new V3(a[0], a[1], a[2]), st = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export const BOJE = ['#ff6a3d', '#ef3b4f', '#2ec4b6', '#3d7bfd', '#ff74b8', '#8f6bff', '#22324d', '#12b76a', '#d9f04a', '#e8b23a']; // oprema po nivou

/* ---------- učitavanje ---------- */
function raspakuj(buf) {
  const n = new Uint32Array(buf, 0, 1)[0], z = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o0 = 4 + n, geo = {};
  for (const d of z.delovi) {
    const g = new THREE.BufferGeometry(), N = d.n, f = (T, o, k) => new T(buf, o0 + o, k), A = (ime, niz, k, nor) => g.setAttribute(ime, new THREE.BufferAttribute(niz, k, nor));
    const q = f(Uint16Array, d.p[0], N * 3), P = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) P[i] = d.p[2][i % 3] + q[i] * d.p[1];
    A('position', P, 3); A('normal', f(Int8Array, d.nor, N * 3), 3, true); A('skinIndex', f(Uint8Array, d.si, N * 4), 4); A('skinWeight', f(Uint8Array, d.sw, N * 4), 4, true); g.setIndex(new THREE.BufferAttribute(f(Uint16Array, d.i[0], d.i[1]), 1));
    const sk = (ime, T, o, k, m) => { const a = f(T, o, N * k), b = new Float32Array(N * k); for (let i = 0; i < b.length; i++) b[i] = a[i] / m; A(ime, b, k); };
    if ('uv' in d) sk('uv', Int16Array, d.uv, 2, 8191); if ('boja' in d) sk('color', Uint8Array, d.boja, 3, 200); if ('mera' in d) sk('mera', Int16Array, d.mera, 2, 40000);
    if (d.morf) { g.morphTargetsRelative = true; g.morphAttributes.position = []; g.userData.morf = Object.keys(d.morf); const nm = g.userData.morf.some((k) => d.morf[k].length > 2); if (nm) g.morphAttributes.normal = [];
      for (const k of g.userData.morf) { const [o, s, on] = d.morf[k], a = f(Int16Array, o, N * 3), b = new Float32Array(N * 3); for (let i = 0; i < b.length; i++) b[i] = a[i] * s; g.morphAttributes.position.push(new THREE.BufferAttribute(b, 3)); if (nm) { const c = new Float32Array(N * 3), e = f(Int8Array, on, N * 3); for (let i = 0; i < c.length; i++) c[i] = e[i] / 127; g.morphAttributes.normal.push(new THREE.BufferAttribute(c, 3)); } } }
    geo[d.ime] = g;
  }
  return { ...z, geo };
}
const PUT = new URL('.', import.meta.url).href; let _pod;
export function ucitaj(stari) { // jednom po stranici; `stari` je adresa modela „starog ja“ (samo za pravljenje sličica)
  const uzmi = (f) => fetch(f).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }).then((b) => { const [x, y] = new Uint8Array(b, 0, 2); return x === 31 && y === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }) /* neki serveri .gz sami otpakuju */, sl = (f, boja) => new THREE.TextureLoader().loadAsync(PUT + f).then((t) => { t.flipY = true; if (boja) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  return _pod ||= Promise.all([uzmi(PUT + 'lik.gz'), uzmi(PUT + 'dlake.gz'), sl('koza.webp', 1), sl('oko.webp', 1), sl('patika.webp'), sl('patika_n.webp'), stari ? uzmi(stari) : null]).then(([a, b, koza, oko, patika, patikaN, c]) => { const d = raspakuj(a); if (c) Object.assign(d.geo, raspakuj(c).geo); return { ...d, dlake: b, koza, oko, patika, patikaN }; }).catch((e) => { _pod = null; throw e; });
}

/* ---------- materijali ---------- */
function kozaSjaj(m) { // svetlo zalazi iza ivice senke, crveno najdalje: koža a ne plastika
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment
      .replace('vec3 irradiance = dotNL * directLight.color;', `float nl = dot( geometryNormal, directLight.direction );
        vec3 irradiance = dotNL * directLight.color; vec3 meko = saturate( ( vec3( nl ) + vec3( .32, .12, .07 ) ) / vec3( 1.32, 1.12, 1.07 ) ) * directLight.color;`)
      .replace('reflectedLight.directDiffuse += irradiance *', 'reflectedLight.directDiffuse += meko *'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float tamno = smoothstep(.03, .16, dot(diffuseColor.rgb, vec3(.33))); roughnessFactor = mix(1., roughnessFactor, tamno);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= tamno; material.sheenColor *= tamno;');
  };
  return m;
}
const KOZA = { roughness: .5, specularIntensity: .55, sheen: .25, sheenRoughness: .5, sheenColor: new THREE.Color('#ffb59a') };
// tkanina: sitno tkanje, šavovi i pruge crtaju se iz mera u metrima (mera.x = do pruge/šava, mera.y = do poruba), pa su oštri na svakoj veličini
function tkanina(boja, { tip = 0, pruga = null, rap = .92, sjaj = .35, rebra = 0 } = {}) {
  const c = new THREE.Color(boja), m = new THREE.MeshPhysicalMaterial({ color: c, roughness: rap, sheen: sjaj, sheenRoughness: .6, sheenColor: c.clone().lerp(new THREE.Color('#fff'), .5), specularIntensity: .25, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'tk' + tip + (rebra ? 'r' : '') ; const U = { uPruga: { value: new THREE.Color(pruga || '#000') }, uIma: { value: pruga ? 1 : 0 }, uRebra: { value: rebra } }; m.userData.u = U;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mera; varying vec2 vMera, vTk;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vMera = mera; vTk = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vMera, vTk; uniform vec3 uPruga; uniform float uIma, uRebra;
      float tr(float d, float w) { float a = fwidth(d) + 1e-6; return smoothstep(w + a, w - a, abs(d)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float px = max(fwidth(vTk.x), fwidth(vTk.y)) + 1e-6, sit = clamp(.0016 / px, 0., 1.), sav = 0.;
      diffuseColor.rgb *= 1. - .055 * sit * (.5 + .5 * sin(vTk.x * 2600.) * sin(vTk.y * 2600.));
      ${tip === 1 ? 'float d = abs(vMera.x); if (vMera.x < 5.) diffuseColor.rgb = mix(diffuseColor.rgb, uPruga, uIma * max(tr(vMera.x, .019), max(tr(vMera.x - .031, .0035), tr(vMera.x + .031, .0035)))); if (vMera.x > .7) diffuseColor.rgb = mix(diffuseColor.rgb, uPruga, uIma * tr(vMera.y - .034, .006)); sav = max(tr(vMera.y - .0175, .0006), tr(vMera.y - .0205, .0006)) * step(-.5, sin(vTk.x * 1900.));' : ''}
      ${tip === 2 ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uPruga, tr(vMera.x, .0042) * step(vMera.x, .7)); sav = max(tr(vMera.y - .021, .0007), tr(vMera.y - .0245, .0007)) * step(-.5, sin(vTk.x * 1900.)); sav = max(sav, tr(abs(vMera.x) - .0062, .0006) * step(vMera.x, .7) * .8);' : ''}
      ${tip === 3 ? 'float reb = smoothstep(.052, .049, vMera.y); diffuseColor.rgb *= 1. - .26 * reb * (.5 + .5 * sin(vTk.x * 1400.) * clamp(.0018 / fwidth(vTk.x), 0., 1.)); sav = tr(vMera.y - .052, .0012); if (vMera.x < .5) sav = max(sav, tr(vMera.x, .0011));' : ''}
      ${rebra ? 'diffuseColor.rgb *= 1. - .16 * (.5 + .5 * sin(vTk.x * uRebra)) * clamp(1. / (fwidth(vTk.x) * uRebra), 0., 1.);' : ''}
      diffuseColor.rgb *= 1. - .32 * sav; if (!gl_FrontFacing) diffuseColor.rgb *= .55;`); };
  return m;
}
function patikaMat(d, osn, boja) { // R svetlina, G gde ide boja, B hrapavost
  const m = new THREE.MeshPhysicalMaterial({ map: d.patika, normalMap: d.patikaN, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .7, specularIntensity: .4, side: THREE.DoubleSide }), U = { uOsn: { value: new THREE.Color(osn) }, uBoja: { value: new THREE.Color(boja) } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uOsn, uBoja; float hrap;').replace('#include <map_fragment>', 'vec4 pt = texture2D(map, vMapUv); hrap = pt.b; diffuseColor.rgb = mix(uOsn, uBoja, pt.g) * pt.r * pt.r; if (!gl_FrontFacing) diffuseColor.rgb *= .5;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = hrap;'); };
  return m;
}
const gladak = (boja, rap = .5, o = {}) => new THREE.MeshPhysicalMaterial({ color: boja, roughness: rap, ...o });
function loptaMat() { const m = gladak('#d3ea2e', .95, { sheen: 1, sheenRoughness: .7, sheenColor: new THREE.Color('#eaff70') });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = normalize(position);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <color_fragment>', `#include <color_fragment>
    float a = atan(vL.z, vL.x), sa = vL.y - .62 * sin(2. * a) * sqrt(max(0., 1. - vL.y * vL.y)) , w = fwidth(sa); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93), smoothstep(.055 + w, .055 - w, abs(sa))); diffuseColor.rgb *= .94 + .06 * sin(vL.x * 90.) * sin(vL.y * 83.) * sin(vL.z * 97.);`); }; return m; }

/* ---------- dlake: prave trake okrenute ka kameri ---------- */
const VERT = `
attribute vec3 koren, pravac, nor; attribute vec4 ton; attribute float grupa;
uniform float uKosa, uTreptaj, uSirina, uKapa, uNered; uniform vec3 uOko;
varying vec3 vBoja, vN, vT, vP; varying float vt;
#include <common>
void main() {
  float t = position.y, L = 1., sir = .00042; vec3 p = koren, d = pravac, n = nor;
  if (grupa < .5) { L = 1. + uKosa * (1.4 + .5 * ton.a) * smoothstep(.0015, .009, length(pravac)); sir = .00048;
    d += uNered * length(pravac) * .55 * vec3(sin(koren.x * 90. + koren.z * 60.), .25 * sin(koren.z * 140.), cos(koren.x * 70. - koren.z * 80.));
    float u = clamp((.09 - koren.z) / .18, 0., 1.);
    if (uKapa > 1.5 && koren.y > mix(.330, .286, u)) L = 0.;
    else if (uKapa > .5 && uKapa < 1.5 && abs(koren.y - mix(.337, .301, u)) < .0235) L = 0.; }
  else if (grupa < 1.5) sir = .00026; else if (grupa < 2.5) { sir = .00028; L = 1. + uNered * .5; } else sir = .00024;
  if (grupa > 2.5 && grupa < 4.5) { // gornje trepavice prate kapak
    float a = uTreptaj * .62, c = cos(a), s = sin(a); mat3 R = mat3(1., 0., 0., 0., c, s, 0., -s, c); vec3 o = uOko * vec3(grupa < 3.5 ? 1. : -1., 1., 1.); p = R * (p - o) + o; d = R * d; }
  vec3 q = p + d * t * L; if (grupa < .5) q.y -= .25 * uKosa * length(d) * t * t * (1. - n.y);
  if (grupa > 2.5 && grupa < 4.5) q.y += t * t * .0022 * (1. - uTreptaj);
  vec4 w = modelMatrix * vec4(q, 1.); vec3 T = normalize(mat3(modelMatrix) * d), V = normalize(cameraPosition - w.xyz);
  w.xyz += normalize(cross(T, V)) * position.x * sir * uSirina * (1. - .75 * t) * step(.001, L);
  vN = normalize(mat3(modelMatrix) * n); vT = T; vP = w.xyz; vBoja = ton.rgb; vt = t; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `
uniform vec3 uSv[3], uSb[3], uNebo, uTlo; varying vec3 vBoja, vN, vT, vP; varying float vt;
#include <common>
void main() {
  vec3 N = normalize(vN), T = normalize(vT), V = normalize(cameraPosition - vP), b = pow(vBoja, vec3(2.2)), o = b * mix(uTlo, uNebo, N.y * .5 + .5);
  for (int i = 0; i < 3; i++) { vec3 S = normalize(uSv[i]); float nl = saturate((dot(N, S) + .25) / 1.25), tl = dot(T, S), sn = sqrt(max(0., 1. - tl * tl)); vec3 H = normalize(S + V); float th = dot(T, H), sp = pow(max(0., 1. - th * th), 26.);
    o += uSb[i] * nl * (b * (.45 + .55 * sn) * .32 + (b * .35 + .012) * sp * .55); }
  o *= mix(.42, 1.12, vt); gl_FragColor = vec4(o, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
let dlakeGeo;
function dlake(buf, oko) {
  if (!dlakeGeo) {
    const n = buf.byteLength / 20, dv = new DataView(buf), f = (k) => new Float32Array(n * k), koren = f(3), pravac = f(3), nor = f(3), ton = f(4), grupa = f(1);
    for (let i = 0; i < n; i++) { // Blender (z gore) -> three (y gore)
      const o = i * 20, v = (a) => dv.getInt16(o + a, true), b = (a) => dv.getInt8(o + a), x = v(0) / 200, y = v(2) / 200 - 20, z = v(4) / 200 + 250;
      koren.set([x / 1e3, z / 1e3, -y / 1e3], i * 3); pravac.set([v(6) / 1e6, v(10) / 1e6, -v(8) / 1e6], i * 3); nor.set([b(12) / 127, b(14) / 127, -b(13) / 127], i * 3); grupa[i] = dv.getUint8(o + 15); for (let j = 0; j < 4; j++) ton[i * 4 + j] = dv.getUint8(o + 16 + j) / 255;
    }
    const g = dlakeGeo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, -.5, .55, 0, .5, .55, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); g.instanceCount = n;
    for (const [k, a, s] of [['koren', koren, 3], ['pravac', pravac, 3], ['nor', nor, 3], ['ton', ton, 4], ['grupa', grupa, 1]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s));
  }
  const u = (value) => ({ value }), sv = SVETLA.map((s) => new V3(...s.p).normalize()), sb = SVETLA.map((s) => new THREE.Color(s.c).multiplyScalar(s.i));
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { uKosa: u(0), uTreptaj: u(0), uSirina: u(1), uKapa: u(0), uNered: u(0), uOko: u(oko), uSv: u(sv), uSb: u(sb), uNebo: u(new THREE.Color(.55, .62, .75)), uTlo: u(new THREE.Color(.22, .2, .2)) } });
  const o = new THREE.Mesh(dlakeGeo, m); o.frustumCulled = false; return o;
}

/* ---------- studio ---------- */
const SVETLA = [{ p: [-1.1, 1.5, 1.6], c: '#fff3e6', i: 2.9 }, { p: [1.7, .5, .6], c: '#e6e6f2', i: 1.1 }, { p: [.9, 1.2, -1.8], c: '#dbe8ff', i: 2.6 }];
function okolina(r) { // mek studio: veliko svetlo gore levo, hladno desno, tamno dole
  const s = new THREE.Scene(), k = (x, y, z, w, h, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(.10, .13, .19); k(-4, 4, 4, 4, 4, '#fff1e0', 5); k(5, 2, 1, 3, 5, '#bcd4ff', 3); k(0, 6, 0, 7, 7, '#dfe9ff', 1.3); k(0, -5, 0, 12, 12, '#5a5048', .5); k(-3, 1, -5, 2, 5, '#cfe0ff', 4); k(3.5, 0, 5, 1, 3, '#ffffff', 1.2);
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
export function studio(platno, { dpr = Math.min(2, globalThis.devicePixelRatio || 1), senke = 2048, cuvaj = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas: platno, antialias: true, alpha: true, preserveDrawingBuffer: cuvaj }); r.setPixelRatio(dpr); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.2; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const s = new THREE.Scene(); s.environment = okolina(r); s.environmentIntensity = .55;
  const sv = SVETLA.map((o) => { const l = new THREE.DirectionalLight(o.c, o.i); l.position.set(...o.p); s.add(l, l.target); return l; }), k = sv[0]; k.castShadow = true; k.shadow.mapSize.set(senke, senke); k.shadow.radius = 4; k.shadow.bias = -.0005; k.shadow.normalBias = .004;
  const kadar = (cy, polu) => { k.target.position.set(0, cy, 0); k.position.set(...SVETLA[0].p).multiplyScalar(1.6).add(k.target.position); Object.assign(k.shadow.camera, { left: -polu, right: polu, top: polu, bottom: -polu, near: .3, far: 8 }); k.shadow.camera.updateProjectionMatrix(); }; kadar(.95, 1.35);
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: .32 })); pod.rotation.x = -Math.PI / 2; pod.receiveShadow = true; s.add(pod);
  return { r, s, pod, kadar };
}

// kartica: ista kamera i ista osnovna linija za živi prikaz i za mirnu sliku ispod njega
export const UGAO = .30;
export function kamera(k, w, h) { const cy = .965, d = 1.08 / Math.tan(8 * Math.PI / 180) * Math.max(1, .62 / (w / h)); Object.assign(k, { fov: 16, aspect: w / h, near: .1, far: 40 }); k.position.set(0, cy + d * .085, d); k.lookAt(0, cy, 0); k.updateProjectionMatrix(); return k; }
export function linije() { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#f4f6f2', transparent: true, opacity: .8, toneMapped: false }); for (const [w, d, x, z] of [[12, .08, 0, .44], [.07, .34, 0, .23]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(x, .001, z); g.add(o); } return g; }

/* ---------- poze: šaka i stopalo imaju cilj, lakat i koleno se savijaju sami (IK) ---------- */
// mere u metrima, x = njegova leva strana, y gore, z napred; uglovi u stepenima
const OSN = { k: [0, 0, 0], kR: [0, 0, 0], l1: [0, 0, 0], l2: [0, 0, 0], gr: [0, 0, 0], vr: [0, 0, 0], gl: [0, 0, 0], rR: [0, 0, 7], rL: [0, 0, -7],
  dR: [-.33, .92, .06], dRe: [-.5, -.1, -1], dRo: [0, -.6, .8], dRn: [1, 0, .1], dL: [.33, .90, .05], dLe: [.5, -.1, -1], dLd: [0, -1, .15], dLn: [-1, 0, 0],
  nR: [-.13, .085, .01], nRk: [-.12, 0, 1], nRy: [-12, 0, 0], nL: [.13, .085, .01], nLk: [.12, 0, 1], nLy: [12, 0, 0], pD: [1, 0, 0], pL: [.22, 0, 0], iz: [0, .06, .15], oc: [0, 0, 0] };
// dRo = kuda gleda glava reketa, dRn = kuda gleda dlan desne; dLd = kuda gledaju prsti leve, dLn = dlan leve; pD/pL = stisak šaka; iz = treptaj, umor, osmeh; oc = pogled
export const POZE = {
  // opušteno, težina na desnoj nozi, reket uz telo
  stoji: { k: [-.022, -.012, 0], kR: [0, 6, 1.8], l1: [1, 0, -.8], l2: [0, -3, -1], gr: [-2, -5, -1.4], vr: [3, 2, 0], gl: [-2, 5, 1], dR: [-.315, .955, .135], dRe: [-.7, 0, -1], dRo: [.10, -.62, .78], dRn: [1, .12, .05], dL: [.285, .885, .075], dLe: [.6, 0, -1], dLd: [-.06, -1, .20], dLn: [-.95, 0, -.30], nR: [-.115, .085, -.02], nRk: [-.20, 0, 1], nRy: [-14, 0, 0], nL: [.155, .085, .075], nLk: [.28, 0, 1], nLy: [20, 0, 0] },
  // za sliku izbliza: reket na ramenu
  portret: { k: [0, -.01, 0], kR: [0, 10, 0], gr: [-2, -8, 0], vr: [3, 4, 0], gl: [-1, 6, 1], rR: [0, 0, 3], dR: [-.300, 1.310, .195], dRe: [-.75, -1, -.2], dRo: [-.34, .86, -.38], dRn: [.35, .3, .9], dL: [.285, .885, .075], dLe: [.6, 0, -1], dLd: [-.06, -1, .20], dLn: [-.95, 0, -.30], nR: [-.12, .085, 0], nL: [.14, .085, .05], iz: [0, .05, .35] },
  // pred servis: bokom ka mreži, loptica u levoj
  ceka: { k: [0, -.025, .01], kR: [0, -30, 0], l1: [3, 0, 0], gr: [6, 0, 0], vr: [4, 10, 0], gl: [2, 16, 0], dL: [.075, 1.045, .395], dLe: [.6, -.4, -.4], dLd: [.02, -.10, 1], dLn: [-.35, .85, 0], dR: [-.245, .965, .255], dRe: [-.8, -.2, -.8], dRo: [.18, -.20, .95], dRn: [.9, 0, -.2], pL: [.42, 0, 0], nL: [.075, .085, .20], nLk: [.15, 0, 1], nLy: [-8, 0, 0], nR: [-.095, .085, -.155], nRk: [-.7, 0, .8], nRy: [-58, 0, 0] },
  spusti: { k: [-.02, -.06, .0], kR: [4, -48, 0], l1: [4, 0, 0], gr: [6, -8, 0], vr: [2, 14, 0], gl: [0, 26, 0], dL: [.080, .955, .345], dLe: [.6, -.4, -.4], dLd: [0, .05, 1], dLn: [0, 1, 0], dR: [-.395, .905, .02], dRe: [-.5, .2, -1], dRo: [-.30, -.80, -.35], dRn: [.7, -.2, .3], pL: [.35, 0, 0], nL: [.075, .085, .20], nLk: [.15, 0, 1], nLy: [-8, 0, 0], nR: [-.095, .085, -.155], nRk: [-.7, 0, .8], nRy: [-58, 0, 0] },
  baci: { k: [-.01, -.05, .02], kR: [-3, -55, -3], l1: [-3, 0, 0], gr: [-6, -12, 4], vr: [-8, 16, 0], gl: [-14, 28, 0], rL: [0, 0, 16], dL: [.105, 1.86, .37], dLe: [.6, -.5, -.2], dLd: [0, 1, .25], dLn: [-.2, -.25, 1], dR: [-.455, 1.20, -.225], dRe: [-.3, -.4, -1], dRo: [-.40, .30, -.86], dRn: [.5, -.5, .4], pL: [.10, 2, 0], nL: [.075, .085, .20], nLk: [.15, 0, 1], nLy: [-8, 0, 0], nR: [-.090, .092, -.12], nRk: [-.6, 0, .9], nRy: [-50, 12, 12] },
  trofej: { k: [.01, -.125, .07], kR: [-7, -58, -5], l1: [-5, 0, 0], l2: [-4, 0, 0], gr: [-10, -14, 6], vr: [-8, 16, 0], gl: [-16, 30, 0], rL: [0, 0, 16], rR: [0, 0, -8], dL: [.10, 1.90, .42], dLe: [.6, -.5, -.2], dLd: [0, 1, .15], dLn: [-.2, -.15, 1], dR: [-.345, 1.565, -.155], dRe: [-.6, -.45, -1], dRo: [.10, .95, .02], dRn: [.6, .1, .8], pL: [.10, 2, 0], nL: [.075, .090, .20], nLk: [.15, 0, 1], nLy: [-8, 6, 6], nR: [-.075, .115, -.03], nRk: [-.3, 0, 1], nRy: [-42, 26, 26] },
  petlja: { k: [.0, .02, .10], kR: [-3, -36, -5], l1: [-5, 0, 0], l2: [-3, 0, 0], gr: [-10, 2, 6], vr: [-8, 14, 0], gl: [-15, 22, 0], rL: [0, 0, 6], rR: [0, 0, -14], dL: [.20, 1.52, .36], dLe: [.6, -.5, -.2], dLd: [-.3, .6, .4], dLn: [-.5, -.4, .6], dR: [-.205, 1.655, -.20], dRe: [-.9, .55, -.25], dRo: [-.10, -.94, -.30], dRn: [.9, .1, .2], pL: [.35, 0, 0], nL: [.075, .105, .20], nLk: [.15, 0, 1], nLy: [-8, 20, 20], nR: [-.075, .15, -.05], nRk: [-.3, 0, 1], nRy: [-36, 38, 30] },
  udar: { k: [.0, .115, .16], kR: [4, 8, -9], l1: [3, 0, -3], l2: [2, 0, -3], gr: [4, 14, -6], vr: [-8, -4, 4], gl: [-16, -8, 6], rR: [0, 0, -26], rL: [0, 0, -4], dL: [.10, 1.29, .30], dLe: [.9, -.6, 0], dLd: [-.8, .2, .3], dLn: [0, -.3, -1], dR: [-.105, 2.145, .30], dRe: [-.9, .2, .2], dRo: [.16, .92, .34], dRn: [.1, -.35, .94], pL: [.5, 0, 0], nL: [.075, .175, .19], nLk: [.15, 0, 1], nLy: [-6, 52, 24], nR: [-.10, .27, -.22], nRk: [-.2, -.2, 1], nRy: [-14, 62, 20] },
  prati: { k: [.02, .0, .27], kR: [16, 26, -4], l1: [9, 4, 0], l2: [8, 4, 0], gr: [12, 14, 0], vr: [-10, -8, 0], gl: [-14, -14, 0], rR: [0, 0, -4], dL: [.235, 1.13, .28], dLe: [.9, -.2, -.6], dLd: [-.6, 0, .6], dLn: [-.3, -.2, -1], dR: [.005, 1.17, .78], dRe: [-1, .2, 0], dRo: [.30, -.66, .60], dRn: [.75, -.35, -.55], pL: [.4, 0, 0], nL: [.085, .088, .32], nLk: [.15, 0, 1], nLy: [-4, 4, 4], nR: [-.10, .34, -.16], nRk: [-.1, -.3, 1], nRy: [-8, 66, 10] },
  zavrsi: { k: [.0, -.055, .30], kR: [14, 30, 0], l1: [8, 5, 0], l2: [6, 5, 0], gr: [8, 14, 0], vr: [-10, -14, 0], gl: [-10, -18, 0], dL: [.27, 1.05, .40], dLe: [.9, -.2, -.6], dLd: [-.4, 0, .8], dLn: [-.5, -.5, -.6], dR: [.17, .985, .60], dRe: [-1, .1, .3], dRo: [.80, -.48, -.10], dRn: [.1, -.4, -.9], pL: [.3, 0, 0], nL: [.10, .085, .30], nLk: [.15, 0, 1], nLy: [0, 0, 0], nR: [-.13, .10, .46], nRk: [-.1, 0, 1], nRy: [-6, -8, 0] },
  stisni: { k: [0, -.05, .02], kR: [6, 14, 0], l1: [3, 0, 0], gr: [6, 10, 0], vr: [2, -6, 0], gl: [4, -10, 0], dL: [.20, 1.12, .32], dLe: [.6, -1, -.6], dLd: [-.1, .9, .5], dLn: [-.9, 0, -.1], dR: [-.33, .93, .10], dRe: [-.7, 0, -1], dRo: [.05, -.6, .8], pL: [1.5, 0, 0], nR: [-.13, .085, -.06], nL: [.13, .085, .14], iz: [0, .3, .4] },
  slavi: { k: [0, .0, .02], kR: [-3, 14, 0], l1: [-3, 0, 0], gr: [-6, 12, -4], vr: [-6, -6, 0], gl: [-8, -10, 0], rL: [0, 0, 10], dL: [.235, 1.62, .235], dLe: [.7, -1, -.1], dLd: [-.05, 1, .16], dLn: [-.55, .20, -.80], dR: [-.33, .95, .10], dRe: [-.7, 0, -1], dRo: [.05, -.5, .85], pL: [1.5, 0, 0], nR: [-.13, .085, -.06], nL: [.13, .085, .14], iz: [0, .12, 1], oc: [0, 0, .6] },
  spreman: { k: [0, -.115, .03], kR: [14, 0, 0], l1: [7, 0, 0], gr: [6, 0, 0], vr: [-8, 0, 0], gl: [-12, 0, 0], dR: [-.115, 1.015, .425], dRe: [-1, -.5, -.3], dRo: [.35, .42, .84], dRn: [.8, .3, -.4], dL: [.105, 1.10, .50], dLe: [1, -.5, -.3], dLd: [-.45, .35, .80], dLn: [-.7, -.2, -.3], pL: [.45, 0, 0], nR: [-.215, .085, -.01], nRk: [-.35, 0, 1], nL: [.215, .085, -.01], nLk: [.35, 0, 1] },
  zakasni: { k: [-.26, -.20, .10], kR: [14, -34, 10], l1: [6, 0, 5], l2: [4, 0, 5], gr: [4, -10, 5], vr: [-6, 6, -6], gl: [-8, 8, -8], rR: [0, 0, 4], dR: [-.80, .92, .36], dRe: [-.3, -1, -.4], dRo: [-.85, .10, .48], dRn: [.4, 0, .9], dL: [.12, 1.12, .12], dLe: [.8, -.4, -.8], dLd: [.7, .2, .3], dLn: [0, -1, 0], pL: [.15, 3, 0], nR: [-.52, .085, .20], nRk: [-.5, 0, .9], nRy: [-46, 0, 0], nL: [.20, .115, -.08], nLk: [0, 0, 1], nLy: [6, 28, 26], iz: [0, 0, 0], oc: [0, 0, .7] },
  // Stari ja: pogrbljen nad telefonom; nervozan kad gubi; zavaljen kad vodi
  miran: { k: [.02, -.03, .055], kR: [-7, 4, -2], l1: [6, 0, 0], l2: [10, 0, 1], gr: [17, 0, 2], vr: [22, 0, 0], gl: [13, 0, 2], rR: [0, 12, 4], rL: [0, -12, -4], dL: [.095, 1.165, .315], dLe: [.6, -1, -.3], dLd: [-.35, .28, .78], dLn: [-.15, .82, -.42], dR: [-.300, .895, .12], dRe: [-.6, 0, -1], dRo: [-.05, -.86, .42], dRn: [1, .1, .1], pL: [.30, 0, 0], nR: [-.115, .085, -.02], nRy: [-18, 0, 0], nL: [.155, .085, .06], nLk: [.25, 0, 1], nLy: [24, 0, 0], iz: [0, .55, 0], oc: [0, -12, 0] },
  nervozan: { k: [0, -.035, .02], kR: [2, 0, 0], l1: [6, 0, 0], l2: [6, 0, 0], gr: [10, 6, 0], vr: [8, 4, 0], gl: [-8, 6, 4], rL: [0, -8, 14], rR: [0, 8, 10], dL: [.105, 1.595, .10], dLe: [1, -.1, .3], dLd: [-.62, .75, .05], dLn: [-.75, -.6, .1], dR: [-.285, .92, .16], dRe: [-.6, 0, -1], dRo: [.05, -.70, .70], dRn: [1, .1, .1], pL: [.18, 3, 0], nR: [-.12, .085, -.02], nRk: [.05, 0, 1], nRy: [-4, 0, 0], nL: [.12, .085, .05], nLk: [-.05, 0, 1], nLy: [4, 0, 0], iz: [0, 0, -.7], oc: [0, 0, 1] },
  zavaljen: { k: [-.03, -.02, .075], kR: [-13, 4, 3], l1: [2, 0, 0], l2: [4, 0, -2], gr: [2, 0, -3], vr: [12, 0, 0], gl: [2, -4, 5], rR: [0, 8, 6], rL: [0, -8, -2], dL: [.115, 1.215, .285], dLe: [.7, -1, -.3], dLd: [-.35, .40, .72], dLn: [-.15, .74, -.55], dR: [-.36, 1.015, .10], dRe: [-1, .1, -.6], dRo: [-.30, .86, -.26], dRn: [.5, .1, .8], pL: [.30, 0, 0], nR: [-.11, .085, .0], nRy: [-16, 0, 0], nL: [.20, .085, .17], nLk: [.35, 0, 1], nLy: [34, 0, 0], iz: [0, .45, .9], oc: [0, -8, .4] },
};
// pokreti: [sekunda, poza, kako se stiže]
export const POKRETI = {
  servis: [[0, 'ceka'], [.17, 'spusti'], [.40, 'baci', 'prav'], [.56, 'trofej', 'spor'], [.66, 'petlja', 'brz'], [.72, 'udar', 'prav'], [.84, 'prati', 'prav'], [1.0, 'zavrsi', 'spor'], [1.12, 'zavrsi'], [1.45, 'ceka']],
  slavlje: [[0, 'stoji'], [.22, 'stisni'], [.46, 'slavi', 'spor'], [.66, 'stisni'], [.86, 'slavi', 'spor'], [1.15, 'slavi'], [1.6, 'stoji']],
};
const D = Math.PI / 180, spoji = (a) => { const o = {}; for (const k in OSN) o[k] = (a[k] || OSN[k]).slice(); return o; }, mesaj = (a, b, t) => { const o = {}; for (const k in OSN) o[k] = a[k].map((v, i) => v + (b[k][i] - v) * t); return o; };
export const poza = (a) => spoji(typeof a === 'string' ? POZE[a] : a), izmedju = mesaj;
export function traka(kljucevi, t) { // [[vreme, poza, 'mek'|'brz'|'spor']...] -> poza u trenutku t
  if (t <= kljucevi[0][0]) return poza(kljucevi[0][1]); for (let i = 1; i < kljucevi.length; i++) if (t < kljucevi[i][0]) { const [a, p] = kljucevi[i - 1], [b, q, v = 'mek'] = kljucevi[i], u = (t - a) / (b - a), e = v === 'brz' ? u * u : v === 'spor' ? 1 - (1 - u) ** 2 : v === 'prav' ? u : u * u * (3 - 2 * u); return mesaj(poza(p), poza(q), e); } return poza(kljucevi.at(-1)[1]);
}
const okvir = (a, b) => { const x = a.clone().normalize(), z = new V3().crossVectors(x, b).normalize(), y = new V3().crossVectors(z, x); return new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }, uKvat = (a1, b1, a2, b2) => okvir(a2, b2).multiply(okvir(a1, b1).invert());
const eul = (a) => new Q4().setFromEuler(new THREE.Euler(a[0] * D, a[1] * D, a[2] * D, 'YXZ'));

export function napravi(d, { nivo = 0, misici = {}, kosa = 0, umor = 0, stari = false } = {}) {
  const kost = {}, kosti = d.kosti.map((k) => { const b = new THREE.Bone(); b.name = k; return kost[k] = b; }), P = d.poz.map(v3), I = Object.fromEntries(d.kosti.map((k, i) => [k, i])), grupa = new THREE.Group(); let koren;
  kosti.forEach((b, i) => { const o = d.otac[i]; b.position.copy(P[i]); if (o >= 0) { b.position.sub(P[o]); kosti[o].add(b); } else koren = b; }); grupa.add(koren); grupa.updateMatrixWorld(true); const skelet = new THREE.Skeleton(kosti), del = {};
  const dodaj = (ime, mat, o = {}) => { const g = d.geo[ime]; if (!g) return null; const m = new THREE.SkinnedMesh(g, mat); m.bind(skelet, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = o.senka !== false; m.receiveShadow = o.prima !== false; grupa.add(m); del[ime] = m; return m; };
  const kruto = (ime, mat, senka = true) => { const m = new THREE.Mesh(d.geo[ime], mat); m.castShadow = senka; m.receiveShadow = true; return m; };
  const ten = new THREE.Color().setRGB(...d.ten.map((v) => v / 255), THREE.SRGBColorSpace), bela = '#e9e7e0', tamna = '#24345a', ima = (n) => nivo >= n && !stari, B = BOJE;
  dodaj('glava', kozaSjaj(new THREE.MeshPhysicalMaterial({ map: d.koza, ...KOZA })), { }); const telo = kozaSjaj(new THREE.MeshPhysicalMaterial({ color: ten, vertexColors: true, ...KOZA, roughness: .52 })); dodaj('sake', telo);
  if (stari) { const du = '#8a8f98', tr = '#2b3142'; dodaj('duks', tkanina(du, { tip: 3 })); dodaj('duks_kragna', tkanina(du, { rebra: 520 })); dodaj('kapuljaca', tkanina(du)); dodaj('vrpce', gladak('#e4e2da', .9)); dodaj('trenerka', tkanina(tr, { tip: 3 })); }
  else { dodaj('ruke', telo); dodaj('sija', telo); dodaj('noge', telo); dodaj('majica', tkanina(bela, { tip: 1, pruga: ima(3) ? B[3] : null })); dodaj('kragna', tkanina(ima(3) ? B[3] : bela, { rebra: 520 })); dodaj('sorc', tkanina(tamna, { tip: 2, pruga: bela, rap: .8 })); }
  dodaj('carape', tkanina('#f1f0ec')); dodaj('patike', patikaMat(d, stari ? '#d9d5cb' : '#f6f5f1', ima(4) ? B[4] : stari ? '#a8a69e' : '#c9ced8')); dodaj('pertle', gladak(ima(4) ? '#ffffff' : '#ececec', .9));
  if (!stari) {
    dodaj('sat', gladak('#1b1e26', .45)); dodaj('sat_staklo', gladak('#0b0f18', .12, { clearcoat: 1 }), { senka: false });
    if (ima(1) && !ima(5)) dodaj('traka', tkanina(B[1], { rebra: 0 })); if (ima(2)) dodaj('znojnica', tkanina(B[2], { rebra: 420 })); if (ima(5)) dodaj('kacket', tkanina(B[5], { rap: .85 }));
    if (ima(6)) { dodaj('naocare', gladak(B[6], .35, { clearcoat: .6 })); dodaj('stakla', gladak('#0d1a33', .05, { clearcoat: 1, transparent: true, opacity: .90, envMapIntensity: 2.2, side: THREE.DoubleSide, specularIntensity: 1 }), { senka: false }); }
    if (ima(7)) { dodaj('kais', tkanina(B[7], { rebra: 260 })); dodaj('torba', torbaMat(B[7])); }
  }
  const ram = stari ? '#9aa1ad' : B[0]; dodaj('reket_ram', ramMat(ram)); dodaj('reket_drska', gladak('#22252d', .85)); dodaj('reket_zice', gladak('#f2f2ee', .5), { senka: true });
  const nosac = (k, o) => { kost[k].add(o); o.position.sub(P[I[k]]); return o; };
  const oci = d.oci.map((o) => { const g = new THREE.SphereGeometry(o[3], 40, 28), a = g.attributes, uv = a.uv; g.rotateX(Math.PI / 2); for (let i = 0; i < uv.count; i++) { const x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i); uv.setXY(i, z > -.0002 ? .5 + x / (2.1 * o[3]) : .03, z > -.0002 ? .5 + y / (2.1 * o[3]) : .5); } const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: d.oko, roughness: .35, clearcoat: 1, clearcoatRoughness: .04 })); m.receiveShadow = true; m.position.set(o[0], o[1], o[2]); return nosac('head', m); });
  const kose = dlake(d.dlake, new V3(.0313, .2796, .102)); kose.position.set(...d.glava); nosac('head', kose); const uk = kose.material.uniforms; uk.uKosa.value = stari ? .85 : kosa; uk.uNered.value = stari ? 1 : 0; uk.uKapa.value = ima(5) ? 2 : ima(1) ? 1 : 0;
  const lopta = kruto('loptica', loptaMat()); lopta.visible = ima(8); grupa.add(lopta); let pehar = null; if (ima(9)) { pehar = new THREE.Group(); const zl = gladak(B[9], .22, { metalness: 1, envMapIntensity: 1.8, side: THREE.DoubleSide }); pehar.add(kruto('pehar', zl), kruto('pehar_postolje', gladak('#1b1d24', .35, { clearcoat: .7 }))); grupa.add(pehar); }
  let telefon = null; if (stari && d.geo.telefon) { telefon = new THREE.Group(); telefon.add(kruto('telefon', gladak('#15171c', .3, { metalness: .3 })), kruto('telefon_ekran', new THREE.MeshBasicMaterial({ color: '#a9cdf5' }), false)); grupa.add(telefon); }
  const M = { grudi: 0, ledja: 0, ramena: 0, ruke: 0, noge: 0, ...misici }; const oblik = (o) => { for (const m of Object.values(del)) { const k = m.geometry.userData.morf; if (k) k.forEach((n, i) => { if (n in o) m.morphTargetInfluences[i] = o[n]; }); } }; oblik(M); // jači si i kad malo treniraš
  const bind = (k) => P[I[k]], smer = (a, b) => bind(b).clone().sub(bind(a)), rep = (k) => v3(d.rep[I[k]]), [hv, osa] = d.reket.map(v3);
  const ST = {}; for (const [s, z] of [['l', 1], ['r', -1]]) { const go = smer('upperarm_' + s, 'lowerarm_' + s), po = smer('lowerarm_' + s, 'hand_' + s), bu = smer('thigh_' + s, 'calf_' + s), li = smer('calf_' + s, 'foot_' + s), pr = smer('hand_' + s, 'middle_01_' + s).normalize(), zg = smer('pinky_01_' + s, 'index_01_' + s).normalize(); let dl = new V3().crossVectors(pr, zg).normalize(); const kr = rep('middle_03_' + s).sub(bind('middle_01_' + s)); if (dl.dot(kr) < 0) dl.negate();
    const zgib = new V3().crossVectors(zg, pr); const sg = zgib.dot(dl) > 0 ? 1 : -1; ST[s] = { go, po, bu, li, pr, zg, dl, sg, hA: new V3().crossVectors(go, po).normalize(), hN: new V3(-1, 0, 0), st: smer('foot_' + s, 'ball_' + s).setY(0).normalize() }; }
  const svet = (k, q) => { const b = kost[k]; b.parent.updateWorldMatrix(true, false); const r = b.parent.getWorldQuaternion(new Q4()); b.quaternion.copy(r.invert().multiply(gr0.clone().multiply(q))); b.updateWorldMatrix(false, false); }; const gr0 = new Q4();
  const mesto = (k) => kost[k].getWorldPosition(new V3()), uL = (v) => grupa.worldToLocal(v);
  function ud(koren, A, Bv, cilj, pol, sek) { // dve kosti: smerovi gornje i donje kad vrh treba da bude u cilju
    const a = A.length(), b = Bv.length(), v = cilj.clone().sub(koren), L = Math.min(v.length(), (a + b) * .9995), u = v.normalize(), c = Math.min(1, Math.max(-1, (a * a + L * L - b * b) / (2 * a * L))), p = pol.clone().addScaledVector(u, -pol.dot(u)).normalize(), g = u.clone().multiplyScalar(c).addScaledVector(p, Math.sqrt(1 - c * c)), kr = koren.clone().addScaledVector(g, a), dl = koren.clone().addScaledVector(u, L).sub(kr).normalize(), h = new V3().crossVectors(g, dl); if (h.lengthSq() < 1e-8) h.crossVectors(g, p).negate(); return [g, dl, h.normalize()]; }
  const savij = (s, j, sir) => { const { zg, pr, dl, sg } = ST[s], o = zg.clone().multiplyScalar(-sg * -1), f = (k, u, os) => kost[k] && kost[k].quaternion.setFromAxisAngle(os, u * D); const osa_ = o;
    ['index', 'middle', 'ring', 'pinky'].forEach((n, i) => { const r = 1 + .06 * i, jac = Math.min(1, j) + Math.max(0, j - 1) * .3, sp = new Q4().setFromAxisAngle(dl, (1.5 - i) * sir * D); f(`${n}_01_${s}`, 58 * jac * r, osa_); kost[`${n}_01_${s}`].quaternion.premultiply(sp); f(`${n}_02_${s}`, 74 * jac * r, osa_); f(`${n}_03_${s}`, 46 * jac, osa_); });
    const pa = smer(`thumb_01_${s}`, `thumb_02_${s}`).normalize(), ot = new V3().crossVectors(pa, dl).normalize(); const us = new V3().crossVectors(pa, pr).normalize(); f(`thumb_01_${s}`, 8 + 34 * Math.min(1, j) - 16 * Math.max(0, j - 1), ot); kost[`thumb_01_${s}`].quaternion.premultiply(new Q4().setFromAxisAngle(us, (30 - 8 * j) * D)); f(`thumb_02_${s}`, 6 + 36 * j, ot); f(`thumb_03_${s}`, 8 + 40 * j, ot); };
  function postavi(p) {
    if (umor && !stari) { p = spoji(p); p.k[1] -= .012 * umor; p.gr[0] += 9 * umor; p.vr[0] += 11 * umor; p.gl[0] += 5 * umor; p.rR[2] += 4 * umor; p.rL[2] -= 4 * umor; } // posle loše noći ramena i glava padnu
    gr0.copy(grupa.getWorldQuaternion(new Q4())); const pe = kost.pelvis, mk = I.pelvis; pe.position.copy(P[mk]).sub(P[d.otac[mk]]).add(v3(p.k)); pe.quaternion.copy(eul(p.kR)); for (const [k, a] of [['spine_01', p.l1], ['spine_02', p.l2], ['spine_03', p.gr], ['neck_01', p.vr], ['head', p.gl]]) kost[k].quaternion.copy(eul(a));
    kost.clavicle_r.quaternion.copy(eul(p.rR)); kost.clavicle_l.quaternion.copy(eul(p.rL)); grupa.updateMatrixWorld(true);
    for (const s of ['r', 'l']) { const S = s.toUpperCase(), o = ST[s];
      const [g, dn, h] = ud(uL(mesto('upperarm_' + s)), o.go, o.po, v3(p['d' + S]), v3(p['d' + S + 'e'])); svet('upperarm_' + s, uKvat(o.go, o.hA, g, h)); svet('lowerarm_' + s, uKvat(o.po, o.hA, dn, h));
      if (s === 'r') svet('hand_r', uKvat(osa, o.dl, v3(p.dRo), v3(p.dRn))); else svet('hand_l', uKvat(o.pr, o.dl, v3(p.dLd), v3(p.dLn)));
      const [bu, li, h2] = ud(uL(mesto('thigh_' + s)), o.bu, o.li, v3(p['n' + S]), v3(p['n' + S + 'k'])), hb = new V3(1, 0, 0), h3 = h2.dot(hb) < 0 ? h2.negate() : h2; svet('thigh_' + s, uKvat(o.bu, hb, bu, h3)); svet('calf_' + s, uKvat(o.li, hb, li, h3));
      const [ug, nag, pre] = p['n' + S + 'y'], y0 = Math.atan2(o.st.x, o.st.z) / D; svet('foot_' + s, eul([nag, ug - y0, 0])); kost['ball_' + s].quaternion.setFromAxisAngle(new V3(o.st.z, 0, -o.st.x), -pre * D); savij(s, p[s === 'r' ? 'pD' : 'pL'][0], p[s === 'r' ? 'pD' : 'pL'][1]); }
    const [tr, um, os] = p.iz; oblik({ treptaj: tr * .94, umor: um + (stari ? .55 : umor * .75), osmeh: os, obrve: p.oc[2] }); uk.uTreptaj.value = Math.min(1, tr + um * .3); oci.forEach((o) => o.rotation.set(-p.oc[1] * D, p.oc[0] * D, 0, 'YXZ'));
    grupa.updateMatrixWorld(true); if (lopta.visible && !lopta.userData.slobodna) lopta.position.copy(uSaci('l', .034, .048)); if (telefon) { telefon.visible = p.iz[1] > .4; const q = kost.hand_l.getWorldQuaternion(new Q4()).premultiply(gr0.clone().invert()), o = ST.l; telefon.position.copy(uSaci('l', .020, .060)); const pr = o.pr.clone().applyQuaternion(q), dl = o.dl.clone().applyQuaternion(q); telefon.quaternion.copy(okvir(new V3().crossVectors(pr, dl), pr)); } if (pehar) pehar.position.set(.46, 0, .10);
  }
  const uSaci = (s, od, duz) => { const o = ST[s], b = kost['hand_' + s], q = b.getWorldQuaternion(new Q4()); return uL(b.getWorldPosition(new V3()).add(o.dl.clone().multiplyScalar(od).addScaledVector(o.pr, duz + .045).applyQuaternion(q))); };
  const vrhReketa = (u = .505) => uL(hv.clone().addScaledVector(osa, u).sub(bind('hand_r')).applyMatrix4(kost.hand_r.matrixWorld));
  postavi(poza('stoji')); return { grupa, del, kost, postavi, oblik, lopta, telefon, pehar, kose, uSaci, vrhReketa, mesto: (k) => uL(mesto(k)), otpusti() { skelet.dispose(); for (const m of Object.values(del)) m.material.dispose(); kose.material.dispose(); } };
}
function ramMat(boja) { const m = gladak(boja, .28, { clearcoat: 1, clearcoatRoughness: .12 }); return m; }
function torbaMat(boja) { const m = tkanina('#1f2a3f', { rap: .7 }), pre = m.onBeforeCompile; m.customProgramCacheKey = () => 'torba'; m.userData.u.uPruga.value.set(boja);
  m.onBeforeCompile = (s) => { pre(s); s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb *= 1. - .32 * sav;', 'float vv = vTk.y, uu = fract(vTk.x + .25); diffuseColor.rgb = mix(diffuseColor.rgb, uPruga, max(tr(vv - .30, .035), tr(vv - .80, .012))); sav = max(tr(abs(uu - .5) - .235, .004), tr(abs(vv - .30) - .043, .002)); diffuseColor.rgb *= 1. - .6 * sav;'); }; return m; }
