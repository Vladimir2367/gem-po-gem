// 3D lik: ti (i „stari ja“) kao prava figura sa kostima, mišićima, tkaninom i dlakama. Modeli nastaju u alati/lik-3d.
import * as THREE from './three/three.module.js';
import { HVAT, napraviPehar } from './pehar.js';
import { HOD, KLJUCEVI, TRK } from './koraci.js';
import { zivaTkanina } from './tkanina3d.js';
import { ZAMAH_KLJUC, ZAMASI, STEPENI } from './zamasi.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, v3 = (a) => new V3(a[0], a[1], a[2]), st = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
// Šta lik nosi: { majica: { kroj: 'rukav' | 'bez', tip, boja, b1, b2, rukav, okov }, sorc: { boja, pruga }, patike: { osn, boja, pertle }, carape: { boja, pruga }, reket: { ram, zice, drska },
// traka, znojnica, sat, lancic, torba: boja ili null, pehar: { medalja, natpis }, lopta: true/false }. Komadi i boje su u ormar.js; ovde je samo ono što se podrazumeva.
export const OSNOVNO = { majica: { kroj: 'rukav', tip: 0, boja: '#e9e7e0' }, sorc: { boja: '#24345a', pruga: '#e9e7e0' }, patike: { osn: '#f6f5f1', boja: '#c9ced8' }, carape: { boja: '#f1f0ec' }, reket: { ram: '#ff5f3c' }, sat: '#1b1e26' };

/* ---------- svetlo za sve materijale ---------- */
{ const C = THREE.ShaderChunk, z = (k, a, b) => { if (!C[k].includes(a)) throw new Error('three: ' + k); C[k] = C[k].replace(a, b); };
  // zat = koliko je tačka zaklonjena (izračunato unapred): udubljenja su tamnija, ali u boji same površine
  C.skinning_pars_vertex = '#define IMA_ZAT\nattribute float zat; varying float vZat;\n' + C.skinning_pars_vertex; C.begin_vertex += '\n#ifdef IMA_ZAT\n vZat = zat;\n#endif'; C.aomap_pars_fragment += '\nvarying float vZat;';
  C.aomap_fragment = `{ float o = 1. - vZat; vec3 b = diffuseColor.rgb, k = max(vec3(o), ((o * (2.0404 * b - .3324) - 4.7951 * b + .6417) * o + 2.7552 * b + .6903) * o); reflectedLight.indirectDiffuse *= k; reflectedLight.directDiffuse *= mix(vec3(1.), k, .4);
    float sj = clamp(o * o + .1, 0., 1.); reflectedLight.indirectSpecular *= sj; reflectedLight.directSpecular *= sj; }\n` + C.aomap_fragment;
  // meka senka: 20 uzoraka umesto 5, bez zrna
  const p = C.shadowmap_pars_fragment, i = p.indexOf('shadow = (\n'), j = p.indexOf(') * 0.2;', i); if (i < 0 || j < 0) throw new Error('three: senka'); C.shadowmap_pars_fragment = p.slice(0, i) + 'shadow = 0.; for (int i = 0; i < 20; i ++) shadow += texture(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(i, 20, phi) * radius, shadowCoord.z)); shadow *= .05;' + p.slice(j + 8);
}

/* ---------- učitavanje ---------- */
function raspakuj(buf, uz = null) { // uz = već učitan model: fajl nosi samo dodatne poze tkanine
  const n = new Uint32Array(buf, 0, 1)[0], z = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o0 = 4 + n, geo = {}, u8 = new Uint8Array(buf, o0);
  for (const [o, n, k, w] of z.blok) { // polja su zapisana koordinata po koordinata, kao razlike (vidi upis() u spakuj.py)
    const t = u8.slice(o, o + n * w), c = w === 2 ? new Uint16Array(buf, o0 + o, n) : u8.subarray(o, o + n); let i = 0;
    for (let a = 0; a < k; a++) for (let j = a, v = 0; j < n; j += k, i++) { const d = w === 2 ? t[i] | t[i + n] << 8 : t[i]; c[j] = v += d >>> 1 ^ -(d & 1); }
  }
  if (uz) { for (const d of z.poze) { const g = uz.geo[d.ime]; if (!g || g.attributes.position.count !== d.n) throw new Error('poze: ' + d.ime); for (const [k, [o, s]] of Object.entries(d.poze)) { const a = new Int16Array(buf, o0 + o, d.n * 3), b = new Float32Array(d.n * 3); for (let i = 0; i < b.length; i++) b[i] = a[i] * s; (g.userData.poze ??= {})[k] = b; } } return uz; }
  for (const d of z.delovi) {
    const g = new THREE.BufferGeometry(), N = d.n, f = (T, o, k) => new T(buf, o0 + o, k), A = (ime, niz, k, nor) => g.setAttribute(ime, new THREE.BufferAttribute(niz, k, nor));
    const mesta = ([o, s, lo]) => { const q = f(Uint16Array, o, N * 3), P = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) P[i] = lo[i % 3] + q[i] * s; return P; };
    A('position', mesta(d.p), 3); if (d.mir) A('mir', mesta(d.mir), 3); else if ('mera' in d || ['ruke', 'rame', 'trup', 'noge'].includes(d.ime)) g.setAttribute('mir', g.attributes.position); /* mesto na kroju: šara ostaje na tkanini i kad se ona nabere */ A('normal', f(Int8Array, d.nor, N * 3), 3, true); A('skinIndex', f(Uint8Array, d.si, N * 4), 4); A('skinWeight', f(Uint8Array, d.sw, N * 4), 4, true); g.setIndex(new THREE.BufferAttribute(f(Uint16Array, d.i[0], d.i[1]), 1));
    const sk = (ime, T, o, k, m) => { const a = f(T, o, N * k), b = new Float32Array(N * k); for (let i = 0; i < b.length; i++) b[i] = a[i] / m; A(ime, b, k); };
    if ('uv' in d) sk('uv', Int16Array, d.uv, 2, 8191); if ('boja' in d) sk('color', Uint8Array, d.boja, 3, 200); if ('mera' in d) sk('mera', Int16Array, d.mera, 2, 40000);
    if ('ao' in d) A('zat', f(Uint8Array, d.ao, N).map((v) => 255 - v), 1, true);
    const pom = ([o, s]) => { const a = f(Int16Array, o, N * 3), b = new Float32Array(N * 3); for (let i = 0; i < b.length; i++) b[i] = a[i] * s; return b; }, sve = (o) => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, pom(v)]));
    g.userData.morf = sve(d.morf); g.userData.poze = sve(d.poze);
    if (d.izrazi) { const im = g.userData.izrazi = Object.keys(d.izrazi); g.morphTargetsRelative = true; g.morphAttributes.position = im.map((k) => new THREE.BufferAttribute(pom(d.izrazi[k]), 3)); g.morphAttributes.normal = im.map((k) => { const e = f(Int8Array, d.izrazi[k][2], N * 3), c = new Float32Array(N * 3); for (let i = 0; i < c.length; i++) c[i] = e[i] / 127; return new THREE.BufferAttribute(c, 3); }); }
    geo[d.ime] = g;
  }
  return { ...z, geo };
}
const PUT = new URL('.', import.meta.url).href;
export const uzmi = (f) => fetch(f).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }).then((b) => { const [x, y] = new Uint8Array(b, 0, 2); return x === 31 && y === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }); // neki serveri .gz sami otpakuju
// Dva modela istog lika: laki (mali/, pravi ga alati/lik-3d/mali.mjs) je za sve što se kreće na ekranu, a pun samo za snimak nedelje.
const _pod = {}, _dop = {}, mapa = (f, boja) => new THREE.TextureLoader().loadAsync(f).then(async (t) => { await t.image.decode?.().catch(() => {}); /* raspakovana slika ne zadržava prvo crtanje */ t.flipY = true; if (boja) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
/** Tkanina za dodatne poze: poseban fajl, učita se tek kad zatreba. Udarci su za duel (forhend, bekhend, stav pred lopticu), pehar za dodelu kupa. */
const dopuna = (f, pun) => _dop[f + pun] ||= Promise.all([ucitaj(null, pun), uzmi(PUT + (pun || f.startsWith('vezbe/') ? '' : 'mali/') + f)]).then(([d, b]) => raspakuj(b, d)).catch((e) => { _dop[f + pun] = null; throw e; });
export const ucitajUdarce = (pun = false) => dopuna('udarci.gz', pun), ucitajPehar = (pun = false) => dopuna('pehar.gz', pun), ucitajHod = (pun = false) => dopuna('hod.gz', pun).catch(() => ucitaj(null, pun)); // bez tkanine za korak hoda se u mirnoj odeći
/** Tkanina i koža za jednu vežbu (pet trenutaka ponavljanja, vidi trenuci()); učita se kad se vežba otvori. */
export const VEZBE_PUT = 'vezbe/2/'; // broj raste kad se promeni lik.gz ili pokret: ti fajlovi se posle prvog skidanja ne proveravaju (sw.js, vezbe.js)
export const ucitajVezbu = (fajl) => dopuna(VEZBE_PUT + fajl + '.gz', false), zaboraviVezbu = (fajl) => { delete _dop[VEZBE_PUT + fajl + '.gz' + false]; };
/** Majica bez rukava ima svoju tkaninu; učita se samo kad je neko nosi. */
export const ucitajOdelo = (odela, pun = false) => (odela.some((o) => o?.majica?.kroj === 'bez') ? dopuna('bez.gz', pun).catch(() => ucitaj(null, pun)) : ucitaj(null, pun));
export function ucitaj(stari = null, pun = Boolean(stari)) { // jednom po stranici; `stari` je adresa modela „starog ja“ (samo za pravljenje sličica)
  const o = PUT + (pun ? '' : 'mali/');
  return _pod[pun] ||= Promise.all([uzmi(o + 'lik.gz'), uzmi(o + 'dlake.gz'), mapa(o + 'koza.webp', 1), mapa(o + 'oko.webp', 1), mapa(o + 'patika.webp'), mapa(o + 'patika_n.webp'), stari ? uzmi(stari) : null]).then(([a, b, koza, oko, patika, patikaN, c]) => { const d = raspakuj(a); if (c) Object.assign(d.geo, raspakuj(c).geo); return { ...d, dlake: b, koza, oko, patika, patikaN, mali: !pun }; }).catch((e) => { _pod[pun] = null; throw e; });
}

/* ---------- oblik: mišići i nabori tkanine po pozi; računa se samo kad se promene ---------- */
function normale(P, T, isti, N) { // glatke normale; `isti` spaja temena udvojena na šavu
  N.fill(0); for (let i = 0; i < T.length; i += 3) { const a = isti[T[i]] * 3, b = isti[T[i + 1]] * 3, c = isti[T[i + 2]] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z; }
  for (let i = 0; i < isti.length; i++) { const k = isti[i] * 3; if (k !== i * 3) continue; const d = 1 / (Math.hypot(N[k], N[k + 1], N[k + 2]) || 1); N[k] *= d; N[k + 1] *= d; N[k + 2] *= d; } for (let i = 0; i < isti.length; i++) { const k = isti[i]; if (k !== i) for (let a = 0; a < 3; a++) N[i * 3 + a] = N[k * 3 + a]; }
}
function kroj(g0, M, sufiks = '') { // svaki lik ima svoj oblik; osnovni model ostaje netaknut. sufiks '~' = majica bez rukava ima svoju tkaninu
  const u = g0.userData, saberi = (P, d, w) => { for (let i = 0; i < P.length; i++) P[i] += d[i] * w; }, im = (a) => (sufiks && u.poze?.[a + sufiks] ? a + sufiks : a), T = g0.index.array, P0 = g0.attributes.position.array, n = P0.length / 3;
  if (!u.isti) { const s = new Map(), is = u.isti = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = `${P0[i * 3].toFixed(5)},${P0[i * 3 + 1].toFixed(5)},${P0[i * 3 + 2].toFixed(5)}`; if (!s.has(k)) s.set(k, i); is[i] = s.get(k); } const a = g0.attributes.normal.array, b = u.n0 = new Float32Array(n * 3); normale(P0, T, is, b); for (let i = 0; i < b.length; i++) b[i] = a[i] / 127 - b[i]; } // n0 = zapisana minus izračunata normala, da ivica dela ostane bez šava
  const g = new THREE.BufferGeometry(), B = P0.slice(), P = new Float32Array(B), N = new Float32Array(B.length); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); if (u.izrazi) { g.userData.izrazi = u.izrazi; g.morphAttributes = g0.morphAttributes; g.morphTargetsRelative = true; } /* bez ovoga lice ne trepće */ g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); for (const k in u.morf || {}) if (M[k]) saberi(B, u.morf[k], M[k]);
  const n8 = u.n8 ??= Float32Array.from(g0.attributes.normal.array, (v) => v / 127); let Nm = null; if (u.poze && Object.values(M).some((v) => v)) { const a = g0.attributes.normal.array; Nm = new Float32Array(B.length); normale(B, T, u.isti, Nm); for (let i = 0; i < Nm.length; i++) Nm[i] += u.n0[i] - a[i] / 127; } // koliko mišići zakrenu normale
  let bilo = null; const oblikuj = (t0 = {}) => { const t = { ...t0 }, d = Object.keys(t).filter((a) => t[a] > .002); if (d.length === 2 && u.poze) for (const [a, b] of [d, [d[1], d[0]]]) if (u.poze[im(a + '>' + b)]) { const w = Math.min(t[a], t[b]); t[a] -= w; t[b] -= w; t[a + '>' + b] = 2 * w; break; } // prelaz ide preko svoje sredine, iz iste simulacije
    const k = u.poze ? Object.keys(t).filter((a) => u.poze[im(a)] && t[a] > .002) : [], kl = k.map((a) => a + t[a].toFixed(3)).join(); if (kl === bilo) return; bilo = kl; P.set(B); for (const a of k) saberi(P, u.poze[im(a)], t[a]); if (k.length && k.every((a) => u.nor?.[im(a)])) { let zb = 1; N.fill(0); for (const a of k) { saberi(N, u.nor[im(a)], t[a]); zb -= t[a]; } if (zb > .002) saberi(N, n8, zb); /* poza bez svog pomeraja: ostaje mirovanje */ if (Nm) saberi(N, Nm, 1); } else { normale(P, T, u.isti, N); saberi(N, u.n0, 1); } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  // Normale tkanine u pozi `k` (K = matrice kostiju u njoj): računaju se na telu u toj pozi, pa se vrate u mirovanje. Kad je ruka visoko, tkanina je u mirovanju
  // presavijena, pa bi iz nje izašle fleke. Jednom po pozi, važi za sve likove.
  const normaleZa = (k, K) => {
    const si = g0.attributes.skinIndex.array, sw = g0.attributes.skinWeight.array, D = u.poze[k], X = new Float32Array(n * 3), A = new Float32Array(n * 9), R = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = P0[i * 3] + D[i * 3], y = P0[i * 3 + 1] + D[i * 3 + 1], z = P0[i * 3 + 2] + D[i * 3 + 2];
      for (let a = 0; a < 4; a++) { const w = sw[i * 4 + a] / 255, o = si[i * 4 + a] * 16; if (w) for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) A[i * 9 + c * 3 + r] += w * K[o + c * 4 + r]; X[i * 3 + r] += w * (K[o + r] * x + K[o + 4 + r] * y + K[o + 8 + r] * z + K[o + 12 + r]); } }
    }
    normale(X, T, u.isti, R); const a = new V3(), b = new V3(), c = new V3(), v = new V3(), q = new V3();
    for (let i = 0; i < n; i++) { a.fromArray(A, i * 9); b.fromArray(A, i * 9 + 3); c.fromArray(A, i * 9 + 6); v.fromArray(R, i * 3); const d = a.dot(q.crossVectors(b, c)); if (Math.abs(d) > .02) q.set(q.dot(v), q.crossVectors(c, a).dot(v), q.crossVectors(a, b).dot(v)).multiplyScalar(1 / d).toArray(R, i * 3); }
    saberi(R, u.n0, 1); (u.nor ??= {})[k] = R; bilo = null;
  };
  const osnova = () => { u.mirno ??= P0; const o = B.slice(); const d = u.poze?.[im('stoji')]; if (d) for (let i = 0; i < o.length; i++) o[i] += d[i] * st(1.36, 1.20, P0[i - i % 3 + 1]) * (Math.abs(P0[i - i % 3]) > .235 ? 0 : 1); return o; }; // rame i rukav ostaju po kroju: nabori spuštene ruke bi kad se ona digne otkrili kožu // kako odeća visi u mirnom stajanju, sa njegovim mišićima
  oblikuj(); return { g, u, im, oblikuj, normaleZa, osnova };
}

