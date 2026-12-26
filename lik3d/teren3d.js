// Razmena na terenu u 3D-u: dva igrača koji stvarno trče, loptica, publika i kamera iz prenosa. Koriste je Duel dana (duel3d.js) i živ teren na strani Meč.
// Sve se zakaže unapred u vremenu scene (`sat`), pa isti zapis služi i za usporeni snimak iz druge kamere.
import * as THREE from './three/three.module.js';
import { napravi, poza, studio, ucitajOdelo, ucitajUdarce } from './lik3d.js';
import { BACA, Igrac, ZAMAH, medju, mek, mix, spremiHod } from './kretanje.js';
import { KAMERE, imaKadrove, napraviPadavine, napraviPubliku, slikaPublike, svetloZa } from './tribina.js';

export const TI_Z = .55, ON_Z = -24.2;
const V3 = THREE.Vector3, SIVI = { majica: { kroj: 'rukav', tip: 0, boja: '#7d838d', okov: '#6b717b' }, sorc: { boja: '#2b3142', pruga: '#2b3142' }, patike: { osn: '#c9c6bd', boja: '#8f8d86' }, carape: { boja: '#b9b7b0' }, reket: { ram: '#9aa1ad' }, sat: null };
const KLIZI = { sljaka: 1, trava: .75, beton: .5, dvorana: .5, noc: .5 }; // na šljaci se klizi, na betonu se samo zakoči
const S_POGODAK = 1.72, S_BACI = S_POGODAK + BACA; // loptica napusti ruku u BACA, pogodak je posle S_POGODAK
/** Koji od pokreta za istu loptu: u trku iz otvorenog stava, a inače po visini loptice. */
const varijanta = (vrsta, put) => { const r = Math.random(); return vrsta === 'forhend' && put > 1.4 ? (r < .7 ? 'forhendO' : 'forhend') : vrsta + (r < .24 ? 'N' : r < .50 ? 'V' : vrsta === 'forhend' && r < .72 ? 'O' : ''); };
const slucajno = (a, b) => a + Math.random() * (b - a);

