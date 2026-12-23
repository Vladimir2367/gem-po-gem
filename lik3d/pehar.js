// Pehar mesečnog kupa: pravi se u kodu (tokareni oblik, dve drške, zlatna loptica na poklopcu), pa nema šta da se preuzima.
// Mere u metrima; osnova je na nuli, a drške se hvataju na visini HVAT, po RAZMAK od sredine.
import * as THREE from './three/three.module.js';

export const METALI = { zlato: '#e8b445', srebro: '#cfd5dc', bronza: '#b8743a' };
export const HVAT = .245, RAZMAK = .150;
// Metal živi od onoga što se u njemu ogleda: svetli prozori, tamna ivica i topao pod, bez slike sa strane.
const mek = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let odraz = null;
function okolina() {
  if (odraz) return odraz;
  const w = 256, h = 128, p = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = j / h, u = i / w; // v: 0 je dole, 1 gore
    let s = .06 + .30 * mek(.50, .95, v) + .22 * mek(.46, .10, v); s *= 1 - .75 * Math.exp(-(((v - .50) / .030) ** 2)); // tamna crta na horizontu
    for (const [x, sir, a, b, jak] of [[.20, .055, .56, .90, 5.5], [.33, .018, .54, .86, 3.2], [.58, .030, .55, .88, 4.2], [.80, .070, .60, .92, 3.4], [.07, .020, .52, .80, 2.2], [.655, .012, .20, .90, 2.6], [.850, .030, .24, .90, 3.4], [.735, .006, .30, .84, 1.3]]) { const d = Math.abs(((u - x + 1.5) % 1) - .5); s += jak * (1 - mek(sir * .8, sir, d)) * mek(a - .02, a + .02, v) * (1 - mek(b - .02, b + .02, v)); }
    const k = (j * w + i) * 4, t = mek(.52, .30, v); p[k] = s * (1 + .10 * t); p[k + 1] = s; p[k + 2] = s * (1 - .16 * t); p[k + 3] = 1;
  }
  odraz = new THREE.DataTexture(p, w, h, THREE.RGBAFormat, THREE.FloatType); odraz.mapping = THREE.EquirectangularReflectionMapping; odraz.magFilter = odraz.minFilter = THREE.LinearFilter; odraz.needsUpdate = true; return odraz;
}
const glatko = (t, n) => new THREE.CatmullRomCurve3(t.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(n).map((p) => new THREE.Vector2(Math.max(.0001, p.x), p.y));

/** `medalja`: zlato, srebro ili bronza; `natpis`: dva reda na pločici. Vraća { o, otpusti }. */
export function napraviPehar(medalja, natpis = []) {
  const boja = METALI[medalja] || METALI.zlato, o = new THREE.Group(), env = okolina();
  const zl = new THREE.MeshPhysicalMaterial({ color: boja, metalness: 1, roughness: .17, envMap: env, envMapIntensity: 1.6, side: THREE.DoubleSide, clearcoat: .35, clearcoatRoughness: .1 }), mat = new THREE.MeshPhysicalMaterial({ color: boja, metalness: 1, roughness: .46, envMap: env, envMapIntensity: 1.4 });
  const crn = new THREE.MeshPhysicalMaterial({ color: '#12161d', roughness: .28, clearcoat: 1, clearcoatRoughness: .08, envMap: env, envMapIntensity: .55 });
  const dodaj = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; o.add(x); return x; }, tok = (t, n, m) => dodaj(new THREE.LatheGeometry(glatko(t, n), 72), m);
  // postolje sa zaobljenim ivicama
  tok([[.0001, 0], [.070, 0], [.0735, .003], [.0735, .020], [.071, .0235], [.066, .025], [.0645, .029], [.0645, .058], [.062, .0615], [.050, .0620], [.0001, .0620]], 90, crn);
  tok([[.0001, .062], [.056, .062], [.0575, .065], [.055, .069], [.040, .078], [.022, .093], [.0135, .112], [.0125, .121], [.020, .1265], [.0225, .1315], [.020, .1365], [.0125, .142], [.013, .150], [.026, .160]], 110, zl); // stopa, vrat i čvor
  tok([[.0001, .157], [.024, .158], [.045, .168], [.066, .189], [.081, .219], [.090, .256], [.0955, .292], [.0985, .318], [.1035, .3245], [.1045, .3285], [.1015, .3315], [.0960, .3310], [.0930, .322], [.0905, .300]], 120, zl); // čaša
  for (const [y, r] of [[.2575, .0905], [.2905, .0955]]) { const t = dodaj(new THREE.TorusGeometry(r, .0021, 10, 90), zl); t.rotation.x = Math.PI / 2; t.position.y = y; }
  tok([[.0905, .2570], [.0938, .2740], [.0962, .2910]], 12, mat); // mat pojas između dva prstena
  tok([[.1000, .3315], [.0970, .3370], [.0830, .3520], [.0580, .3665], [.0300, .3760], [.0150, .3825], [.0100, .3900], [.0105, .3950]], 70, zl); // poklopac
  // zlatna loptica sa šavom
  { const g = new THREE.SphereGeometry(.0285, 96, 64), p = g.attributes.position, v = new THREE.Vector3(), cr = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const a = Math.atan2(v.z, v.x), s = Math.abs(v.y - .62 * Math.sin(2 * a) * Math.sqrt(Math.max(0, 1 - v.y * v.y))), k = 1 - .055 * Math.max(0, 1 - s / .13) ** 1.5; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); const b = .14 + .86 * mek(.05, .15, s); cr.set([b, b, b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cr, 3)); g.computeVertexNormals(); const m = zl.clone(); m.vertexColors = true; dodaj(g, m).position.y = .4205; }
  for (const s of [1, -1]) { // drške: izlaze ispod pojasa, izvijaju se napolje i vraćaju pod ivicu
    const t = [[.078, .206], [.098, .196], [.124, .200], [.143, .220], [RAZMAK, HVAT], [.1475, .275], [.133, .303], [.114, .3165], [.0995, .3135]].map(([x, y]) => new THREE.Vector3(s * x, y, 0)), c = new THREE.CatmullRomCurve3(t, false, 'centripetal'), g = new THREE.TubeGeometry(c, 64, .0062, 12), p = g.attributes.position, sr = new THREE.Vector3();
    for (let i = 0; i <= 64; i++) { c.getPointAt(i / 64, sr); const k = 1.25 - .45 * Math.sin(Math.PI * i / 64) + .25 * Math.exp(-(((i / 64 - .5) / .16) ** 2)); for (let j = 0; j <= 12; j++) { const n = i * 13 + j; p.setXYZ(n, sr.x + (p.getX(n) - sr.x) * k, sr.y + (p.getY(n) - sr.y) * k, (p.getZ(n)) * k); } } g.computeVertexNormals(); dodaj(g, zl); }
  let slika = null; if (natpis.length) { // pločica na postolju, ugravirana
    const c = document.createElement('canvas'); c.width = 512; c.height = 176; const x = c.getContext('2d'); x.fillStyle = boja; x.fillRect(0, 0, 512, 176); x.strokeStyle = 'rgba(30,20,6,.55)'; x.lineWidth = 5; x.strokeRect(12, 12, 488, 152); x.fillStyle = 'rgba(28,18,4,.88)'; x.textAlign = 'center'; natpis.slice(0, 2).forEach((t, i) => { x.font = `800 ${natpis.length > 1 ? (i ? 44 : 58) : 72}px "Sofia Sans Condensed", "Arial Narrow", sans-serif`; x.fillText(t, 256, natpis.length > 1 ? (i ? 138 : 84) : 114, 460); });
    slika = new THREE.CanvasTexture(c); slika.colorSpace = THREE.SRGBColorSpace; slika.anisotropy = 4; const g = new THREE.CylinderGeometry(.0651, .0651, .0245, 24, 1, true, -.52, 1.04); dodaj(g, new THREE.MeshPhysicalMaterial({ map: slika, metalness: .75, roughness: .34, envMap: env, envMapIntensity: .8 })).position.y = .0435; }
  return { o, otpusti() { o.traverse((m) => { m.geometry?.dispose(); m.material?.dispose?.(); }); slika?.dispose(); } };
}