/* ---------- materijali ---------- */
function kozaSjaj(m, rukav = 0, dig = { value: [0, 0] }, iza = 0) { // svetlo zalazi iza ivice senke, crveno najdalje: koža a ne plastika. dig = koliko su ruke dignute (leva, desna), iza = koliko metara iza tkanine se crta (manje od nule: samo butina ispod šorca; 2: samo rame od šava ka vratu; 3: samo unutrašnja strana nadlaktice, da ne probije majicu kad je ruka povučena nazad)
  const U = { uRukav_: { value: rukav }, uDig: dig, uIza: { value: iza } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    // nadlaktica pod rukavom uvek ide iza tkanine, pa koža ne viri kroz porub ni kad je ruka podignuta (mera je duž nadlaktice od ramena; porub je na 15–19 cm)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uRukav_, uIza; uniform vec2 uDig; attribute vec3 mir;').replace('#include <begin_vertex>', '#include <begin_vertex>\n float duz_ = dot(vec3(abs(mir.x), mir.yz) - vec3(.19, 1.455, -.015), vec3(.451, -.892, .037)); vZat *= 1. - .85 * (mir.x > 0. ? uDig.x : uDig.y) * smoothstep(.150, .070, distance(vec3(abs(mir.x), mir.yz), vec3(.205, 1.365, -.010))); if (uRukav_ > .5) { transformed -= objectNormal * .009 * (1. - smoothstep(.06, .20, duz_)); vZat *= smoothstep(.16, .24, duz_); }').replace('#include <project_vertex>', '#include <project_vertex>\n if (uRukav_ > .5) { vec4 iza = projectionMatrix * (mvPosition - vec4(0., 0., .034 * (1. - smoothstep(.135, .200, duz_)), 0.)); gl_Position.z = iza.z / iza.w * gl_Position.w; } else if (uIza != 0.) { vec4 iza = projectionMatrix * (mvPosition - vec4(0., 0., uIza > 2. ? .03 * (1. - smoothstep(.14, .22, duz_)) * smoothstep(-.005, .025, dot(vec2(abs(mir.x), mir.y) - vec2(.19, 1.455), vec2(-.892, -.451))) : uIza > 1. ? .03 * (1. - smoothstep(0., .016, abs(mir.x) - .190 - .1412 * (1.495 - max(mir.y, 1.30)))) : uIza > 0. ? uIza : -uIza * smoothstep(.605, .655, mir.y), 0.)); gl_Position.z = iza.z / iza.w * gl_Position.w; }');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment
      .replace('vec3 irradiance = dotNL * directLight.color;', `float nl = dot( geometryNormal, directLight.direction );
        vec3 irradiance = dotNL * directLight.color; vec3 meko = saturate( ( vec3( nl ) + vec3( .20, .11, .08 ) ) / vec3( 1.20, 1.11, 1.08 ) ) * directLight.color;`)
      .replace('reflectedLight.directDiffuse += irradiance *', 'reflectedLight.directDiffuse += meko *'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float tamno = smoothstep(.03, .16, dot(diffuseColor.rgb, vec3(.33))); roughnessFactor = mix(1., roughnessFactor, tamno);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= tamno; material.sheenColor *= tamno;');
  };
  return m;
}
const KOZA = { roughness: .48, specularIntensity: .5, sheen: .12, sheenRoughness: .45, sheenColor: new THREE.Color('#ffe3d6') };
// tkanina: sitno tkanje, šavovi i pruge crtaju se iz mera u metrima (mera.x = do pruge/šava, mera.y = do poruba), pa su oštri na svakoj veličini
function tkanina(boja, { tip = 0, pruga = null, rap = .92, sjaj = .35, rebra = 0 } = {}) {
  const c = new THREE.Color(boja), m = new THREE.MeshPhysicalMaterial({ color: c, roughness: rap, sheen: sjaj, sheenRoughness: .6, sheenColor: c.clone().lerp(new THREE.Color('#fff'), .5), specularIntensity: .25, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'tk' + tip + (rebra ? 'r' : '') ; const U = { uPruga: { value: new THREE.Color(pruga || '#000') }, uIma: { value: pruga ? 1 : 0 }, uRebra: { value: rebra } }; m.userData.u = U;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mera; attribute vec3 mir; varying vec2 vMera, vTk; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vMera = mera; vTk = uv; vP = mir;');
    if (tip === 2) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 iza = projectionMatrix * (mvPosition - vec4(0., 0., .03 * smoothstep(.72, .82, mir.y), 0.)); gl_Position.z = iza.z / iza.w * gl_Position.w; }'); // šorts je pri struku uvek iza majice, pa ne viri kroz porub ni kad se telo savije
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vMera, vTk; varying vec3 vP; uniform vec3 uPruga; uniform float uIma, uRebra;
      float tr(float d, float w) { float a = fwidth(d) + 1e-6; return smoothstep(w + a, w - a, abs(d)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float px = max(fwidth(vTk.x), fwidth(vTk.y)) + 1e-6, sit = smoothstep(.0008, .0003, px), sav = 0.;
      diffuseColor.rgb *= 1. - .055 * sit * (.5 + .5 * sin(vTk.x * 2600.) * sin(vTk.y * 2600.));
      ${tip === 1 ? 'float d = abs(vMera.x); if (vMera.x < 5.) diffuseColor.rgb = mix(diffuseColor.rgb, uPruga, uIma * max(tr(vMera.x, .019), max(tr(vMera.x - .031, .0035), tr(vMera.x + .031, .0035)))); if (vMera.x > .7) diffuseColor.rgb = mix(diffuseColor.rgb, uPruga, uIma * tr(vMera.y - .034, .006)); sav = max(tr(vMera.y - .0175, .0006), tr(vMera.y - .0205, .0006)) * step(-.5, sin(vTk.x * 1900.));' : ''}
      ${tip === 2 ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uPruga, tr(vMera.x, .0042) * step(vMera.x, .7)); sav = max(tr(vMera.y - .021, .0007), tr(vMera.y - .0245, .0007)) * step(-.5, sin(vTk.x * 1900.)); sav = max(sav, tr(abs(vMera.x) - .0062, .0006) * step(vMera.x, .7) * .8);' : ''}
      ${tip === 3 ? 'float reb = smoothstep(.052, .049, vMera.y); diffuseColor.rgb *= 1. - .26 * reb * (.5 + .5 * sin(vTk.x * 1400.) * clamp(.0018 / fwidth(vTk.x), 0., 1.)); sav = tr(vMera.y - .052, .0012); if (vMera.x < .5) sav = max(sav, tr(vMera.x, .0011));' : ''}
      ${tip === 4 ? // kačket: šest delova, prošiven obod, znak loptice na čelu (po položaju u mirovanju, jer se uv na čelu preklapa)
        `vec2 kc = vP.xz - vec2(.001, .034); float rk = length(kc), kr = step(vTk.y, .815), du = (fract(atan(kc.x, kc.y) * .95493 + .5) - .5) * 1.0472 * rk; sav = kr * step(.03, vTk.y) * max(tr(du, .0007), .55 * tr(abs(du) - .0042, .0005) * step(-.4, sin(vTk.y * 420.)));
        sav = max(sav, (1. - kr) * .5 * tr((fract((vTk.y - .84) * 42.) - .5) / 42., .0011)); vec2 zn = vec2(vP.x - .001, (vP.y - 1.822) * 1.20); float rz = length(zn), px2 = fwidth(rz) + 1e-6, lz = max(tr(length(zn - vec2(.0245, 0.)) - .0180, .0011), tr(length(zn + vec2(.0245, 0.)) - .0180, .0011));
        if (kr > .5 && vP.z > .05) { sav *= smoothstep(.0165, .0185, rz); diffuseColor.rgb = mix(diffuseColor.rgb, mix(uPruga, vec3(.86, .83, .75), lz), smoothstep(.0165 + px2, .0165 - px2, rz)); }` : ''}
      ${tip === 5 ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uPruga, uIma * tr(vMera.x, .0042));' : ''}
      ${rebra ? 'diffuseColor.rgb *= 1. - .16 * (.5 + .5 * sin(vTk.x * uRebra)) * clamp(1. / (fwidth(vTk.x) * uRebra), 0., 1.);' : ''}
      diffuseColor.rgb *= 1. - .32 * sav; if (!gl_FrontFacing) diffuseColor.rgb *= .55;`); };
  return m;
}
// Majice: svi uzorci su u jednom programu (uTip), pa promena odeće ne prevodi šejder ponovo. vP je mesto na telu u mirovanju, u metrima (x levo, y gore, z napred).
// Šare mesečnih kupova (uTip 14–25). Vraća gde idu prva i druga boja.
const SARE = `
float duz(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, s = b - a; return length(q - s * clamp(dot(q, s) / dot(s, s), 0., 1.)); }
float sluc(vec2 c) { return fract(sin(dot(c, vec2(12.99, 78.23))) * 437.58); }
vec2 sara(int t, vec2 p) {
  float a = 0., b = 0.;
  if (t == 14) { // praznični džemper, pleten petlju po petlju od 8 mm: pahulje, jelke i cik-cak
    vec2 c = floor(vec2(p.x + .004, p.y - 1.) / .008); float y = c.y, u = abs(mod(c.x + 8., 16.) - 8.), v = abs(y - 34.), j = abs(mod(c.x + 5., 10.) - 5.), h = y - 15.;
    if (y == 47. || y == 7.) a = step(mod(c.x, 2.), .5);
    else if (y >= 41. && y <= 44.) a = step(abs(abs(mod(c.x, 6.) - 3.) - (y - 41.)), .1);
    else if (v <= 5.) a = float((u == 0. && v <= 5.) || (v == 0. && u <= 5.) || (u == v && u <= 4.) || (u == 4. && v == 1.) || (v == 4. && u == 1.) || (u == 8. && v <= 1.) || (u == 7. && v == 0.));
    else if (y >= 13. && y <= 26.) { a = 1.; b = float((h == 0. && j < 1.) || (h >= 1. && h <= 8. && j <= (8.6 - h) * .5)); }
    else if (y >= 1. && y <= 4.) a = step(abs(abs(mod(c.x, 6.) - 3.) - (4. - y)), .1);
    else if (y < 0.) a = float(mod(y, 4.) == 0. && mod(c.x + 4. * mod(y / 4., 2.), 8.) == 0.);
  } else if (t == 15) { // pahulje, svaka svoje veličine
    vec2 g = p / .074; g.x += .5 * mod(floor(g.y), 2.); vec2 c = floor(g), q = (fract(g) - .5) * .074; float h = sluc(c), R = .019 + .012 * h; q -= (vec2(fract(h * 7.), fract(h * 13.)) - .5) * .014;
    float f = abs(mod(atan(q.y, q.x) + h * 3. + .5236, 1.0472) - .5236); vec2 s = length(q) * vec2(cos(f), sin(f)), k = vec2(.5, .866) * R;
    a = step(min(duz(s, vec2(0.), vec2(R, 0.)), min(duz(s, vec2(R * .48, 0.), vec2(R * .48, 0.) + k * .36), duz(s, vec2(R * .76, 0.), vec2(R * .76, 0.) + k * .20))), .0017);
    vec2 e = p / .031; c = floor(e); h = sluc(c + 5.); b = step(length((fract(e) - .5) * .031 - (vec2(h, fract(h * 9.)) - .5) * .018), .0021) * step(.45, h) * step(R + .003, length(q));
  } else if (t == 16) { // karo
    vec2 g = vec2(p.x / .092, (p.y - 1.21) / .135); float u = g.x + g.y, v = g.x - g.y; a = step(mod(floor(u), 2.), .5) * step(mod(floor(v), 2.), .5);
    b = step(min(abs(fract(u) - .5), abs(fract(v) - .5)), .0165) * step(.32, fract((abs(fract(u) - .5) < abs(fract(v) - .5) ? v : u) * 9.));
  } else if (t == 17) { // košava: potezi vetra sa uvojkom na kraju
    vec2 g = p / vec2(.142, .047); float r = floor(g.y); g.x += sluc(vec2(r, 3.)); vec2 q = (fract(g) - .5) * vec2(.142, .047), d = q - vec2(.026, .0015); float f = atan(d.y, d.x);
    a = max(step(duz(q, vec2(-.056, -.0105), vec2(.026, -.0105)), .0026), step(abs(length(d) - .012), .0026) * step(-1.6, f) * step(f, 2.7));
    b = max(step(duz(q, vec2(-.030, .0005), vec2(.004, .0005)), .0015), step(duz(q, vec2(-.012, .0105), vec2(.012, .0105)), .0015));
  } else if (t == 18) { // pljusak, malo ukoso
    vec2 g = mat2(.978, -.208, .208, .978) * p / vec2(.046, .058); g.x += .5 * mod(floor(g.y), 2.); vec2 q = (fract(g) - .5) * vec2(.046, .058); a = max(step(length(q + vec2(0., .005)), .0092), step(abs(q.x), (.0185 - q.y) * .40) * step(-.002, q.y));
    b = step(duz(q, vec2(-.0036, -.008), vec2(-.0036, -.003)), .0014);
  } else if (t == 19) { // linije terena, u razmeri
    float X = abs(p.x), Y = abs(p.y - 1.205), w = .0028; a = float((abs(X - .148) < w && Y < .198) || (abs(Y - .195) < w && X < .151) || (abs(X - .111) < w && Y < .195) || (abs(Y - .105) < w && X < .111) || (X < w && (Y < .105 || (Y > .183 && Y < .195))) || (abs(Y - .0035) < .0016 && X < .160));
    b = step(length(p - vec2(.058, 1.128)), .0098);
  } else if (t == 20) { a = step(.5, fract(p.x / .098 + .25)); b = float(abs(p.y - 1.300) < .0046 || (abs(p.x) < .0034 && p.y < 1.3 && p.y > 1.281)); } // pokošena trava i osnovna linija sa oznakom sredine
  else if (t == 21) { // talasi: krljušt, donji red je ispred gornjeg
    float r = .034, k = floor((p.y - r) / (r * .5)) + 1.; for (int i = 0; i < 4; i++) { float n = mod(k, 2.); vec2 c = vec2((floor((p.x + r * n) / (2. * r)) + .5) * 2. * r - r * n, k * r * .5); float d = length(p - c) / r; if (d < 1.) { a = step(.84, d) + step(.52, d) * step(d, .68); b = step(d, .32); break; } k += 1.; }
  } else if (t == 22) { float d = length(p - vec2(-.148, 1.432)); b = step(d, .078); a = float((d > .098 && d < .126) || (d > .152 && d < .175) || (d > .204 && d < .221) || (d > .254 && d < .266) || (d > .303 && d < .310)); } // zenit: sunce sa ramena
  else if (t == 23) { // munja
    vec2 v[7] = vec2[7](vec2(.040, 1.425), vec2(-.082, 1.212), vec2(-.014, 1.212), vec2(-.058, 1.005), vec2(.088, 1.268), vec2(.016, 1.268), vec2(.108, 1.425)); float d = 1., s = 1.;
    for (int i = 0, j = 6; i < 7; j = i, i++) { d = min(d, duz(p, v[i], v[j])); bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, (v[j].x - v[i].x) * (p.y - v[i].y) > (v[j].y - v[i].y) * (p.x - v[i].x)); if (all(c) || all(not(c))) s = -s; }
    a = step(s, 0.); b = step(d, .0075) * step(0., s);
  } else if (t == 24) { // opalo lišće
    vec2 g = p / .064; g.x += .5 * mod(floor(g.y), 2.); vec2 c = floor(g), q = (fract(g) - .5) * .064; float h = sluc(c), f = h * 6.283; q = mat2(cos(f), -sin(f), sin(f), cos(f)) * q; float x = abs(q.x);
    float l = step(length(vec2(x + .0105, q.y)), .0245) * step(.0009, x) * step(.16, abs(fract((q.y - x * .9) * 150.) - .5) + step(.0085, x)); l = max(l, step(duz(q, vec2(0., -.021), vec2(0., -.030)), .0013)); if (fract(h * 17.) > .5) a = l; else b = l;
  } else if (t == 25) { vec2 q = p / .0062; a = mod(q.x + q.y, 4.) < 2. ? step(mod(q.x, 8.), 4.) : step(mod(q.y, 8.), 4.); } // pepito
  return vec2(a, b);
}`;
const UZORAK = `
  float px3 = fwidth(vP.x) + fwidth(vP.y) + 1e-6, r_ = uRukav, x_ = vP.x, y_ = vP.y, ax_ = abs(vP.x), pr_ = step(0., vP.z); vec3 b_ = uB1, c_ = uB2; float m1 = 0., m2 = 0.;
  #define IV(d) smoothstep(px3, -px3, d)
  if (uTip == 1) { if (r_ < .5) { m1 = IV(abs(y_ - 1.318) - .019); m2 = max(IV(abs(y_ - 1.349) - .0035), IV(abs(y_ - 1.287) - .0035)); } else m1 = tr(vMera.y - .034, .006); }                       // jedna široka pruga preko grudi
  else if (uTip == 2) { float f = abs(fract(x_ / .030 + .5) - .5) * .030; m1 = (r_ < .5) ? IV(f - .0011) : 0.; }                                                                                         // tanke uspravne pruge
  else if (uTip == 3) { float d = (y_ - 1.27) - .62 * x_; m1 = (r_ < .5) ? IV(abs(d) - .040) : 0.; m2 = (r_ < .5) ? IV(abs(d - .062) - .0045) : 0.; }                                                     // lenta preko grudi
  else if (uTip == 4) { m1 = (r_ < .5) ? IV(1.262 - y_ + .07 * ax_) : 1.; m2 = (r_ < .5) ? IV(abs(y_ - 1.258 - .07 * ax_) - .0048) : 0.; }                                                                // gornji deo i rukavi u drugoj boji
  else if (uTip == 5) { float s = .150 - .10 * (y_ - 1.1); m1 = (r_ < .5) ? IV(s - ax_) : 0.; m2 = (r_ < .5) ? IV(abs(ax_ - s) - .0026) : 0.; }                                                           // bočni paneli: struk izgleda uži
  else if (uTip == 6) { m1 = r_; }                                                                                                                                                                       // rukavi u drugoj boji
  else if (uTip == 7) { float d = abs(length(vec2(x_ + .245, (y_ - 1.24) * .92)) - .205); m1 = (r_ < .5) ? IV(d - .0085) : 0.; d = abs(length(vec2(x_ - .245, (y_ - 1.24) * .92)) - .205); m1 = max(m1, (r_ < .5) ? IV(d - .0085) : 0.); } // šav teniske loptice
  else if (uTip == 8) { m1 = clamp((1.42 - y_) / .52, 0., 1.); m1 = m1 * m1 * (3. - 2. * m1); if (r_ > .5) m1 = 0.; }                                                                                     // preliv naniže
  else if (uTip == 9) { float d = y_ - 1.24 - .55 * ax_; m1 = (r_ < .5) ? IV(abs(d) - .016) : 0.; m2 = (r_ < .5) ? IV(abs(d - .046) - .008) : 0.; }                                                      // ševron ka ramenima
  else if (uTip == 10) { vec2 g = vec2(x_, y_) / .021; g.x += .5 * mod(floor(g.y), 2.); vec2 q = fract(g) - .5; m1 = (1. - smoothstep(.17, .17 + px3 / .021, length(q))) * clamp(.006 / px3, 0., 1.); }     // sitne loptice
  else if (uTip == 11) { vec2 g = vec2(x_ + y_ * .5, y_) / .052; vec2 c0 = floor(g), q = fract(g); float h = fract(sin(dot(c0, vec2(12.99, 78.23))) * 437.58), t_ = step(q.x + q.y, 1.); h = fract(h + t_ * .37); m1 = step(.62, h) * step(h, .82); m2 = step(.82, h); if (r_ > .5) { m1 = 0.; m2 = 0.; } } // mozaik
  else if (uTip == 12) { m1 = (r_ < .5) ? IV(-x_) : step(0., -x_); m2 = (r_ < .5) ? IV(ax_ - .0038) : 0.; }                                                                                              // dve polovine
  else if (uTip == 13) { float d = min(abs(y_ - 1.335), min(abs(y_ - 1.300), abs(y_ - 1.265))); m1 = (r_ < .5) ? IV(d - .0075) : 0.; }                                                                    // tri pruge
  //KUP
  if (uZnak > .5 && r_ < .5 && vP.z > 0.) { vec2 zn = vec2(x_ - .078, (y_ - 1.372) * 1.05); float rz = length(zn); m1 *= smoothstep(.0145, .0155, rz); m2 *= smoothstep(.0145, .0155, rz); float lz = max(tr(length(zn - vec2(.0165, 0.)) - .0120, .0009), tr(length(zn + vec2(.0165, 0.)) - .0120, .0009)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(uB1, diffuseColor.rgb, lz), IV(rz - .0112)); } // mala loptica na srcu
  if (uTip == 1 && r_ > .5) { float pz = smoothstep(.040, .080, distance(vec2(ax_, y_), vec2(.190, 1.335))); m1 *= pz; m2 *= pz; } // u pazuhu se tkanina presavije, pa bi pruga tu bila fleka
  diffuseColor.rgb = mix(diffuseColor.rgb, b_, m1); diffuseColor.rgb = mix(diffuseColor.rgb, c_, m2);`;
// Svaka šara kupa ima svoj program, da je ne prevodi telefon koji je ne nosi. Sitne šare idu i na rukave, ostali rukavi imaju samo ivicu; ivice omekšava četvorostruko uzorkovanje.
const KUP = (tip) => `  if (r_ < .5 || ${[15, 16, 18, 21, 24, 25].includes(tip)}) { vec2 ax = dFdx(vP.xy), ay = dFdy(vP.xy), z_ = (sara(${tip}, vP.xy + ax * .125 + ay * .375) + sara(${tip}, vP.xy - ax * .375 + ay * .125) + sara(${tip}, vP.xy + ax * .375 - ay * .125) + sara(${tip}, vP.xy - ax * .125 - ay * .375)) * .25; m1 = z_.x; m2 = z_.y; }
    else if (${tip === 14}) { m1 = max(tr(vMera.y - .042, .004), tr(vMera.y - .074, .004)); m2 = tr(vMera.y - .058, .004); } else m1 = tr(vMera.y - .034, .006);
`;
function majicaMat(o, rukav) {
  const kup = o.tip > 13 ? o.tip : 0;
  const m = tkanina(rukav && o.rukav ? o.rukav : o.boja, { tip: 1 }), pre = m.onBeforeCompile, U = { uTip: { value: o.tip || 0 }, uRukav: { value: rukav ? 1 : 0 }, uZnak: { value: o.znak ? 1 : 0 }, uB1: { value: new THREE.Color(o.b1 || o.boja) }, uB2: { value: new THREE.Color(o.b2 || o.b1 || o.boja) } };
  m.customProgramCacheKey = () => 'majica' + kup; m.onBeforeCompile = (s) => { pre(s); Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('uniform vec3 uPruga;', 'uniform vec3 uPruga, uB1, uB2; uniform int uTip; uniform float uRukav, uZnak;' + (kup ? SARE : '')).replace('float d = abs(vMera.x); if (vMera.x < 5.)', UZORAK.replace('//KUP', kup ? KUP(kup) : '') + '\n      if (false)').replace('if (vMera.x > .7) diffuseColor.rgb = mix(diffuseColor.rgb, uPruga, uIma * tr(vMera.y - .034, .006)); ', ''); };
  return m;
}
function patikaMat(d, osn, boja) { // R svetlina, G gde ide boja, B hrapavost
  const m = new THREE.MeshPhysicalMaterial({ map: d.patika, normalMap: d.patikaN, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .7, specularIntensity: .4, side: THREE.DoubleSide }), U = { uOsn: { value: new THREE.Color(osn) }, uBoja: { value: new THREE.Color(boja) } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uOsn, uBoja; float hrap;').replace('#include <map_fragment>', 'vec4 pt = texture2D(map, vMapUv); hrap = pt.b; diffuseColor.rgb = mix(uOsn, uBoja, pt.g) * pt.r * pt.r; if (!gl_FrontFacing) diffuseColor.rgb *= .5;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = hrap;'); };
  return m;
}
const gladak = (boja, rap = .5, o = {}) => new THREE.MeshPhysicalMaterial({ color: boja, roughness: rap, ...o });
function okoMat(d) { // senka gornjeg kapka na beonjači, tamna dužica, oštar odsjaj
  const m = new THREE.MeshPhysicalMaterial({ map: d.oko, roughness: .4, specularIntensity: .4, clearcoat: .6, clearcoatRoughness: .08, envMapIntensity: .10 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { vec2 e = vMapUv - .5; diffuseColor.rgb *= mix(1., .42, smoothstep(.06, .24, e.y)) * mix(1., .62, smoothstep(.20, .42, abs(e.x))) * mix(.60, 1., smoothstep(.150, .185, length(e))); }')
    .replace('#include <opaque_fragment>', 'vec3 vv = normalize(vViewPosition); outgoingLight += vec3(1.05, 1.02, .98) * smoothstep(.9974, .9986, dot(normalize(vNormal), normalize(vv + vec3(-.105, -.055, 0.)))) * .85 * smoothstep(.19, .16, length(vMapUv - .5));\n#include <opaque_fragment>'); };
  return m;
}
function loptaMat() { const m = gladak('#d3ea2e', .95, { sheen: 1, sheenRoughness: .7, sheenColor: new THREE.Color('#eaff70') });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = normalize(position);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <color_fragment>', `#include <color_fragment>
    float a = atan(vL.z, vL.x), sa = vL.y - .62 * sin(2. * a) * sqrt(max(0., 1. - vL.y * vL.y)) , w = fwidth(sa); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93), smoothstep(.055 + w, .055 - w, abs(sa))); diffuseColor.rgb *= .94 + .06 * sin(vL.x * 90.) * sin(vL.y * 83.) * sin(vL.z * 97.);`); }; return m; }

/* ---------- dlake: prave trake okrenute ka kameri ---------- */
const VERT = `
attribute vec3 koren, pravac, nor; attribute vec4 ton; attribute float grupa;
uniform float uKosa, uTreptaj, uSirina, uKapa, uNered, uGust; uniform vec3 uOko;
varying vec3 vBoja, vN, vT, vP; varying float vt;
#include <common>
void main() {
  float t = position.y, L = 1., sir = .00042, du = length(pravac); vec3 p = koren, d = pravac, n = nor;
  if (grupa < .5) { L = 1. + uKosa * (1.4 + .5 * ton.a) * smoothstep(.0015, .009, length(pravac)); sir = mix(.00026, .00066, smoothstep(.001, .006, du)) * uGust;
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
  for (int i = 0; i < 3; i++) { vec3 S = normalize(uSv[i]); float nl = saturate((dot(N, S) + .25) / 1.25), tl = dot(T, S), sn = sqrt(max(0., 1. - tl * tl)); vec3 H = normalize(S + V); float th = dot(T, H), sn2 = max(0., 1. - th * th), sp = pow(sn2, 18.) * .7 + pow(sn2, 90.);
    o += uSb[i] * nl * (b * (.45 + .55 * sn) * .32 + (b * .5 + .014) * sp * .55); }
  o *= mix(.42, 1.12, vt); gl_FragColor = vec4(o, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const dlakeGeo_ = new Map();
function dlake(buf, oko, gust = 1) {
  let dlakeGeo = dlakeGeo_.get(buf); if (!dlakeGeo) {
    const n = buf.byteLength / 20, pl = new Uint8Array(buf), red = new Uint8Array(n * 20), dv = new DataView(red.buffer), f = (k) => new Float32Array(n * k), koren = f(3), pravac = f(3), nor = f(3), ton = f(4), grupa = f(1);
    for (let k = 0; k < 20; k++) for (let i = 0; i < n; i++) red[i * 20 + k] = pl[k * n + i]; // u fajlu je bajt po bajt svih dlaka, da se bolje sabije
    for (let i = 0; i < n; i++) { // Blender (z gore) -> three (y gore)
      const o = i * 20, v = (a) => dv.getInt16(o + a, true), b = (a) => dv.getInt8(o + a), x = v(0) / 100, y = v(2) / 100 - 20, z = v(4) / 100 + 250;
      koren.set([x / 1e3, z / 1e3, -y / 1e3], i * 3); pravac.set([v(6) / 1e5, v(10) / 1e5, -v(8) / 1e5], i * 3); nor.set([b(12) / 42, b(14) / 42, -b(13) / 42], i * 3); grupa[i] = dv.getUint8(o + 15); for (let j = 0; j < 3; j++) ton[i * 4 + j] = dv.getUint8(o + 16 + j) / 255; ton[i * 4 + 3] = i * .618034 % 1; // četvrto je slučajan broj po dlaci
    }
    const g = dlakeGeo = new THREE.InstancedBufferGeometry(); dlakeGeo_.set(buf, g); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, -.5, .55, 0, .5, .55, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); g.instanceCount = n;
    for (const [k, a, s] of [['koren', koren, 3], ['pravac', pravac, 3], ['nor', nor, 3], ['ton', ton, 4], ['grupa', grupa, 1]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s));
  }
  const u = (value) => ({ value }), sv = SVETLA.map((s) => new V3(...s.p).normalize()), sb = SVETLA.map((s) => new THREE.Color(s.c).multiplyScalar(s.i));
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { uKosa: u(0), uTreptaj: u(0), uSirina: u(1), uKapa: u(0), uNered: u(0), uGust: u(gust), uOko: u(oko), uSv: u(sv), uSb: u(sb), uNebo: u(new THREE.Color(.55, .62, .75)), uTlo: u(new THREE.Color(.22, .2, .2)) } });
  const o = new THREE.Mesh(dlakeGeo, m); o.frustumCulled = false; return o;
}

/* ---------- studio ---------- */
let SVETLA = [{ p: [-1.1, 1.5, 1.6], c: '#fff7ee', i: 2.8 }, { p: [1.7, .5, .6], c: '#e6e6f2', i: 1.1 }, { p: [.9, 1.2, -1.8], c: '#dbe8ff', i: 2.6 }];
function okolina(r, [gore, nebo, tlo] = ['#fff1e0', '#bcd4ff', '#5a5048']) { // mek studio: veliko svetlo gore levo, hladno desno, tamno dole
  const s = new THREE.Scene(), k = (x, y, z, w, h, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(.10, .13, .19); k(-4, 4, 4, 4, 4, gore, 5); k(5, 2, 1, 3, 5, nebo, 3); k(0, 6, 0, 7, 7, '#dfe9ff', 1.3); k(0, -5, 0, 12, 12, tlo, .5); k(-3, 1, -5, 2, 5, '#cfe0ff', 4); k(3.5, 0, 5, 1, 3, '#ffffff', 1.2);
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .03, .1, 100, { size: 128 }).texture; p.dispose(); return t;
}
/** Radi f pod svetlima neke scene (kosa ih uzima kad se lik pravi), pa vrati prethodna. */
export function podSvetlima(L, f) { const pre = SVETLA; SVETLA = L.svetla; try { return f(); } finally { SVETLA = pre; } }
export function studio(platno, { dpr = Math.min(2, globalThis.devicePixelRatio || 1), senke = 2048, cuvaj = false, svetlo = null, nebo = true } = {}) {
  if (svetlo) SVETLA = svetlo.svetla; const moja = { svetla: SVETLA };
  const r = new THREE.WebGLRenderer({ canvas: platno, antialias: true, alpha: true, preserveDrawingBuffer: cuvaj }); r.setPixelRatio(dpr); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.2; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const s = new THREE.Scene(); if (nebo) s.environment = okolina(r, svetlo?.nebo); s.environmentIntensity = .55;
  const sv = SVETLA.map((o) => { const l = new THREE.DirectionalLight(o.c, o.i); l.position.set(...o.p); s.add(l, l.target); return l; }), k = sv[0]; k.castShadow = true; k.shadow.mapSize.set(senke, senke); k.shadow.radius = 2; k.shadow.bias = -.0005; k.shadow.normalBias = .004;
  const kadar = (cy, polu, cx = 0, cz = 0) => { k.target.position.set(cx, cy, cz); k.position.set(...moja.svetla[0].p).multiplyScalar(1.6).add(k.target.position); Object.assign(k.shadow.camera, { left: -polu, right: polu, top: polu, bottom: -polu, near: .3, far: 12 }); k.shadow.camera.updateProjectionMatrix(); }; kadar(.95, 1.35);
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: .32 })); pod.rotation.x = -Math.PI / 2; pod.receiveShadow = true; s.add(pod);
  const st = { r, s, pod, kadar, sv, moja, nebo: svetlo?.nebo, dodajNebo() { s.environment = okolina(r, st.nebo); } }; /* bez neba platno nastane brže, a odsjaj se doda u sledećem predahu */ if (svetlo) osvetli(st, svetlo); return st;
}
/** Menja svetlo cele scene (doba dana, tribina.js); `likovi` su već napravljeni, jer kosa ima svoje svetlo u šejderu. */
export function osvetli(st, L, likovi = [], kes = null) { // kes: odsjaji koji ostaju u memoriji, kad se doba dana menja iz kadra u kadar
  SVETLA = st.moja.svetla = L.svetla; st.sv.forEach((l, i) => { l.color.set(SVETLA[i].c); l.intensity = SVETLA[i].i; if (i) l.position.set(...SVETLA[i].p); }); st.kadar(.95, st.polu || 1.35); st.s.environmentIntensity = L.sredina; st.r.toneMappingExposure = L.izlozenost; st.pod.material.opacity = L.senka;
  if (L.nebo !== st.nebo) { st.nebo = L.nebo; const pre = st.s.environment; if (kes && !kes.has(L.nebo)) kes.set(L.nebo, okolina(st.r, L.nebo)); st.s.environment = kes ? kes.get(L.nebo) : okolina(st.r, L.nebo); if (!kes) pre?.dispose(); }
  for (const l of likovi) { const u = l.kose.material.uniforms; u.uSv.value = SVETLA.map((s) => new V3(...s.p).normalize()); u.uSb.value = SVETLA.map((s) => new THREE.Color(s.c).multiplyScalar(s.i)); }
}