/** `slika` je <img> iza platna; `sredina` je deo slike oko kog stoji kadar kad se ništa ne dešava; `zvuk(sta)` stiže na udarac i odskok. */
export async function teren3d(platno, slika, { odelo, misici, kosa, aura = '#d9f04a', stadion = null, protiv = null, sredina = [.5, .5], dpr, zvuk = () => {}, radi: samRadi = true }) {
  await ucitajOdelo([odelo, { majica: protiv }]); const d = await ucitajUdarce(); await spremiHod();
  const st = studio(platno, { senke: 2048, dpr, svetlo: stadion && svetloZa(stadion.koji, stadion.doba) }), { r, s, pod, kadar } = st, k = new THREE.PerspectiveCamera(44, .6, .1, 90), k0 = new THREE.PerspectiveCamera(44, .6, .1, 90); pod.scale.setScalar(4); kadar(.95, 3.4);
  const ti = new Igrac(napravi(d, { odelo: { ...odelo, torba: null }, misici, kosa }), { z: TI_Z, lice: Math.PI }), nula = { grudi: 0, ledja: 0, ramena: 0, ruke: 0, noge: 0 };
  // Stari ja nema živu odeću: izdaleka se nabori ne vide
  const on = new Igrac(napravi(d, { odelo: protiv === 'isto' ? { ...odelo, torba: null } : { ...SIVI, majica: { ...SIVI.majica, ...protiv } }, misici: nula, kosa: .85, nered: 1 }), { z: ON_Z, vis: 1.35, ziva: false }); on.lik.grupa.traverse((o) => { o.castShadow = false; }); s.add(ti.lik.grupa, on.lik.grupa); // njegova senka je samo mrlja ispod nogu: van domašaja je prave, a crtala bi ga dvaput; na daljini je Stari ja malo veći nego u stvarnosti, da se vidi šta radi
  const drugi = (o) => (o === ti ? on : ti), koji = stadion?.koji || 'beton';

  // ---------- loptica, senke, trag klizanja i prašina ----------
  const krug = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const mrlja = (boja, w, h, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: krug, color: boja, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .007; s.add(m); return m; };
  const lopta = new THREE.Mesh(new THREE.SphereGeometry(.085, 20, 14), new THREE.MeshBasicMaterial({ color: '#e4fb55', toneMapped: false })), senka = mrlja('#000', .34, .30, .5), senkaOn = mrlja('#000', 2.0, 1.0, .42), senkaTi = mrlja('#000', .95, .7, .34), znak = new THREE.Mesh(new THREE.CircleGeometry(.10, 24), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false })); s.add(lopta, znak); lopta.visible = senka.visible = false; znak.rotation.x = -Math.PI / 2; znak.position.y = .008; znak.scale.set(1, 1.7, 1); // trag gde je loptica pala
  const N = 26, tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); tg.setAttribute('a', new THREE.BufferAttribute(Float32Array.from({ length: N * 2 }, (_, i) => 1 - (i >> 1) / (N - 1)), 1)); tg.setIndex(Array.from({ length: N - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
  const trag = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { b: { value: new THREE.Color(aura) } }, vertexShader: 'attribute float a; varying float v; void main(){ v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 b; varying float v; void main(){ gl_FragColor = vec4(b, v * v * .75); }' })); trag.frustumCulled = false; s.add(trag); let istorija = [];
  const meta = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 40), new THREE.MeshBasicMaterial({ color: '#f4f6f2', transparent: true, opacity: 0, depthWrite: false })); meta.rotation.x = -Math.PI / 2; meta.position.y = .01; s.add(meta);
  const PR = 30, prah = [], pg = new THREE.BufferGeometry(), pp = new Float32Array(PR * 3).fill(-50), pa = new Float32Array(PR * 2); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('a', new THREE.BufferAttribute(pa, 2)); // prašina ispod stopala: samo na šljaci i, malo, na betonu
  const PRAH = { sljaka: ['#d98a5c', .50], beton: ['#cfd6e2', .10], noc: ['#cfd6e2', .10] }[koji], prahM = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: krug }, b: { value: new THREE.Color(PRAH?.[0] || '#fff') }, v: { value: 900 } }, vertexShader: 'attribute vec2 a; varying float o; uniform float v; void main(){ o = a.x; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = a.y * v / -p.z; }', fragmentShader: 'uniform sampler2D t; uniform vec3 b; varying float o; void main(){ gl_FragColor = vec4(b, o * texture2D(t, gl_PointCoord).a); }' })); prahM.frustumCulled = false; s.add(prahM);
  const pisak = (x, z) => { if (!PRAH || prah.length >= PR) return; prah.push({ x: x + slucajno(-.12, .12), y: .04, z: z + slucajno(-.10, .10), vx: slucajno(-.5, .5), vy: slucajno(.25, .8), t: 0, T: slucajno(.45, .85), r: slucajno(.10, .24) }); };
  let publika = null, padavine = null, ziv = true; if (stadion) { napraviPubliku({ ...stadion, mutno: -.3, sirina: 12.5 }).then((q) => { const p = slikaPublike(q, .85); if (!ziv) return p.otpusti(); publika = p; p.odmah(); s.add(p.o); p.reaguj('aplauz', 2.4, .7); }, () => {}); if (stadion.pada) { padavine = napraviPadavine(stadion.pada, { dubina: 22, mrak: /noc$/.test(stadion.doba) }); s.add(padavine.o); } }

  // ---------- vreme ----------
  let sat = 0, pret = 0, raf = 0, tempo = 1, ciljTempa = 1, kapija = Infinity, zurba = 1, stojiZnak = 0, cekaci = [], dogadjaji = [], letovi = [], naKraj = null;
  const doTrena = (t) => new Promise((g) => { if (!ziv || sat >= t) g(); else cekaci.push([t, g]); }), kad = (t, f) => { dogadjaji.push([t, f]); };

  // ---------- kamera: ista slika stadiona, a kadar po njoj klizi i prilazi ----------
  let w = 0, h = 0, fw = 0, fh = 0, K = KAMERE.uvod, trese = 0; const oko = { x: sredina[0], y: sredina[1], z: 1, cx: sredina[0], cy: sredina[1], cz: 1, brz: 2.4 }, v3 = new V3();
  function mera() { const b = platno.parentElement.clientWidth, c = platno.parentElement.clientHeight; if (!b || (b === w && c === h)) return; w = b; h = c; r.setSize(w, h, false); postaviKadar(); }
  function postaviKadar() { const a = w / h; fw = a > K.a ? w : h * K.a; fh = fw / K.a; for (const q of [k, k0]) { q.fov = K.fov; q.aspect = K.a; q.position.set(K.p[0], K.p[1], K.p[2]); q.lookAt(...K.m); } k0.clearViewOffset(); k0.updateProjectionMatrix(); k0.updateMatrixWorld(); prahM.material.uniforms.v.value = r.getPixelRatio() * fh / 2 / Math.tan(K.fov * Math.PI / 360); }
  const deo = (p) => { v3.copy(p).project(k0); return [(v3.x + 1) / 2, (1 - v3.y) / 2]; }; // gde je tačka na celoj slici, u udelima
  function snimi(dt) {
    const e = 1 - Math.exp(-dt * oko.brz); oko.x += (oko.cx - oko.x) * e; oko.y += (oko.cy - oko.y) * e; oko.z += (oko.cz - oko.z) * e; let tx = 0, ty = 0; if (trese > .0004) { tx = Math.sin(sat * 90) * trese; ty = Math.cos(sat * 77) * trese * .6; trese *= Math.exp(-dt * 8); }
    const z = Math.max(1, oko.z), b = w / z, c = h / z, ox = Math.min(fw - b, Math.max(0, (oko.x + tx) * fw - b / 2)), oy = Math.min(fh - c, Math.max(0, (oko.y + ty) * fh - c / 2)); k.setViewOffset(fw, fh, ox, oy, b, c); k.updateMatrixWorld();
    const i = prenos ? snimakSlika : slika; if (i) Object.assign(i.style, { position: 'absolute', inset: 'auto', left: 0, top: 0, width: `${fw}px`, height: `${fh}px`, maxWidth: 'none', objectFit: 'fill', transformOrigin: '0 0', transform: `scale(${z}) translate(${-ox}px, ${-oy}px)` });
    return [ox / fw, 1 - (oy + c) / fh, b / fw, c / fh];
  }
  /** Kuda gleda kamera: 'mirno', 'lopta' (prati razmenu), 'igrac' (priđe tebi dok udaraš) ili tačka u svetu sa uvećanjem. */
  let gledaj = 'mirno', ciljGledanja = null; const kamera = (sta, z = 1, tacka = null, brz = 2.4) => { gledaj = sta; oko.cz = z; ciljGledanja = tacka; oko.brz = brz; };
  function vodiKameru() {
    if (gledaj === 'igrac') { const g = ti.lik.grupa.localToWorld(ti.lik.mesto('spine_01')), [x, y] = deo(g), [a, b] = lopta.visible ? deo(lopta.position) : [x, y]; oko.cx = x + (a - x) * .16; oko.cy = y - .05 + (b - y) * .12; } else if (gledaj === 'mirno') { oko.cx = sredina[0]; oko.cy = sredina[1]; } else if (gledaj === 'lopta') { const [x, y] = deo(lopta.visible ? lopta.position : ti.lik.grupa.position), [a] = deo(ti.lik.grupa.position); oko.cx = sredina[0] + (x - .5) * .24 + (a - .5) * .26; oko.cy = sredina[1] + (Math.min(.80, y) - .5) * .13; } else { const [x, y] = deo(ciljGledanja); oko.cx = x; oko.cy = y; }
  }

  // ---------- loptica ----------
  /** Let od `a` do `b` od trenutka `od`, `T` sekundi; odskok na delu puta `odskok` (0–1) ili bez njega. */
  function let_(od, a, b, T, { odskok = 0, vrh = 1.2, kraj = b.y, skok = .55, znakOdskoka = false } = {}) {
    letovi = letovi.filter((q) => q.od < od); const l = { od, T, a: a.clone(), b: b.clone(), odskok, vrh, kraj, skok }; letovi.push(l); if (letovi.length > 6) letovi.shift(); if (odskok) kad(od + T * odskok, () => { zvuk('odskok'); if (znakOdskoka) { znak.position.x = mix(l.a.x, l.b.x, odskok); znak.position.z = mix(l.a.z, l.b.z, odskok); znak.material.opacity = .85; } }); return l;
  }
  const naLetu = (l, u, p) => { p.lerpVectors(l.a, l.b, u); if (!l.odskok) { p.y = l.a.y + (l.b.y - l.a.y) * u + 4 * l.vrh * u * (1 - u); return p; } if (u < l.odskok) { const v = u / l.odskok; p.y = l.a.y * (1 - v) + .08 * v + 4 * l.vrh * v * (1 - v); } else { const v = (u - l.odskok) / (1 - l.odskok); p.y = .08 + (l.kraj - .08) * v + 4 * l.skok * v * (1 - v); } return p; };
  function mestoLopte() {
    const l = letovi.findLast((q) => q.od <= sat); if (!l) { lopta.visible = false; return; }
    if (l.ruka) { lopta.visible = true; const o = l.ruka; o.lik.grupa.updateMatrixWorld(true); lopta.position.copy(o.lik.grupa.localToWorld(o.lik.uSaci('l', .0551, .0550, .0140))); l.zadnje = lopta.position.clone(); return; }
    if (l.put) { lopta.visible = true; l.put(Math.min(l.T, sat - l.od), lopta.position); return; }
    if (l.izRuke) { l.a.copy(l.izRuke.zadnje || l.a); l.izRuke = null; } const u = (sat - l.od) / l.T; if (u > 1 && !l.stoji) { lopta.visible = false; return; } lopta.visible = true; naLetu(l, Math.min(1, u), lopta.position);
  }

  // ---------- potezi igrača ----------
  /** `o` stiže do loptice na `lx` i pogađa je u trenutku `t`; vraća mesto pogotka. */
  function primi(o, { lx, t, vrsta, od = sat + .12 }) {
    vrsta = varijanta(vrsta, Math.abs(o.stani(vrsta, lx) - o.gde(od).x)); const x = o.stani(vrsta, lx), put = Math.abs(x - o.gde(od).x), kl = put > 1.5 ? KLIZI[koji] * mek(1.3, 2.6, put) : 0; o.idi(x, { od, dok: kl > .1 ? t + .10 : Math.max(od + .30, t - (put < 1.4 ? .44 : .28)), ka: vrsta.startsWith('forhend') ? .62 : .12, uspori: kl > .1 ? .5 : .36, z: o === ti ? TI_Z : ON_Z }); o.udari(vrsta, t, { klizi: kl }); return new V3(...o.mesto(vrsta, x));
  }
  const natrag = (o, od, x = 0) => { const p = Math.abs(o.x - x); o.idi(x, { od, dok: od + Math.max(.5, p / 2.3), nacin: p > 2.2 ? 'trk' : p > .75 ? 'ukr' : 'bok' }); };
  const strana = (o, lx, t) => ((o === ti ? lx >= o.gde(t).x - .1 : lx <= o.gde(t).x + .1) ? 'forhend' : 'bekhend');
  function servis(o, od) { // vraća trenutak pogotka i mesto
    const c = od + S_POGODAK; o.udari('servis', c, { strana: -1 }); const a = new V3(...o.mesto('servis', o.x)), ruka = { od, T: S_BACI, ruka: o, a, b: a }; letovi = letovi.filter((q) => q.od < od); letovi.push(ruka); const l = let_(od + S_BACI, a, a, S_POGODAK - S_BACI, { vrh: 1.226 * (S_POGODAK - S_BACI) ** 2 }); l.izRuke = ruka; return [c, a];
  }
  /** Udarac od `o` u trenutku `t` sa mesta `a` ka drugom igraču; vraća { t, vrsta, a } sledećeg pogotka. */
  function ka(o, t, a, { lx, T, vrsta = null, vrh = 1.15, odskok = null, prvi = false }) {
    const p = drugi(o); p.doskoci(t); vrsta ??= strana(p, lx, t); kad(t, () => { zvuk('udarac'); istorija = []; }); const b = primi(p, { lx, t: t + T, vrsta, od: t + .14 }); let_(t, a, b, T, { odskok: odskok ?? (prvi ? .60 : .78), vrh: prvi ? .12 : vrh, kraj: b.y }); natrag(o, t + .46, slucajno(-.3, .3)); return { t: t + T, vrsta, a: b, lx };
  }
  /** Udarac na koji drugi ne stiže. `napolje`: 'mreza' ili 'aut' kad je to greška onoga ko udara. */
  function kraj(o, t, a, { lx, T, vrh = .9, napolje = null, kratko = false }) {
    const p = drugi(o), sm = o === ti ? -1 : 1; p.doskoci(t); kad(t, () => { zvuk('udarac'); istorija = []; }); natrag(o, t + .5);
    if (napolje === 'mreza') { const b = new V3(mix(a.x, lx, .5), .45, -11.7); let_(t, a, b, T * .55, { vrh: .35 }); let_(t + T * .55, b, new V3(b.x + .1, .08, b.z - sm * .7), .38, { vrh: .06 }).stoji = true; kad(t + T * .55, () => zvuk('mreza')); return t + T * .55 + .5; }
    const z = napolje ? p.z + sm * 1.9 : kratko ? -11.9 + sm * 4.2 : p.z + sm * 4.5, b = new V3(lx * (napolje ? 1.45 : 1.12), kratko ? .35 : .85, z); let_(t, a, b, T, { odskok: napolje ? .93 : kratko ? .70 : .70, vrh, kraj: b.y, znakOdskoka: true, skok: kratko ? .30 : .55 });
    const x0 = p.gde(t + .2).x, dx = lx - x0, st = (p === ti ? dx >= 0 : dx <= 0) ? -1 : 1; if (!napolje) { p.idi(x0 + dx * .52, { od: t + .30, dok: t + T * .92, nacin: Math.abs(dx) > 1.2 ? 'trk' : 'bok', z: kratko ? p.z - sm * 2.2 : p.z }); p.udari('promasaj', t + T * .92, { strana: st, klizi: KLIZI[koji] * .8 }); } return t + T + .1;
  }

  // ---------- snimak ----------
  let zapis = [], prenos = null, snimakSlika = null;
  const zapisi = (a, b) => { zapis.push({ t: sat, a, b, l: lopta.visible ? lopta.position.clone() : null }); if (zapis.length > 900) zapis.shift(); };
  function izZapisa() { // između dve zapisane slike poza se meša, inače usporen snimak trza
    const { od, dok } = prenos, t = Math.min(dok, od + prenos.prosao); let i = zapis.findIndex((q) => q.t >= t); if (i < 0) i = zapis.length - 1; const i0 = Math.max(0, i - 1), q = zapis[i0], w = zapis[i]; for (const [o, x] of [[ti, q.a], [on, q.b]]) { const v = w.t > q.t ? Math.min(1, Math.max(0, (t - q.t) / (w.t - q.t))) : 0, y = o === ti ? w.a : w.b; o.postavi({ p: v ? medju(x.p, y.p, v) : x.p, x: mix(x.x, y.x, v) + prenos.dx, z: mix(x.z, y.z, v) + K.dz, y: mix(x.y, y.y, v) }, 0, prenos.korak); } lopta.visible = Boolean(q.l); if (q.l) { const pre = zapis[Math.max(0, i - 1)], u = q.t > pre.t ? (t - pre.t) / (q.t - pre.t) : 1; lopta.position.lerpVectors(pre.l || q.l, q.l, u); lopta.position.x += prenos.dx; lopta.position.z += K.dz; } return t >= dok;
  }

  // ---------- jedna slika ----------
  function kadarScene(dt) {
    mera(); if (!w) return; tempo += (ciljTempa - tempo) * Math.min(1, dt * 9); let kr = dt * tempo * zurba;
    if (prenos) { prenos.korak = dt * prenos.brzina(prenos.prosao); prenos.prosao += prenos.korak; if (izZapisa()) { const g = prenos.gotovo; prenos = null; g(); } }
    else {
      if (sat + kr > kapija) kr = Math.max(0, Math.min(kr, (kapija - sat) * Math.min(1, dt * 7))); sat += kr; // pred odluku vreme skoro stane, a slika ne
      if (dogadjaji.length) { const sad = dogadjaji.filter(([t]) => t <= sat); if (sad.length) { dogadjaji = dogadjaji.filter(([t]) => t > sat); sad.forEach(([, f]) => f()); } }
      ti.meta = on.meta = lopta.visible ? lopta.position : null; const a = ti.kadar(sat), b = on.kadar(sat); ti.postavi(a, 4); on.postavi(b, 3); mestoLopte(); zapisi(a, b); for (const o of [ti, on]) if (o.klizi > .15 && Math.random() < dt * 60 * .5) { const n = o.lik.mesto('ball_' + (o.udarci.at(-1)?.strana > 0 ? 'l' : 'r')); o.lik.grupa.localToWorld(n); pisak(n.x, n.z); }
      if (cekaci.length) { const g = cekaci.filter(([t]) => t <= sat); if (g.length) { cekaci = cekaci.filter(([t]) => t > sat); g.forEach(([, f]) => f()); } }
    }
    publika?.korak(dt * Math.max(.35, tempo)); padavine?.korak(dt); senka.visible = lopta.visible; if (lopta.visible) { senka.position.set(lopta.position.x, .007, lopta.position.z); senka.material.opacity = .55 * Math.max(.18, 1 - lopta.position.y / 4); if (!istorija.length || istorija[0].distanceToSquared(lopta.position) > .002) { istorija.unshift(lopta.position.clone()); if (istorija.length > N) istorija.pop(); } } else if (istorija.length) istorija.pop();
    { const g = on.lik.grupa.localToWorld(on.lik.mesto('pelvis')); senkaOn.position.x = g.x; senkaOn.position.z = g.z; }
    { const g = ti.lik.grupa.localToWorld(ti.lik.mesto('pelvis')); senkaTi.position.set(g.x, .007, g.z); } // prava senka pada ukoso; ova ga drži na zemlji
    { const P = tg.attributes.position.array, v = new V3(), c = k0.position, u = new V3(); for (let i = 0; i < N; i++) { const q = istorija[Math.min(i, istorija.length - 1)] || lopta.position, n = istorija[Math.min(i + 1, istorija.length - 1)] || q; v.subVectors(q, n).cross(u.subVectors(c, q)).normalize().multiplyScalar(.075 * (1 - i / N)); P.set([q.x + v.x, q.y + v.y, q.z + v.z, q.x - v.x, q.y - v.y, q.z - v.z], i * 6); } tg.attributes.position.needsUpdate = true; const lt = letovi.findLast((q) => q.od <= sat); trag.visible = istorija.length > 2 && !lt?.ruka && !lt?.put; }
    if (PRAH) { for (let i = 0; i < PR; i++) { const q = prah[i]; if (!q) { pp[i * 3 + 1] = -50; continue; } q.t += dt * tempo; const u = q.t / q.T; q.x += q.vx * dt * tempo; q.y += q.vy * dt * tempo * (1 - u); pp.set([q.x, q.y, q.z], i * 3); pa.set([PRAH[1] * (1 - u) * Math.min(1, u * 6), q.r * (1 + u * 1.8)], i * 2); } for (let i = prah.length - 1; i >= 0; i--) if (prah[i].t >= prah[i].T) prah.splice(i, 1); pg.attributes.position.needsUpdate = pg.attributes.a.needsUpdate = true; }
    meta.material.opacity *= Math.exp(-dt * 1.6); if (sat < stojiZnak) znak.material.opacity += (.95 - znak.material.opacity) * Math.min(1, dt * 6); else znak.material.opacity *= Math.exp(-dt * .9); if (!prenos) vodiKameru(); else prenos.vodi?.(); const is = snimi(dt); publika?.osvezi(r, k0, sat + (prenos?.prosao || 0), is); r.render(s, k);
  }
  // Ako slike kasne, platno se malo smanji (isto pravilo kao u scena.js); tačno 30 slika bez kolebanja je štednja baterije.
  let kasni = []; const meri = (dt) => { kasni.push(dt); if (kasni.length < 48) return; const a = kasni.sort((x, y) => x - y), m = a[24]; kasni = []; if (!T.stedi && m > .0205 && (m < .030 || a[40] - a[8] > .004) && r.getPixelRatio() > 1.3) { r.setPixelRatio(Math.max(1.3, r.getPixelRatio() * .84)); w = 0; } };
  function petlja(ms) { raf = requestAnimationFrame(petlja); const prozor = document.querySelector('dialog[open]'); if (!ziv || document.hidden || !T.vidi || (prozor && !prozor.contains(platno))) { pret = 0; return; } const dt = Math.min(.05, (ms - (pret || ms)) / 1000); if (T.stedi && ms - pret < 31) return; pret = ms; if (dt) meri(dt); kadarScene(dt); }

  const T = {
    ti, on, st, k, k0, lopta, koji, vidi: true, stedi: false, get sat() { return sat; }, get publika() { return publika; }, doTrena, kad, kadarScene, primi, natrag, servis, ka, kraj, let_, kamera, deo, strana, meta,
    get kapija() { return kapija; }, set kapija(t) { kapija = t; }, set tempo(t) { ciljTempa = t; }, set zurba(t) { zurba = t; }, trese(j) { trese = j; },
    /** Mesto na ekranu (px) u mirnom kadru, za dugmad preko terena. */
    naEkranu(x, y, z) { mera(); const [a, b] = deo(v3.set(x, y, z)), ox = Math.min(fw - w, Math.max(0, sredina[0] * fw - w / 2)), oy = Math.min(fh - h, Math.max(0, sredina[1] * fh - h / 2)); return [a * fw - ox, b * fh - oy]; },
    /** Sve na početak: igrači na svojim mestima, loptice nema. */
    mirno(xTi = 0, xOn = 0) { ti.postavi0(xTi, TI_Z); on.postavi0(xOn, ON_Z); letovi = []; dogadjaji = []; kapija = Infinity; istorija = []; prah.length = 0; },
    skloniLoptu() { letovi = []; istorija = []; },
    /** Let po sopstvenoj putanji: { od, T, put(sekundi od početka, mesto) }. */
    poseban(l) { letovi = [l]; },
    /** Trag loptice koji se vidi `sek` sekundi. */
    znak(p, sek) { znak.position.x = p.x; znak.position.z = p.z; stojiZnak = sat + sek; },
    uRuci(o) { letovi = [{ od: sat, T: 1e9, ruka: o, a: new V3(), b: new V3() }]; },
    /** Usporeni snimak zapisa od `od` do `dok` iz druge kamere. `slikaZa(ime)` vraća <img> za tu kameru. Ako tih slika nema (sneg, kiša), ide isti ugao, izbliza. */
    async snimak(od, dok, ko, slikaZa) {
      dok = Math.min(dok, Math.max(od + .5, (T.poslednjiPogodak ?? dok) + .85)); // snimak stane dok je igrač još u kadru
      const prva = zapis.find((q) => q.t >= od)?.t; if (!ziv || prva === undefined || dok - prva < .4) return; const ima = stadion && imaKadrove(koji, stadion.doba), id = ima ? (ko === 'ti' ? 'bok' : 'preko') : 'uvod', uKontaktu = zapis.find((q) => q.t >= (T.poslednjiPogodak || od)) || zapis.at(-1), dx = id === 'bok' ? .1 - uKontaktu.a.x : 0, im = ima ? await slikaZa(id).catch(() => null) : null; if (!ziv) return;
      const pre = { K, x: oko.x, y: oko.y, z: oko.z }; if (im) { K = { ...KAMERE[id], dz: -TI_Z }; snimakSlika = im; im.hidden = false; postaviKadar(); Object.assign(oko, { x: .5, y: .5, z: 1, cx: .5, cy: .5, cz: 1.02, brz: .5 }); if (h < fh * .9) oko.y = oko.cy = .6; publika?.mutnoca(2); publika?.iznova(); istorija = []; for (const o of prah) o.t = 9; } else snimakSlika = slika;
      await new Promise((g) => { prenos = { dx, od: prva, dok, prosao: 0, gotovo: g, brzina: (u) => (Math.abs(prva + u - (T.poslednjiPogodak || 0)) < .34 ? .16 : .42), vodi: () => { const o = ko === 'ti' ? ti : on, p = o.lik.grupa.localToWorld(o.lik.mesto('pelvis')), [x, y] = deo(new V3(p.x, id === 'uvod' ? 1.0 : 1.35, p.z)); oko.cx = im ? mix(.5, x, .6) : x; if (!im) oko.cy = y; if (!im) oko.cz = 1.7; } }; T.prekiniSnimak = () => { if (prenos) { prenos = null; g(); } }; }); T.prekiniSnimak = null;
      if (im) { im.hidden = true; K = pre.K; snimakSlika = null; postaviKadar(); publika?.mutnoca(-.3); publika?.iznova(); } snimakSlika = null; istorija = []; Object.assign(oko, { x: pre.x, y: pre.y, z: pre.z, brz: 2.4 }); kamera('mirno');
    },
    ugasi() { ziv = false; cancelAnimationFrame(raf); cekaci.forEach(([, g]) => g()); cekaci = []; T.prekiniSnimak?.(); ti.lik.otpusti(); on.lik.otpusti(); publika?.otpusti(); padavine?.otpusti(); krug.dispose(); r.dispose(); r.forceContextLoss(); },
    kreni() { if (samRadi && ziv) raf = requestAnimationFrame(petlja); },
  };
  mera(); await r.compileAsync(s, k); if (!ziv) return null;
  for (const n of ['spreman', 'ceka', 'stisni', 'slavi']) ti.lik.pripremi(n); // nabori za stav i trk, da prvi trk ne zastane; za udarce se spreme usput
  return T;
}
export { S_POGODAK, V3, ZAMAH, mek, mix, poza, slucajno };