// Kartica: niska kamera sa širim uglom, ista kojom su slikani stadioni (alati/stadioni), pa lik stoji na njihovoj podlozi.
export const UGAO = .30;
export function kamera(k, w, h, { fov = 30, p = [0, .55, 5.13], m = [0, 1.25, 0] } = {}) { // slika stadiona je 5:6 i drži se dna; kad je kartica šira od toga, gornji deo se seče i na slici i u kameri
  const A = 5 / 6, puno = w / h > A ? w / A : h; Object.assign(k, { fov, aspect: w / puno, near: .1, far: 40 }); if (puno > h) k.setViewOffset(w, puno, 0, puno - h, w, h); else k.clearViewOffset();
  k.position.set(...p); k.lookAt(...m); k.updateProjectionMatrix(); return k; }

/* ---------- poze: šaka i stopalo imaju cilj, lakat i koleno se savijaju sami (IK) ---------- */
// mere u metrima, x = njegova leva strana, y gore, z napred; uglovi u stepenima
const OSN = { k: [0, 0, 0], kR: [0, 0, 0], l1: [0, 0, 0], l2: [0, 0, 0], gr: [0, 0, 0], vr: [0, 0, 0], gl: [0, 0, 0], rR: [0, 0, 7], rL: [0, 0, -7],
  dR: [-.33, .92, .06], dRe: [-.5, -.1, -1], dRo: [0, -.6, .8], dRn: [1, 0, .1], dL: [.33, .90, .05], dLe: [.5, -.1, -1], dLd: [0, -1, .15], dLn: [-1, 0, 0],
  nR: [-.13, .096, .01], nRk: [-.12, 0, 1], nRy: [-12, 0, 0], nL: [.13, .096, .01], nLk: [.12, 0, 1], nLy: [12, 0, 0], pD: [1, 0, 0], pL: [.22, 0, 0], iz: [0, .06, .15], oc: [0, 0, 0] };
// dRo = kuda gleda glava reketa, dRn = kuda gleda dlan desne; dLd = kuda gledaju prsti leve, dLn = dlan leve; pD/pL = stisak šaka; iz = treptaj, umor, osmeh; oc = pogled
export const POZE = {
  // opušteno: težina na desnoj nozi, grudi i brada spuštene, laktovi meki, reket uz telo
  stoji: { k: [-.026, .008, .004], kR: [1, 3, -3.6], l1: [.5, 0, 2.2], l2: [-.5, -1, 2.2], gr: [0, -2, 1], vr: [4, -1, -.6], gl: [-3, -3, -.6], rR: [0, 8, 4], rL: [0, -8, -3.5], dR: [-.290, .928, .085], dRe: [-.60, 0, -1], dRo: [.04, -.54, .84], dRn: [1, .05, .05], dL: [.262, .942, .090], dLe: [.58, 0, -1], dLd: [-.03, -1, .24], dLn: [-.95, 0, -.30], nR: [-.092, .096, -.01], nRk: [-.16, 0, 1], nRy: [-12, 0, 0], nL: [.172, .096, .072], nLk: [.34, 0, 1], nLy: [25, 0, 0], pL: [.30, -1.5, 0], iz: [0, .05, .3], oc: [0, -4, 0] },
  // za sliku izbliza: reket na ramenu
  portret: { k: [0, .001, 0], kR: [0, 10, 0], l2: [-3, 0, 0], gr: [-6, -8, 0], vr: [-5, 4, 0], gl: [7, 6, 1], rR: [0, 6, 3], rL: [0, -8, 0], dR: [-.254, 1.253, .233], dRe: [.16, -.27, -.95], dRo: [-.17, .98, -.1], dRn: [.62, .43, .66], dL: [.247, .902, .057], dLe: [.55, -.32, -.77], dLd: [.02, -.96, .29], dLn: [-.88, -.44, -.17], nR: [-.12, .096, 0], nL: [.14, .096, .05], iz: [0, .05, .35] },
  // pred servis: bokom ka mreži, loptica u levoj
  ceka: { k: [0, -.014, .01], kR: [0, -30, 0], l1: [3, 0, 0], gr: [6, 0, 0], vr: [4, 10, 0], gl: [2, 16, 0], dR: [-.185, 1.094, .257], dRe: [-.48, -.75, -.45], dRo: [.47, .45, .76], dRn: [.64, -.57, -.52], dL: [.092, 1.129, .495], dLe: [.4, -.47, -.78], dLd: [-.3, -.09, .95], dLn: [-.64, .76, .11], pL: [.42, 0, 0], nR: [-.095, .096, -.155], nRk: [-.7, 0, .8], nRy: [-58, 0, 0], nL: [.075, .096, .20], nLk: [.15, 0, 1], nLy: [-8, 0, 0] },
  spusti: { k: [-.02, -.049, .0], kR: [4, -48, 0], l1: [4, 0, 0], gr: [6, -8, 0], vr: [2, 14, 0], gl: [0, 26, 0], dR: [-.34, .862, -.089], dRe: [-.31, .83, -.47], dRo: [-.27, -.74, .62], dRn: [.61, .55, -.58], dL: [.088, .695, .653], dLe: [-.04, .3, -.95], dLd: [0, -.45, .9], dLn: [-.15, .75, -.64], pL: [.35, 0, 0], nR: [-.095, .096, -.155], nRk: [-.7, 0, .8], nRy: [-58, 0, 0], nL: [.075, .096, .20], nLk: [.15, 0, 1], nLy: [-8, 0, 0] },
  baci: { k: [-.01, -.039, .02], kR: [-3, -55, -3], l1: [-3, 0, 0], gr: [-6, -12, 4], vr: [-8, 16, 0], gl: [-14, 28, 0], rL: [0, 0, 16], dR: [-.251, 1.053, -.544], dRe: [.38, -.89, -.25], dRo: [-.45, .2, -.87], dRn: [-.28, -.24, .93], dL: [.113, 2.313, .838], dLe: [.12, -.99, -.1], dLd: [.01, .8, .6], dLn: [-.54, .84, -.05], pL: [.12, 1, 0], nR: [-.090, .103, -.12], nRk: [-.6, 0, .9], nRy: [-50, 12, 12], nL: [.075, .096, .20], nLk: [.15, 0, 1], nLy: [-8, 0, 0] },
  trofej: { k: [.01, -.114, .07], kR: [-7, -58, -5], l1: [-5, 0, 0], l2: [-4, 0, 0], gr: [-10, -14, 6], vr: [-8, 16, 0], gl: [-16, 30, 0], rR: [0, 0, -8], rL: [0, 0, 16], dR: [-.022, 1.526, -.445], dRe: [-.24, -.68, -.69], dRo: [.47, .84, .25], dRn: [-.68, .06, .73], dL: [.252, 2.362, .476], dLe: [-.15, .21, .96], dLd: [-.04, .99, .16], dLn: [-.62, .7, -.35], pL: [.14, 1, 0], nR: [-.075, .126, -.03], nRk: [-.3, 0, 1], nRy: [-42, 26, 26], nL: [.075, .101, .20], nLk: [.15, 0, 1], nLy: [-8, 6, 6] },
  petlja: { k: [.0, .031, .10], kR: [-3, -36, -5], l1: [-5, 0, 0], l2: [-3, 0, 0], gr: [-10, 2, 6], vr: [-8, 14, 0], gl: [-15, 22, 0], rR: [0, 0, -18], rL: [0, 0, 6], dR: [-.213, 1.722, -.279], dRe: [-.91, -.4, -.08], dRo: [.42, -.72, -.55], dRn: [-.58, .73, -.35], dL: [.246, 1.556, .411], dLe: [.5, -.34, .79], dLd: [-.61, .73, .3], dLn: [-.85, .3, -.43], pL: [.35, 0, 0], nR: [-.075, .161, -.05], nRk: [-.3, 0, 1], nRy: [-36, 38, 30], nL: [.075, .116, .20], nLk: [.15, 0, 1], nLy: [-8, 20, 20] },
  udar: { k: [.0, .126, .16], kR: [4, 8, -9], l1: [3, 0, -3], l2: [2, 0, -3], gr: [4, 14, -6], vr: [-8, -4, 4], gl: [-16, -8, 6], rR: [0, 0, -26], rL: [0, 0, -4], dR: [-.067, 2.438, .471], dRe: [-.95, .21, -.21], dRo: [.49, .87, .06], dRn: [.7, .48, .54], dL: [.217, 1.238, .314], dLe: [.36, -.92, .15], dLd: [-.77, .13, .63], dLn: [-.83, .03, -.56], pL: [.5, 0, 0], nR: [-.1, .315, -.185], nRk: [-.2, -.2, 1], nRy: [-14, 62, 20], nL: [.075, .186, .19], nLk: [.15, 0, 1], nLy: [-6, 52, 24] },
  prati: { k: [.02, .011, .27], kR: [16, 26, -4], l1: [9, 4, 0], l2: [8, 4, 0], gr: [12, 14, 0], vr: [-10, -8, 0], gl: [-14, -14, 0], rR: [0, 0, -4], dR: [.23, .8, 1.595], dRe: [-.09, -.11, .99], dRo: [.45, -.8, .38], dRn: [.06, -.95, .31], dL: [.304, 1.12, .413], dLe: [.36, .44, -.83], dLd: [-.41, -.09, .91], dLn: [-.82, -.02, -.57], pL: [.4, 0, 0], nR: [-.10, .351, -.16], nRk: [-.1, -.3, 1], nRy: [-8, 66, 10], nL: [.085, .099, .32], nLk: [.15, 0, 1], nLy: [-4, 4, 4] },
  zavrsi: { k: [.0, -.044, .30], kR: [14, 30, 0], l1: [8, 5, 0], l2: [6, 5, 0], gr: [8, 14, 0], vr: [-10, -14, 0], gl: [-10, -18, 0], dR: [.305, .926, .851], dRe: [-.81, .56, -.18], dRo: [.56, -.61, -.57], dRn: [.52, -.64, -.56], dL: [.365, 1.162, .538], dLe: [-.04, .03, -1], dLd: [-.04, .21, .98], dLn: [-.54, -.34, -.77], pL: [.3, 0, 0], nR: [-.13, .111, .46], nRk: [-.1, 0, 1], nRy: [-6, -8, 0], nL: [.10, .096, .30], nLk: [.15, 0, 1], nLy: [0, 0, 0] },
  stisni: { k: [0, -.039, .02], kR: [7, -10, 0], l1: [4, 0, 0], gr: [10, -8, 0], vr: [2, 6, 0], gl: [-9, 10, 0], rL: [0, -4, 3], dR: [-.349, .895, .207], dRe: [-.36, -.02, -.93], dRo: [.12, -.47, .88], dRn: [.82, -.53, -.22], dL: [.147, 1.295, .486], dLe: [.36, -.68, -.63], dLd: [-.31, .65, .69], dLn: [-.81, .06, -.59], pL: [1, 0, 0], nR: [-.13, .096, -.06], nL: [.13, .096, .14], iz: [0, .3, .4] },
  slavi: { k: [0, .011, .02], kR: [-3, 10, 0], l1: [-3, 0, 0], gr: [-7, 8, -4], vr: [-6, -6, 0], gl: [-8, -10, 0], rL: [0, 0, 8], dR: [-.443, 1.027, .179], dRe: [-.17, .03, -.98], dRo: [-.11, -.26, .96], dRn: [.67, -.31, -.68], dL: [.358, 1.722, .114], dLe: [.61, -.61, .5], dLd: [-.16, .95, .27], dLn: [-.77, .63, -.11], pL: [1, 0, 0], nR: [-.13, .096, -.06], nL: [.13, .096, .14], iz: [0, .12, 1], oc: [0, 0, .6] },
  spreman: { k: [0, -.104, .03], kR: [14, 0, 0], l1: [7, 0, 0], gr: [6, 0, 0], vr: [-8, 0, 0], gl: [-12, 0, 0], dR: [-.144, 1.002, .45], dRe: [-.61, .05, -.79], dRo: [.51, .54, .67], dRn: [.6, -.38, -.7], dL: [.147, 1.05, .576], dLe: [.55, -.55, -.63], dLd: [-.34, -.07, .94], dLn: [-.56, .46, -.69], pL: [.42, 0, 0], nR: [-.215, .096, -.01], nRk: [-.35, 0, 1], nL: [.215, .096, -.01], nLk: [.35, 0, 1] },
  zakasni: { k: [-.26, -.189, .10], kR: [14, -34, 10], l1: [6, 0, 5], l2: [4, 0, 5], gr: [4, -10, 5], vr: [-6, 6, -6], gl: [-8, 8, -8], rR: [0, 0, 4], dR: [-1.175, .797, .31], dRe: [-.63, -.76, .12], dRo: [-.87, .24, .43], dRn: [.01, .7, .72], dL: [.031, 1.186, .287], dLe: [-.66, .03, -.75], dLd: [.73, .25, .64], dLn: [-.67, -.74, .01], pL: [.15, 3, 0], nR: [-.52, .096, .20], nRk: [-.5, 0, .9], nRy: [-46, 0, 0], nL: [.20, .126, -.08], nLk: [0, 0, 1], nLy: [6, 28, 26], iz: [0, 0, 0], oc: [0, 0, .7] },
  // forhend: zamah, pogodak, izbačaj preko levog ramena
  fpri: { k: [-.03, -.085, .0], kR: [4, -52, 0], l1: [3, -4, 0], l2: [0, -4, 0], gr: [2, -20, 0], vr: [-6, 34, 0], gl: [-2, 34, 0], rR: [0, 6, 2], rL: [0, 0, 4], dR: [-.62, 1.10, -.26], dRe: [-.5, -.3, -.8], dRo: [-.25, .82, -.52], dRn: [.35, .1, .93], dL: [-.02, 1.20, .50], dLe: [.7, -.55, .1], dLd: [-.9, .15, .3], dLn: [-.2, .1, -1], pL: [.15, 0, 0], nR: [-.27, .096, -.12], nRk: [-.8, 0, .7], nRy: [-62, 0, 0], nL: [.17, .100, .24], nLk: [-.1, 0, 1], nLy: [-12, 6, 6] },
  fudar: { k: [.03, -.060, .13], kR: [6, 4, 0], l1: [2, 4, 0], l2: [0, 4, 0], gr: [2, 10, 0], vr: [-6, -4, 0], gl: [-2, -8, 0], rR: [0, -10, 4], rL: [0, -4, 2], dR: [-.52, 1.02, .58], dRe: [-.55, -.8, -.2], dRo: [-.93, .16, .33], dRn: [.28, .05, .96], dL: [.26, 1.22, .28], dLe: [.6, -.7, -.3], dLd: [-.6, .3, .7], dLn: [-.7, .2, -.6], pL: [.35, 0, 0], nR: [-.24, .150, -.14], nRk: [-.2, 0, 1], nRy: [-24, 38, 30], nL: [.16, .096, .27], nLk: [.2, 0, 1], nLy: [6, 0, 0] },
  fkraj: { k: [.04, -.020, .17], kR: [2, 34, 0], l1: [0, 6, 0], l2: [-2, 6, 0], gr: [-3, 22, 0], vr: [-4, -26, 0], gl: [0, -28, 0], rR: [0, -14, 8], rL: [0, -2, 2], dR: [.16, 1.50, .46], dRe: [-.55, .35, .6], dRo: [.72, .22, -.66], dRn: [-.4, -.55, -.6], dL: [.36, 1.36, .30], dLe: [.7, -.7, -.2], dLd: [-.8, .4, .3], dLn: [-.3, -.2, -1], pL: [.4, 0, 0], nR: [-.16, .235, -.08], nRk: [-.1, 0, 1], nRy: [0, 56, 26], nL: [.15, .096, .28], nLk: [.3, 0, 1], nLy: [16, 0, 0] },
  // bekhend jednom rukom: rame ka mreži, udarac ispred tela, izbačaj visoko desno
  bpri: { k: [.03, -.085, .0], kR: [4, 62, 0], l1: [3, 5, 0], l2: [0, 5, 0], gr: [2, 24, 0], vr: [-6, -40, 0], gl: [-2, -40, 0], rR: [0, -14, 2], rL: [0, -4, 2], dR: [.34, 1.06, -.02], dRe: [.1, -.75, .6], dRo: [.50, .66, -.56], dRn: [-.1, .62, .78], dL: [.52, 1.24, -.16], dLe: [.6, -.7, -.2], dLd: [.1, .5, -.8], dLn: [-.9, .2, 0], pL: [.3, 0, 0], nR: [-.15, .098, .24], nRk: [.3, 0, 1], nRy: [34, 6, 6], nL: [.27, .096, -.12], nLk: [.8, 0, .6], nLy: [62, 0, 0] },
  budar: { k: [-.03, -.060, .14], kR: [6, 48, 0], l1: [2, 2, 0], l2: [0, 0, 0], gr: [2, 4, 0], vr: [-6, -26, 0], gl: [-2, -24, 0], rR: [0, 4, 4], rL: [0, 6, 0], dR: [.02, 1.04, .82], dRe: [-.5, -.85, .1], dRo: [.92, .18, .30], dRn: [-.28, .02, -.96], dL: [.50, 1.10, -.12], dLe: [.5, -.4, -.8], dLd: [.4, -.6, -.6], dLn: [-.8, -.3, -.3], pL: [.2, 0, 0], nR: [-.13, .096, .30], nRk: [0, 0, 1], nRy: [16, 0, 0], nL: [.24, .150, -.14], nLk: [.5, 0, 1], nLy: [46, 36, 30] },
  bkraj: { k: [-.05, -.025, .17], kR: [2, 24, 0], l1: [0, -4, 0], l2: [-2, -4, 0], gr: [-3, -16, 0], vr: [-6, 0, 0], gl: [2, 0, 0], rR: [0, 12, -8], rL: [0, 14, 0], dR: [-.52, 1.62, .54], dRe: [-.6, -.75, .1], dRo: [-.48, .82, .30], dRn: [.5, .45, -.7], dL: [.62, 1.06, -.22], dLe: [.3, -.2, -1], dLd: [.6, -.5, -.6], dLn: [-.6, -.7, 0], pL: [.2, 0, 0], nR: [-.12, .096, .30], nRk: [-.2, 0, 1], nRy: [0, 0, 0], nL: [.20, .210, -.10], nLk: [.3, 0, 1], nLy: [24, 54, 28] },
  // proslave: raširene ruke ka tribinama; skok sa pesnicom
  sirom: { k: [0, .012, .02], kR: [-3, 0, 0], l1: [-3, 0, 0], l2: [-4, 0, 0], gr: [-8, 0, 0], vr: [-8, 0, 0], gl: [-4, 0, 0], rR: [0, 8, -12], rL: [0, -8, 12], dR: [-.70, 1.58, .16], dRe: [-.4, -1, -.1], dRo: [-.42, .86, .28], dRn: [.5, .1, .86], dL: [.70, 1.60, .16], dLe: [.4, -1, -.1], dLd: [.5, .82, .2], dLn: [-.5, .25, .8], pL: [.1, 3, 0], nR: [-.17, .096, -.02], nL: [.17, .096, .05], iz: [0, .1, 1], oc: [0, 0, .6] },
  skok: { k: [0, .300, .02], kR: [-2, -8, 0], l1: [-2, 0, 0], l2: [-3, 0, 0], gr: [-6, -8, -4], vr: [-6, 6, 0], gl: [-6, 6, 0], rR: [0, 0, -4], rL: [0, 0, 24], dR: [-.46, 1.36, .20], dRe: [-.6, -.3, -.8], dRo: [-.3, .5, .8], dRn: [.8, -.2, -.5], dL: [.24, 2.32, .20], dLe: [.9, -.3, .1], dLd: [-.05, 1, .05], dLn: [-.2, 0, -1], pL: [1, 0, 0], nR: [-.13, .46, -.26], nRk: [-.15, 0, 1], nRy: [-10, 60, 8], nL: [.13, .50, -.10], nLk: [.15, 0, 1], nLy: [10, 52, 8], iz: [0, .1, 1], oc: [0, 0, .7] },
  // prekršta ruke ispod grudi (reket pod miškom ne ide, pa je reket spušten a leva šaka na kuku): samouveren stav
  ponos: { k: [.024, .008, .004], kR: [0, -6, 3.4], l1: [0, 0, -2], l2: [-1, 0, -2.2], gr: [-3, 2, -1], vr: [1, 4, 0], gl: [-1, 4, 2], rR: [0, 9, 1], rL: [0, -8, 2], dR: [-.36, 1.30, .22], dRe: [-.5, -.6, -.6], dRo: [-.16, .95, -.28], dRn: [.7, .3, .6], dL: [.262, 1.075, .035], dLe: [1, .05, -.35], dLd: [-.75, -.35, .55], dLn: [-.5, -.1, -.85], pL: [.25, 0, 0], nR: [-.15, .096, .05], nRk: [-.3, 0, 1], nRy: [-22, 0, 0], nL: [.115, .096, -.01], nLk: [.12, 0, 1], nLy: [12, 0, 0], iz: [0, 0, .35] },
  // pehar u obe ruke: ispred grudi, pa visoko iznad glave (reket se tada ne vidi)
  peharDole: { k: [0, .004, .01], kR: [-2, 0, 0], l1: [-1, 0, 0], l2: [-3, 0, 0], gr: [-6, 0, 0], vr: [-4, 0, 0], gl: [6, 0, 0], rR: [0, -8, 0], rL: [0, 8, 0], dR: [-.180, 1.175, .315], dRe: [-.8, -.6, -.15], dRo: [0, 1, -.12], dRn: [1, 0, -.05], dL: [.180, 1.175, .315], dLe: [.8, -.6, -.15], dLd: [0, .12, 1], dLn: [-1, 0, -.05], pL: [.82, 0, 0], nR: [-.15, .096, -.02], nRk: [-.2, 0, 1], nL: [.15, .096, .04], nLk: [.2, 0, 1], iz: [0, 0, 1], oc: [0, 0, .3] },
  pehar: { k: [0, .016, .02], kR: [-4, 0, 0], l1: [-3, 0, 0], l2: [-4, 0, 0], gr: [-7, 0, 0], vr: [-6, 0, 0], gl: [-8, 0, 0], rR: [0, 0, -30], rL: [0, 0, 30], dR: [-.192, 2.066, .010], dRe: [-1, -.05, .25], dRo: [0, .70, -.72], dRn: [1, 0, 0], dL: [.192, 2.066, .010], dLe: [1, -.05, .25], dLd: [0, .72, .70], dLn: [-1, 0, 0], pL: [.82, 0, 0], nR: [-.16, .096, -.03], nRk: [-.2, 0, 1], nL: [.16, .096, .05], nLk: [.2, 0, 1], iz: [0, .1, 1], oc: [0, 0, .7] },
  // Stari ja: pogrbljen nad telefonom; nervozan kad gubi; zavaljen kad vodi
  miran: { k: [.02, -.019, .055], kR: [-7, 4, -2], l1: [6, 0, 0], l2: [10, 0, 1], gr: [17, 0, 2], vr: [22, 0, 0], gl: [13, 0, 2], rR: [0, 12, 4], rL: [0, -12, -4], dR: [-.262, .846, .236], dRe: [-.9, .03, -.43], dRo: [0, -.75, .67], dRn: [.22, .67, -.7], dL: [.147, 1.188, .397], dLe: [.64, -.5, -.59], dLd: [-.81, .2, .55], dLn: [.16, .5, -.85], pL: [.32, 0, 0], nR: [-.115, .096, -.02], nRy: [-18, 0, 0], nL: [.155, .096, .06], nLk: [.25, 0, 1], nLy: [24, 0, 0], iz: [0, .55, 0], oc: [0, -12, 0] },
  nervozan: { k: [0, -.024, .02], kR: [2, 0, 0], l1: [6, 0, 0], l2: [6, 0, 0], gr: [10, 6, 0], vr: [8, 4, 0], gl: [-8, 6, 4], rR: [0, 8, 10], rL: [0, -8, 16], dR: [-.293, .853, .312], dRe: [-.44, -.1, -.89], dRo: [.06, -.62, .78], dRn: [.73, -.13, -.67], dL: [.166, 1.672, .226], dLe: [.63, .3, .71], dLd: [-.94, .07, -.34], dLn: [-.46, -.88, .09], pL: [.18, 3, 0], nR: [-.12, .096, -.02], nRk: [.05, 0, 1], nRy: [-4, 0, 0], nL: [.12, .096, .05], nLk: [-.05, 0, 1], nLy: [4, 0, 0], iz: [0, 0, -.7], oc: [0, 0, 1] },
  zavaljen: { k: [-.03, -.009, .075], kR: [-13, 4, 3], l1: [2, 0, 0], l2: [4, 0, -2], gr: [2, 0, -3], vr: [12, 0, 0], gl: [2, -4, 5], rR: [0, 8, 6], rL: [0, -8, -2], dR: [-.319, 1.355, .24], dRe: [-.02, -.95, -.3], dRo: [-.07, .84, -.54], dRn: [.71, .61, .35], dL: [.1, 1.212, .278], dLe: [.61, -.54, -.58], dLd: [-.84, .25, .47], dLn: [-.59, .66, -.47], pL: [.32, 0, 0], nR: [-.11, .096, .0], nRy: [-16, 0, 0], nL: [.20, .096, .17], nLk: [.35, 0, 1], nLy: [34, 0, 0], iz: [0, .45, .9], oc: [0, -8, .4] },
};
// šaka po prstu [koren, sredina, vrh, skupljanje], palac [obrtanje korena x, y, z, dva savijanja]; stepeni, ose leve šake (desna je ogledalo). Upisuje alati/lik-3d/h2_sake.py iz stvarnog dodira sa drškom i lopticom.
const SAKE = {ravna: {index: [-4, 3, 2, 6], middle: [-4, 4, 2, 0], ring: [-3, 5, 3, 6], pinky: [-2, 6, 3, 18], thumb: [-13.4, -9, -14, 6, 4]}, sipka: {index: [59.7, 86.3, 17.7, 23.5], middle: [78.4, 75.7, 46.0, -16.0], ring: [86.4, 66.6, 40.0, -11.0], pinky: [88.9, 76.0, 24.5, 10.5], thumb: [28.9, -32.3, -45.0, 32.4, 39.2]}, drska: {index: [13.4, 66.0, 41.0, 2.0], middle: [57.0, 68.4, 37.6, 0.0], ring: [75.6, 52.5, 25.9, 12.0], pinky: [91.5, 57.0, 4.4, 30.0], thumb: [13.3, -13.6, 0.3, -5.0, 15.0]}, lopta: {index: [15.6, 50.2, 9.8, 2.0], middle: [28.4, 43.1, 23.1, 0.0], ring: [45.8, 51.5, 28.3, 6.0], pinky: [46.7, 62.9, 34.6, 24.0], thumb: [14.4, -27.5, -28.1, 35.4, 1.0]}, opustena: {index: [12.0, 15.0, 7.0, 10.5], middle: [18.0, 19.0, 9.0, 0.0], ring: [23.0, 23.0, 11.0, 9.6], pinky: [25.0, 26.0, 13.0, 27.0], thumb: [-13.4, -9.0, -14.0, 13.4, 17.2]}, pesnica: {index: [84.0, 106.0, 60.0, 11.0], middle: [88.0, 108.0, 62.0, 0.0], ring: [90.0, 108.0, 62.0, 12.0], pinky: [90.0, 106.0, 62.0, -4.0], thumb: [37.3, -36.5, -31.0, 35.2, 34.9]}, telefon: {index: [-5.5, 32.2, 22.0, 4.0], middle: [1.9, 77.2, 60.3, 0.0], ring: [29.0, 83.3, 53.7, 8.0], pinky: [30.0, 108.0, 59.4, 22.0], thumb: [3.6, -6.2, 7.5, -3.7, 4.6]}};
const LOPTA = [0.0551, 0.0550, 0.0140]; // sredina loptice u šaci: od kostiju dlana, duž šake (uz .045 u uSaci), ka kažiprstu
const TELEFON = [0.0341, 0.0691, 0.0434, 0.340, 0.869]; // sredina telefona kao LOPTA, pa njegova duža osa: udeo duž šake i ka kažiprstu
// pokreti: [sekunda, poza, kako se stiže]
Object.assign(POZE, { cucni: { ...POZE.spreman, k: [0, -.160, .025], kR: [20, 0, 0], l1: [9, 0, 0], gl: [-15, 0, 0], iz: [0, .1, .3] }, doskok: { ...POZE.spreman, k: [0, -.175, .03], kR: [19, -4, 0], l1: [9, 0, 0], gl: [-13, 0, 0], iz: [0, .1, .8] }, zgrci: { ...POZE.stisni, k: [-.01, -.080, .03], kR: [11, -14, 0], l1: [7, 0, 0], gr: [12, -10, 0] } }); // odraz, doskok i stegnuta pesnica: izvedene iz postojećih, sa svojom tkaninom
const odPoze = (ime, o) => ({ ...POZE[ime], ...o, t: { [ime]: 1 } }); // ista tkanina, malo drugačije telo
// hod i trčanje: h0–h7 i t0–t7 su trenuci dvokoraka za koje je izračunata tkanina (hod.gz); ceo ciklus ima 16 (kretanje.js)
export const izKoraka = (C, i) => ({ ...Object.fromEntries(KLJUCEVI.map((k, j) => [k, C.p[i][j]])), pL: C.pL, iz: [0, 0, .15] }); for (let i = 0; i < 8; i++) POZE['h' + i] = izKoraka(HOD, i * 2);
export { ZAMASI };
const RED = ZAMAH_KLJUC.map((k) => [k, STEPENI.includes(k) ? .1 : .001]);
/** Poza iz gustog pokreta `ime` (zamasi.js) u trenutku `t`, u sekundama od pogotka: glatka kriva kroz sve njegove slike. */
export function zamah(ime, t) {
  const S = ZAMASI[ime], n = S.p.length; if (S.petlja) t -= Math.floor(t * S.fps / (n - 1)) * (n - 1) / S.fps; const x = Math.min(n - 1, Math.max(0, (t - S.od) * S.fps)), i = Math.min(n - 2, Math.floor(x)), u = x - i, [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((q) => S.p[S.petlja ? (q + n - 1) % (n - 1) : Math.min(n - 1, Math.max(0, q))]), p = { iz: [0, 0, 0], oc: [0, 0, 0], pD: [1, 0, 0] };
  const w = [-.5 * u + u * u - .5 * u ** 3, 1 - 2.5 * u * u + 1.5 * u ** 3, .5 * u + 2 * u * u - 1.5 * u ** 3, -.5 * u * u + .5 * u ** 3]; let j = 0;
  for (const [k, m] of RED) { p[k] = [0, 0, 0]; for (let q = 0; q < 3; q++, j++) p[k][q] = (a[j] * w[0] + b[j] * w[1] + c[j] * w[2] + d[j] * w[3]) * m; }
  p.t = { mir: 1 }; return p; // odeća ovde samo prati kosti, kao u igricama: nijedna poza tkanine se ne zove „mir“
}
const PUSTI = odPoze('ceka', { k: [0, -.030, .02], gl: [13, 14, 0], vr: [8, 10, 0], dL: [.092, 1.035, .505], pL: [.16, 2, 0] }), HVATA = odPoze('ceka', { gl: [9, 14, 0], vr: [6, 10, 0], dL: [.092, 1.085, .500], pL: [.2, 1, 0] });
export const ODBIJANJE = [[.98, 1.60], [1.84, 2.46]]; // kad loptica napusti ruku i kad se vrati u nju
/** Gde je loptica dok se odbija o teren: q 0–1 od ruke (iz) do ruke (c). Naniže ubrzava, naviše usporava. */
export function odbijena(l, q, iz, c) { const v = q < .45 ? q / .45 : (1 - q) / .55, h = q < .45 ? iz.y : c.y; l.position.lerpVectors(iz, c, q); l.position.z += .05 * Math.sin(Math.PI * q); l.position.y = .034 + (h - .034) * (1 - (q < .45 ? .45 * v + .55 * v * v : .45 * (1 - v) + .55 * (1 - v) ** 2)); }
export const POKRETI = {
  odbija: [[0, 'stoji'], [.78, 'ceka'], [.98, PUSTI], [1.24, HVATA], [1.60, HVATA], [1.84, PUSTI], [2.10, HVATA], [2.46, HVATA], [2.85, 'ceka'], [3.7, 'stoji']],
  servis: [[0, 'ceka'], [.17, 'spusti'], [.40, 'baci', 'prav'], [.56, 'trofej', 'spor'], [.66, 'petlja', 'brz'], [.72, 'udar', 'prav'], [.84, 'prati', 'prav'], [1.0, 'zavrsi', 'spor'], [1.12, 'zavrsi'], [1.45, 'ceka']],
  slavlje: [[0, 'stoji'], [.26, 'zgrci'], [.50, 'slavi'], [.74, 'zgrci'], [.98, 'slavi'], [1.32, 'slavi'], [1.95, 'stoji']],
  sirom: [[0, 'stoji'], [.55, 'sirom', 'spor'], [1.7, 'sirom'], [2.3, 'stoji']],
  skok: [[0, 'stoji'], [.30, 'cucni'], [.60, 'skok'], [.88, 'doskok'], [1.14, 'zgrci'], [1.36, 'slavi'], [1.62, 'slavi'], [2.2, 'stoji']],
  ponos: [[0, 'stoji'], [.6, 'ponos'], [2.2, 'ponos'], [2.8, 'stoji']],
  pehar: [[0, 'peharDole'], [.18, 'peharDole'], [.85, 'pehar', 'spor'], [3.7, 'pehar'], [4.6, 'peharDole']],
  forhend: [[0, 'stoji'], [.46, 'fpri'], [.60, 'fpri'], [.78, 'fudar'], [1.02, 'fkraj'], [1.22, 'fkraj'], [1.95, 'stoji']],
};
const D = Math.PI / 180, spoji = (a) => { const o = { t: { ...a.t } }; for (const k in OSN) o[k] = (a[k] || OSN[k]).slice(); return o; }, mesaj = (a, b, t) => { const o = { t: {} }; for (const k in OSN) o[k] = a[k].map((v, i) => v + (b[k][i] - v) * t); for (const [s, w] of [[a.t, 1 - t], [b.t, t]]) for (const k in s) o.t[k] = (o.t[k] || 0) + s[k] * w; return o; };
export const poza = (a) => spoji(typeof a === 'string' ? { ...POZE[a], t: { [a]: 1 } } : a), izmedju = mesaj; // t = udeo svake poze, po njemu se mešaju nabori
// Glatka kriva kroz sve ključeve (monotona kubna): telo prolazi kroz pozu svojom brzinom, a staje samo tamo gde se pokret stvarno okreće ili miruje.
export function traka(kljucevi, t) { // [[vreme, poza]...] -> poza u trenutku t
  const n = kljucevi.length; if (t <= kljucevi[0][0]) return poza(kljucevi[0][1]); if (t >= kljucevi[n - 1][0]) return poza(kljucevi[n - 1][1]);
  let i = 1; while (t >= kljucevi[i][0]) i++; const K = [i - 2, i - 1, i, i + 1].map((j) => (j >= 0 && j < n ? [kljucevi[j][0], poza(kljucevi[j][1])] : null)), [[a, p], [b, q]] = [K[1], K[2]], h = b - a, u = (t - a) / h, o = { t: {} }, e = u * u * (3 - 2 * u);
  const nagib = (l, d, hl, hd) => (l * d <= 0 ? 0 : (3 * (hl + hd)) / ((2 * hd + hl) / l + (hd + 2 * hl) / d)); // Fritsch–Carlson: bez preleta preko poze
  if (kljucevi[i][1] === kljucevi[i - 1][1]) { const w = K[0] ? .055 * Math.sin(Math.PI * Math.sqrt(u)) * Math.min(1, h / .3) : 0; for (const k in OSN) o[k] = p[k].map((v, j) => v + (k === 'iz' ? 0 : (v - (K[0]?.[1][k][j] ?? v)) * w)); o.t = { ...p.t }; return o; } // zadržana poza nije zaleđena: telo malo preleti i smiri se
  for (const k in OSN) o[k] = p[k].map((v, j) => { const w = q[k][j], d = (w - v) / h, l = K[0] ? (v - K[0][1][k][j]) / (a - K[0][0]) : 0, r = K[3] ? (K[3][1][k][j] - w) / (K[3][0] - b) : 0, m0 = K[0] ? nagib(l, d, a - K[0][0], h) : 0, m1 = K[3] ? nagib(d, r, h, K[3][0] - b) : 0; return v + (m0 * u * (1 - u) ** 2 - m1 * u * u * (1 - u)) * h + (w - v) * e; });
  for (const [s, w] of [[p.t, 1 - e], [q.t, e]]) for (const k in s) o.t[k] = (o.t[k] || 0) + s[k] * w; return o;
}
const okvir = (a, b) => { const x = a.clone().normalize(), z = new V3().crossVectors(x, b).normalize(), y = new V3().crossVectors(z, x); return new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }, uKvat = (a1, b1, a2, b2) => okvir(a2, b2).multiply(okvir(a1, b1).invert());
const eul = (a) => new Q4().setFromEuler(new THREE.Euler(a[0] * D, a[1] * D, a[2] * D, 'YXZ'));

/** Vežbe: mišić koji radi svetli. ‚misic‘ = (glavni, pomoćni, vlakna glavnog, vlakna pomoćnog) po temenu; oblik je glatko polje sa ivicom na 0,5, pa je obris oštar na svakoj veličini. */
export const SJAJ = { uSnaga: { value: 0 }, uBojaM: { value: new THREE.Color('#d9f04a') } };
function saMisicem(m) {
  const pre = m.onBeforeCompile, klj = m.customProgramCacheKey; m.customProgramCacheKey = () => klj.call(m) + 'mis';
  m.onBeforeCompile = (s, r) => { pre(s, r); Object.assign(s.uniforms, SJAJ); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 misic; varying vec4 vMis;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vMis = misic;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vMis; uniform float uSnaga; uniform vec3 uBojaM;\nfloat vlakna(float v) { float x = v * 16. * 2.6, w = fwidth(x); return mix(1., .72 + .28 * smoothstep(.06, .34, abs(fract(x) - .5)), clamp(.42 / w - .35, 0., 1.)); }').replace('#include <roughnessmap_fragment>', `float mPx = fwidth(vMis.x) + fwidth(vMis.y) + 1e-5, mG = smoothstep(.5 - mPx, .5 + mPx, vMis.x), mP = smoothstep(.5 - mPx, .5 + mPx, vMis.y) * (1. - mG), mD = smoothstep(.5, .95, vMis.x);
      float vG = vlakna(vMis.z); diffuseColor.rgb = mix(diffuseColor.rgb, uBojaM * vG, mG * mix(.62, .90, mD) + mP * .34);\n#include <roughnessmap_fragment>`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uBojaM * mG * vG * uSnaga * mix(.03, .26, mD);'); };
  return m;
}
const ZIVI = ['majica', 'rukavi', 'sorc'];
export function napravi(d, { odelo = {}, misici = {}, kosa = 0, umor = 0, nered = 0, stari = false, vezba = false } = {}) { // vezba: bez reketa, obe šake drže šipku, mišići mogu da svetle
  const O = { ...OSNOVNO, ...odelo };
  const kost = {}, kosti = d.kosti.map((k) => { const b = new THREE.Bone(); b.name = k; return kost[k] = b; }), P = d.poz.map(v3), I = Object.fromEntries(d.kosti.map((k, i) => [k, i])), grupa = new THREE.Group(); let koren;
  kosti.forEach((b, i) => { const o = d.otac[i]; b.position.copy(P[i]); if (o >= 0) { b.position.sub(P[o]); kosti[o].add(b); } else koren = b; }); grupa.add(koren); grupa.updateMatrixWorld(true); const skelet = new THREE.Skeleton(kosti), del = {};
  const M = { grudi: 0, ledja: 0, ramena: 0, ruke: 0, noge: 0, ...misici, uvuci: 0 }, kroji = [], dodaj = (ime, mat, o = {}) => { let g = d.geo[ime]; if (!g) return null; if (vezba && ['trup', 'sija', 'noge', 'ruke', 'rame', 'majica', 'sorc'].includes(ime)) mat = mat.userData.mis ??= saMisicem(mat); if (g.userData.morf || g.userData.poze) { const k = kroj(g, M, !stari && O.majica.kroj === 'bez' ? '~' : ''); g = k.g; k.donji = ime === 'sorc' || ime === 'noge'; k.ime = ime; kroji.push(k); } const m = new THREE.SkinnedMesh(g, mat); m.bind(skelet, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = o.senka !== false; m.receiveShadow = o.prima !== false; grupa.add(m); del[ime] = m; return m; };
  const kruto = (ime, mat, senka = true) => { const m = new THREE.Mesh(d.geo[ime] || new THREE.BufferGeometry(), mat); m.castShadow = senka; m.receiveShadow = true; return m; };
  const ten = new THREE.Color().setRGB(...d.ten.map((v) => v / 255), THREE.SRGBColorSpace);
  dodaj('glava', kozaSjaj(new THREE.MeshPhysicalMaterial({ map: d.koza, ...KOZA })), { }); const dig = { value: new THREE.Vector2() }, koza = (r, iza) => kozaSjaj(new THREE.MeshPhysicalMaterial({ color: ten, vertexColors: true, ...KOZA, roughness: .52 }), r, dig, iza), telo = koza(0, 0), nadlaktica = O.majica.kroj === 'bez' || stari ? telo : koza(1, 0); dodaj('sake', telo);
  if (stari) { dodaj('ruke', telo); const du = '#8a8f98', tr = '#2b3142'; dodaj('duks', tkanina(du, { tip: 3 })); dodaj('duks_kragna', tkanina(du, { rebra: 520 })); dodaj('kapuljaca', tkanina(du)); dodaj('vrpce', gladak('#e4e2da', .9)); dodaj('trenerka', tkanina(tr, { tip: 3 })); }
  else { const mj = O.majica, bez = mj.kroj === 'bez', ok = mj.okov || mj.boja; dodaj('ruke', bez ? koza(0, 3) : nadlaktica); dodaj('trup', koza(0, .055)); dodaj('sija', koza(0, .024)); dodaj('noge', koza(0, -.030)); dodaj('majica', majicaMat(mj, false)); dodaj('kragna', tkanina(ok, { rebra: 520 })); dodaj('rame', bez ? koza(0, 2) : koza(1, .030)); if (bez) { dodaj('paspul', tkanina(ok, { rebra: 520 })); } else dodaj('rukavi', majicaMat(mj, true)); dodaj('sorc', tkanina(O.sorc.boja, { tip: 2, pruga: O.sorc.pruga || O.sorc.boja, rap: .8 })); }
  dodaj('carape', tkanina(stari ? '#f1f0ec' : O.carape.boja, { tip: 5, pruga: stari ? null : O.carape.pruga || null, rebra: 380 })); dodaj('patike', patikaMat(d, stari ? '#d9d5cb' : O.patike.osn, stari ? '#a8a69e' : O.patike.boja)); dodaj('pertle', gladak(stari ? '#ececec' : O.patike.pertle || '#ffffff', .9));
  if (!stari) {
    if (O.sat) { dodaj('sat', gladak(O.sat, .45)); dodaj('sat_staklo', gladak('#0b0f18', .12, { clearcoat: 1 }), { senka: false }); }
    if (O.traka) dodaj('traka', tkanina(O.traka, { rebra: 0 })); if (O.znojnica) dodaj('znojnica', tkanina(O.znojnica, { rebra: 420 })); if (O.lancic) dodaj('lancic', gladak(O.lancic, .24, { metalness: 1, envMapIntensity: 1.7 }), { senka: false });
  }
  const R_ = stari ? { ram: '#9aa1ad' } : O.reket; if (!vezba) dodaj('reket_ram', ramMat(R_.ram, R_.b2)), dodaj('reket_drska', gladak(R_.drska || '#22252d', .85)), dodaj('reket_zice', gladak(R_.zice || '#f2f2ee', .5), { senka: false });
  const nosac = (k, o) => { kost[k].add(o); o.position.sub(P[I[k]]); return o; };
  const oci = d.oci.map((o) => { const g = new THREE.SphereGeometry(o[3], 40, 28), a = g.attributes, uv = a.uv; g.rotateX(Math.PI / 2); for (let i = 0; i < uv.count; i++) { const x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i); uv.setXY(i, z > -.0002 ? .5 + x / (1.78 * o[3]) : .03, z > -.0002 ? .5 + y / (1.78 * o[3]) : .5); } const m = new THREE.Mesh(g, okoMat(d)); m.receiveShadow = true; m.position.set(o[0], o[1], o[2]); return nosac('head', m); });
  const kose = dlake(d.dlake, new V3(.0313, .2796, .102), d.mali ? 1.72 : 1); kose.position.set(...d.glava); nosac('head', kose); const uk = kose.material.uniforms; uk.uKosa.value = stari ? .85 : kosa; uk.uNered.value = stari ? 1 : nered; uk.uKapa.value = !stari && O.traka ? 1 : 0;
  const lopta = kruto('loptica', loptaMat()); lopta.visible = Boolean(!stari && O.lopta); grupa.add(lopta); if (!stari && O.torba) { const t = new THREE.Group(); for (const [i, m] of [['torba', torbaMat(O.torba)], ['torba_traka', tkanina('#dcd7c9', { rebra: 1500 })], ['torba_drske', gladak('#22252d', .85)]]) t.add(del[i] = kruto(i, m)); t.position.set(.27, 0, -.37); t.rotation.y = -.40; grupa.add(t); }
  if (!stari && O.lopta) { const m = kruto('loptica', lopta.material); m.position.set(-.43, .0335, .26); m.rotation.set(.5, .9, .2); grupa.add(m); } // rezervna loptica na podlozi; u šaci se spreda ne vidi
  let pehar = null; if (!stari && O.pehar) { pehar = napraviPehar(O.pehar.medalja, O.pehar.natpis); grupa.add(pehar.o); for (const k of ['reket_ram', 'reket_drska', 'reket_zice']) del[k].visible = false; }
  let telefon = null; if (stari && d.geo.telefon) { telefon = new THREE.Group(); telefon.add(kruto('telefon', gladak('#15171c', .3, { metalness: .3 })), kruto('telefon_ekran', new THREE.MeshBasicMaterial({ color: '#a9cdf5' }), false)); grupa.add(telefon); }
  const oblik = (o) => { const m = del.glava, k = m?.geometry.userData.izrazi; if (k) k.forEach((n, i) => { if (n in o) m.morphTargetInfluences[i] = o[n]; }); };
  const bind = (k) => P[I[k]], smer = (a, b) => bind(b).clone().sub(bind(a)), rep = (k) => v3(d.rep[I[k]]), [hv, osa] = d.reket.map(v3);
  const ST = {}; for (const [s, z] of [['l', 1], ['r', -1]]) { const go = smer('upperarm_' + s, 'lowerarm_' + s), po = smer('lowerarm_' + s, 'hand_' + s), bu = smer('thigh_' + s, 'calf_' + s), li = smer('calf_' + s, 'foot_' + s), pr = smer('hand_' + s, 'middle_01_' + s).normalize(), zg = smer('pinky_01_' + s, 'index_01_' + s).normalize(); let dl = new V3().crossVectors(pr, zg).normalize(); const kr = rep('middle_03_' + s).sub(bind('middle_01_' + s)); if (dl.dot(kr) < 0) dl.negate();
    const zgib = new V3().crossVectors(zg, pr); const sg = zgib.dot(dl) > 0 ? 1 : -1; ST[s] = { go, po, bu, li, pr, zg, dl, sg, hA: new V3().crossVectors(go, po).normalize(), hN: new V3(-1, 0, 0), st: smer('foot_' + s, 'ball_' + s).setY(0).normalize() }; }
  const svet = (k, q) => { const b = kost[k]; b.parent.updateWorldMatrix(true, false); const r = b.parent.getWorldQuaternion(new Q4()); b.quaternion.copy(r.invert().multiply(gr0.clone().multiply(q))); b.updateWorldMatrix(false, false); }; const gr0 = new Q4();
  const mesto = (k) => kost[k].getWorldPosition(new V3()), uL = (v) => grupa.worldToLocal(v);
  function ud(koren, A, Bv, cilj, pol, sek) { // dve kosti: smerovi gornje i donje kad vrh treba da bude u cilju
    const a = A.length(), b = Bv.length(), v = cilj.clone().sub(koren), L = Math.min(v.length(), (a + b) * .9995), u = v.normalize(), c = Math.min(1, Math.max(-1, (a * a + L * L - b * b) / (2 * a * L))), p = pol.clone().addScaledVector(u, -pol.dot(u)).normalize(), g = u.clone().multiplyScalar(c).addScaledVector(p, Math.sqrt(1 - c * c)), kr = koren.clone().addScaledVector(g, a), dl = koren.clone().addScaledVector(u, L).sub(kr).normalize(), h = new V3().crossVectors(g, dl); if (h.lengthSq() < 1e-8) h.crossVectors(g, p).negate(); return [g, dl, h.normalize()]; }
  const PRSTI = ['index', 'middle', 'ring', 'pinky'], ose = {}; for (const s of ['l', 'r']) { const { zg, dl } = ST[s], x = (a, b) => new V3().crossVectors(a, b), o = ose[s] = {}; // šarka i skupljanje svakog prsta
    for (const p of PRSTI) { const k = `${p}_01_${s}`, q = rep(`${p}_03_${s}`).sub(bind(k)).normalize(), a = zg.clone().addScaledVector(q, -zg.dot(q)).normalize(), ka = bind(`${p === 'middle' ? 'index' : 'middle'}_01_${s}`).clone().sub(bind(k)); o[p] = [a.multiplyScalar(Math.sign(x(a, q).dot(dl))), dl.clone().multiplyScalar(Math.sign(x(dl, q).dot(ka)))]; }
    const q = rep('thumb_03_' + s).sub(bind('thumb_02_' + s)).normalize(), a = x(q, x(x(q, dl), q)).normalize(); o.thumb = [a.multiplyScalar(Math.sign(x(a, q).dot(bind('middle_01_' + s).clone().sub(rep('thumb_03_' + s)))))]; }
  const savij = (s, j, sir) => { const m = {}, o = ose[s], dod = (k, w) => { if (w > 0) for (const p in SAKE[k]) SAKE[k][p].forEach((v, i) => { (m[p] ||= [0, 0, 0, 0, 0])[i] += v * w; }); }, te = s === 'l' && telefon ? st(.2, .3, j) : 0, lo = s === 'l' && !te && lopta.visible && !lopta.userData.slobodna ? st(.1, .2, j) : 0, sl = 1 - lo - te; // loptica se drži dok ruka nije otvorena
    if (s === 'r' || vezba) { dod(vezba ? 'sipka' : 'drska', Math.min(1, j)); dod('ravna', -j); dod('opustena', 1 - Math.min(1, Math.abs(j))); } else { const b = Math.min(1, Math.max(0, (j - .3) / .7)); dod('telefon', te); dod('lopta', lo); dod('opustena', sl * Math.min(1, j / .3) * (1 - b)); dod('pesnica', sl * b); }
    { const h = kost['hand_' + s].quaternion, os = ST[s].po.clone().normalize(), t = Math.atan2(h.x * os.x + h.y * os.y + h.z * os.z, h.w), T = new Q4().setFromAxisAngle(os, .55 * 2 * (t > Math.PI / 2 ? t - Math.PI : t < -Math.PI / 2 ? t + Math.PI : t)); kost['lowerarm_' + s].quaternion.multiply(T); h.premultiply(T.invert()); } // deo okretanja šake preuzima podlaktica, da se ručni zglob ne uvrće
    const okr = (k, os, u) => kost[`${k}_${s}`].quaternion.setFromAxisAngle(os, u * D), q = new Q4(); PRSTI.forEach((p, i) => { const [a, b, c, d] = m[p] || [0, 0, 0, 0]; okr(p + '_01', o[p][0], a).premultiply(q.setFromAxisAngle(o[p][1], (d - [2, 0, 2, 4][i] * sir) * D)); okr(p + '_02', o[p][0], b); okr(p + '_03', o[p][0], c); });
    const [x, y, z, b, c] = m.thumb || [0, 0, 0, 0, 0], v = new V3(x, s === 'l' ? y : -y, s === 'l' ? z : -z), L = v.length(); kost['thumb_01_' + s].quaternion.setFromAxisAngle(L ? v.divideScalar(L) : v.set(1, 0, 0), L * D); okr('thumb_02', o.thumb[0], b); okr('thumb_03', o.thumb[0], c); };
  const pripremi = (k) => { const q = kroji.filter((o) => o.u.poze?.[o.im(k)] && !o.u.nor?.[o.im(k)]); if (!q.length) return; const [a, b] = k.split('>'); postavi(b ? mesaj(poza(a), poza(b), .5) : poza(k), true); grupa.updateMatrixWorld(true); skelet.update(); for (const o of q) o.normaleZa(o.im(k), skelet.boneMatrices); };
  function postavi(p, samoKosti = false, zivo = false) { // zivo: odmah posle ide tkaj(), pa se obična odeća ne računa
    if (!samoKosti) { const t = Object.keys(p.t).filter((k) => p.t[k] > .002); t.forEach(pripremi); if (p.tn) for (const k in p.tn) if (p.tn[k] > .002) pripremi(k); if (t.length === 2) { pripremi(t[0] + '>' + t[1]); pripremi(t[1] + '>' + t[0]); } }
    if (umor && !stari) { p = spoji(p); p.gl[0] += 2.5 * umor; } // posle loše noći vidi se samo na očima (kapci), držanje ostaje uspravno
    gr0.copy(grupa.getWorldQuaternion(new Q4())); const pe = kost.pelvis, mk = I.pelvis; pe.position.copy(P[mk]).sub(P[d.otac[mk]]).add(v3(p.k)); pe.quaternion.copy(eul(p.kR)); for (const [k, a] of [['spine_01', p.l1], ['spine_02', p.l2], ['spine_03', p.gr], ['neck_01', p.vr], ['head', p.gl]]) kost[k].quaternion.copy(eul(a));
    kost.clavicle_r.quaternion.copy(eul(p.rR)); kost.clavicle_l.quaternion.copy(eul(p.rL)); grupa.updateMatrixWorld(true);
    for (const s of ['r', 'l']) { const S = s.toUpperCase(), o = ST[s];
      const [g, dn, h] = ud(uL(mesto('upperarm_' + s)), o.go, o.po, v3(p['d' + S]), v3(p['d' + S + 'e'])); svet('upperarm_' + s, uKvat(o.go, o.hA, g, h)); svet('lowerarm_' + s, uKvat(o.po, o.hA, dn, h));
      if (s === 'r') svet('hand_r', uKvat(osa, o.dl, v3(p.dRo), v3(p.dRn))); else svet('hand_l', uKvat(o.pr, o.dl, v3(p.dLd), v3(p.dLn)));
      const [bu, li, h2] = ud(uL(mesto('thigh_' + s)), o.bu, o.li, v3(p['n' + S]), v3(p['n' + S + 'k'])), hb = new V3(1, 0, 0), h3 = h2.dot(hb) < 0 ? h2.negate() : h2; svet('thigh_' + s, uKvat(o.bu, hb, bu, h3)); svet('calf_' + s, uKvat(o.li, hb, li, h3));
      const [ug, nag, pre, bok = 0] = p['n' + S + 'y'], y0 = Math.atan2(o.st.x, o.st.z) / D; svet('foot_' + s, eul([nag, ug - y0, 0]).premultiply(eul([0, 0, bok]))); kost['ball_' + s].quaternion.setFromAxisAngle(new V3(o.st.z, 0, -o.st.x), -pre * D); savij(s, p[s === 'r' ? 'pD' : 'pL'][0], p[s === 'r' ? 'pD' : 'pL'][1]); }
    if (samoKosti) return; if (ziva) { ziva.upali(false); if (del.trup) del.trup.visible = true; } lice(p.iz, p.oc); oblikuj(p.t, p.tn, zivo); grupa.updateMatrixWorld(true); if (lopta.visible && !lopta.userData.slobodna) lopta.position.copy(uSaci('l', ...LOPTA)); if (telefon) { telefon.visible = p.iz[1] > .4; const q = kost.hand_l.getWorldQuaternion(new Q4()).premultiply(gr0.clone().invert()), o = ST.l; telefon.position.copy(uSaci('l', ...TELEFON)); const pr = o.pr.clone().multiplyScalar(TELEFON[3]).addScaledVector(o.zg, TELEFON[4]).applyQuaternion(q), dl = o.dl.clone().applyQuaternion(q); telefon.quaternion.copy(okvir(new V3().crossVectors(pr, dl), pr)); } if (pehar) { const a = uSaci('l', .030, .040), b = uSaci('r', .030, .040), x = a.clone().sub(b).setY(0).normalize(); pehar.o.position.copy(a.add(b).multiplyScalar(.5)); pehar.o.position.y -= HVAT; pehar.o.quaternion.setFromAxisAngle(new V3(0, 1, 0), Math.atan2(-x.z, x.x)); }
  }
  function lice([tr, um, os], oc) { oblik({ treptaj: tr * .94, umor: um + (stari ? .55 : umor * .75), osmeh: os, obrve: oc[2] }); uk.uTreptaj.value = Math.min(1, tr + um * .3); oci.forEach((o) => o.rotation.set(-oc[1] * D, oc[0] * D, 0, 'YXZ')); }
  const oblikuj = (t, tn = t, zivo = false) => { for (const k of kroji) if (!zivo || !ZIVI.includes(k.ime)) k.oblikuj(k.donji ? tn : t); /* tn = šorts i butine, kad noge rade nešto drugo nego ruke */ const gk = kost.spine_03.getWorldQuaternion(new Q4()).invert(); ['l', 'r'].forEach((s, i) => { dig.value.setComponent(i, st(-.75, .15, ST[s].go.clone().normalize().applyQuaternion(kost['upperarm_' + s].getWorldQuaternion(new Q4())).applyQuaternion(gk).y)); }); };
  const uSaci = (s, od, duz, ka = 0) => { const o = ST[s], b = kost['hand_' + s], q = b.getWorldQuaternion(new Q4()); return uL(b.getWorldPosition(new V3()).add(o.dl.clone().multiplyScalar(od).addScaledVector(o.pr, duz + .045).addScaledVector(o.zg, ka).applyQuaternion(q))); };
  const vrhReketa = (u = .505) => uL(hv.clone().addScaledVector(osa, u).sub(bind('hand_r')).applyMatrix4(kost.hand_r.matrixWorld));
  kost.head.scale.setScalar(1.05); // malo veća glava: crtani stil, a lice se vidi i na maloj kartici
  let ziva = null; /** Odeća koja se računa u svakoj slici (tkanina3d.js); zove se posle postavi(). */ const tkaj = (dt) => { ziva ??= zivaTkanina(ZIVI.filter((k) => del[k]).map((ime) => ({ ime, mesh: del[ime], kroj: kroji.find((k) => k.ime === ime) })), skelet, { l: ST.l.go, r: ST.r.go }); grupa.updateMatrixWorld(true); ziva.korak(dt); if (del.trup && del.rukavi) del.trup.visible = false; }; // koža boka treba samo uz majicu bez rukava, a kad se ruka prebaci preko grudi probila bi živu tkaninu
 
  postavi(poza('stoji')); return { tkaj, get ziva() { return ziva; }, grupa, del, kost, postavi, pripremi, pozeTkanine: [...new Set(kroji.flatMap((k) => Object.keys(k.u.poze || {})))].filter((k) => !k.endsWith('~')), oblik, lopta, telefon, pehar, kose, uSaci, vrhReketa, mesto: (k) => uL(mesto(k)), lice, oblikuj, kosti, kroji, skelet, sake: ST, osaReketa: osa, dveKosti: ud, uKvat, tacka: (k, p) => uL(v3(p).sub(bind(k)).applyMatrix4(kost[k].matrixWorld)), smer: (k, p) => v3(p).applyQuaternion(kost[k].getWorldQuaternion(new Q4())), otpusti() { ziva?.ugasi(); skelet.dispose(); for (const k of kroji) k.g.dispose(); for (const m of Object.values(del)) m.material.dispose(); kose.material.dispose(); for (const o of oci) { o.geometry.dispose(); o.material.dispose(); } pehar?.otpusti(); } };
}
function ramMat(boja, b2) { // druga boja na vrhu i pri dnu glave reketa (vUvR.y ide duž cevi)
  const m = gladak(boja, .28, { clearcoat: 1, clearcoatRoughness: .12 }); if (!b2) return m; const U = { uB2: { value: new THREE.Color(b2) } }; m.customProgramCacheKey = () => 'ram2';
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUvR;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vUvR = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vUvR; uniform vec3 uB2;').replace('#include <color_fragment>', '#include <color_fragment>\n float dr = abs(vUvR.y - .5); diffuseColor.rgb = mix(diffuseColor.rgb, uB2, smoothstep(.137, .133, dr) + smoothstep(.40, .405, dr));'); };
  return m; }
function torbaMat(boja) { // vTk = (luk od gornje ivice, dužina) u metrima; vMera.x = rastojanje do ivice džepa
  const m = tkanina('#24304a', { rap: .72 }), pre = m.onBeforeCompile; m.customProgramCacheKey = () => 'torba'; m.userData.u.uPruga.value.set(boja);
  m.onBeforeCompile = (s) => { pre(s); s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb *= 1. - .32 * sav;', `float a = vTk.x, v = vTk.y, dg = v - .150 + .38 * abs(a), px1 = fwidth(v) + 1e-6, e = length(vec2(a - .150, v - .262)); vec3 krem = vec3(.80, .77, .68);
    diffuseColor.rgb = mix(diffuseColor.rgb, uPruga, smoothstep(-px1, px1, dg)); diffuseColor.rgb = mix(diffuseColor.rgb, krem, max(tr(dg + .013, .0045), step(0., dg) * step(0., a) * max(tr(e - .027, .0020), step(e, .027) * max(tr(length(vec2(a - .150, v - .222)) - .030, .0016), tr(length(vec2(a - .150, v - .302)) - .030, .0016)))));
    float zz = max(tr(a, .0085), tr(vMera.x + .012, .0050) * step(a, .112)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.020, .024, .036), zz); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42), max(tr(a, .0026), tr(vMera.x + .012, .0018) * step(a, .112)) * mix(.5, step(0., sin(v * 1500.)), clamp(.0016 / px1, 0., 1.)));
    sav = max(max(tr(abs(a) - .0125, .0008), tr(vMera.x - .001, .0012)), max(tr(dg + .0045, .0007), tr(dg + .0215, .0007))); diffuseColor.rgb *= 1. - .5 * sav;`); }; return m; }
