// Film nedelje u 3D-u: kadrovi, doba dana, usporenja i prelazi. Sve je funkcija vremena, pa slika za slikom ispada isto na svakom telefonu.
// Šta piše u kadru i koliko traje zna snimak.js; ovde je samo šta se vidi. Natpise crta snimak.js, iza lika i ispred njega.
import * as THREE from './three/three.module.js';
import { ODBIJANJE, POKRETI, napravi, odbijena, osvetli, poza, zamah, studio, traka, ucitajOdelo, ucitajPehar, ucitajUdarce } from './lik3d.js';
import { KAMERE as KAM, napraviPubliku, svetloZa } from './tribina.js';
import { Igrac, spremiHod } from './kretanje.js';

export const W = 1080, H = 1920;
const SIVI = { majica: { kroj: 'rukav', tip: 0, boja: '#7d838d', okov: '#6b717b' }, sorc: { boja: '#2b3142', pruga: '#2b3142' }, patike: { osn: '#c9c6bd', boja: '#8f8d86' }, carape: { boja: '#b9b7b0' }, reket: { ram: '#9aa1ad' }, sat: null };
const izm = (a, b, x) => Math.min(b, Math.max(a, x)), mek = (a, b, x) => { const u = izm(0, 1, (x - a) / (b - a)); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
// Vreme pokreta po delovima: [[vreme kadra, vreme pokreta], …]; tako nastaje usporenje oko pogotka
const vreme = (t, z) => { if (t <= z[0][0]) return z[0][1]; for (let i = 1; i < z.length; i++) if (t < z[i][0]) { const [a, p] = z[i - 1], [b, q] = z[i]; return mix(p, q, (t - a) / (b - a)); } return z.at(-1)[1]; };
export const POGODAK = 3; // sekunda velikog servisa u kojoj reket pogodi lopticu
const VELIKI = [[0, .0], [1.0, .40], [2.1, .60], [POGODAK, .72], [3.7, .755], [5, 1.12]], KRATKI = [[0, .17], [.55, .56], [1.0, .72], [2.5, 1.2]];
const ucitajSliku = (src) => new Promise((da, ne) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => da(i), () => da(i)) : da(i)); i.onerror = () => ne(new Error('nema slike ' + src)); i.src = src; });

// iz koje kamere je koji kadar i u koje doba dana, ako raspored (snimak.js) ne kaže drugačije
const DOBA = { zora: 'jutro', naslov: 'zalazak', kilaze: 'zalazak', navike: 'dan', lice: 'jutro', saka: 'dan', okret: 'zalazak', kup: 'noc', spisak: 'noc' };
const KAMERA = (kd) => (kd.id === 'dan' ? { forhend: 'bok', bekhend: 'bok', trk: 'bok', trkbek: 'bok', servis: 'odozdo', sirom: 'odozdo' }[kd.pokret] || 'kartica' : { zora: 'uvod', tunel: 'tunel', spisak: 'uvod', naslov: 'odozdo', rekordi: 'odozdo', servis: 'odozdo', kraj: 'odozdo', forhend: 'bok', rival: 'preko' }[kd.id] || 'kartica');
/** `kadrovi`: [{ id, od, traje, … }] iz snimak.js; `natpis(sloj, x, kadar, u)` crta tekst ('iza' lika ili 'ispred'); `odece` je do četiri odela za dane u nedelji. Vraća { crtaj(x, t), otpusti }. */
export async function napraviSnimak({ izgled, odece = [], stadion, rival = null, pehar = null, kadrovi, natpis, teren = null }) {
  await ucitajOdelo([izgled.odelo, ...odece, { majica: rival }]); const d = await ucitajUdarce(); await spremiHod(); if (pehar) await ucitajPehar();
  const { koji } = stadion, dobaZa = (id, doba) => (koji === 'dvorana' ? 'dan' : koji === 'noc' ? 'noc' : doba), slike = {}, put = `${new URL('.', import.meta.url).href}stadioni/`, uzimaju = {};
  const slikaZa = (id, doba) => { const ds = dobaZa(id, doba), k = `${ds}-${KAM[id].slika}`; return uzimaju[k] ??= (id === 'tunel' ? Promise.all([ucitajSliku(`${put}${koji}-${ds}-kartica.webp`), ucitajSliku(`${put}tunel.webp`)]).then(([a, b]) => { const c = document.createElement('canvas'); c.width = 900; c.height = 1080; const x = c.getContext('2d'); x.drawImage(a, 117, -65, 666, 799); x.drawImage(b, 0, 0, 900, 1080); return c; }) : ucitajSliku(`${put}${koji}-${k}.webp`)).then((s) => { slike[k] = s; }, (g) => { uzimaju[k] = null; throw g; }); }; // svaka slika se uzme kad je traži neki kadar
  const spremiSlike = (kadrovi) => Promise.all(kadrovi.map((kd) => slikaZa(KAMERA(kd), kd.doba || DOBA[kd.id] || 'zalazak')));
  await spremiSlike(kadrovi);
  const platno = document.createElement('canvas'), prvo = dobaZa('kartica', 'zalazak'), st = studio(platno, { dpr: 1, senke: 2048, svetlo: svetloZa(koji, prvo) }), { r, s, pod, kadar } = st, k = new THREE.PerspectiveCamera(30, 1, .05, 120); r.setSize(W, H, false);
  const { odelo, misici, kosa } = izgled, nula = { grudi: 0, ledja: 0, ramena: 0, ruke: 0, noge: 0 }, moji = [odelo, ...odece].map((o) => napravi(d, { odelo: { ...o, torba: null }, misici, kosa }));
  const on = napravi(d, { odelo: rival === 'isto' ? { ...odelo, torba: null } : { ...SIVI, majica: { ...SIVI.majica, ...rival } }, misici: nula, kosa: .85, nered: 1 }), sa = pehar ? napravi(d, { odelo: { ...odelo, torba: null, pehar }, misici, kosa }) : null, svi = [...moji, on, sa].filter(Boolean); let ti = moji[0];
  svi.forEach((l) => s.add(l.grupa)); pod.scale.setScalar(4);
  const pub = await napraviPubliku({ ...stadion, doba: prvo, mutno: .4, sirina: 14 }); pub.odmah(); pub.o.traverse((o) => { o.layers.set(1); }); s.add(pub.o); const uP = pub.o.material.uniforms;
  const neba = new Map([[st.nebo, s.environment]]); let sad = prvo; const osvetljenje = (doba) => { if (doba === sad) return; sad = doba; osvetli(st, svetloZa(koji, doba), svi, neba); pub.doba(doba); };
  // imena iscrtana na terenu između servis linije i mreže; providno platno crta snimak.js
  const krd = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 5.3), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, color: '#fffaf2' })); krd.rotation.x = -Math.PI / 2; krd.position.set(0, .01, -8.35); krd.layers.set(1); krd.visible = false; s.add(krd);
  const postaviTeren = (c) => { krd.material.map?.dispose(); krd.material.map = c && Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }); krd.material.needsUpdate = true; }; postaviTeren(teren);
  // loptica izbliza: isti filc i šav kao na modelu, slikana jednom pa se samo uvećava
  const lop = document.createElement('canvas'); lop.width = lop.height = 1000; { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), ti.lopta.material); m.layers.set(2); m.rotation.set(.5, .4, .3); s.add(m); st.sv.forEach((l) => l.layers.enable(2)); const c = new THREE.PerspectiveCamera(20, W / H, .1, 20); c.position.set(0, 0, 11); c.layers.set(2); r.render(s, c); const v = 2 * 11 * Math.tan(10 * Math.PI / 180), px = H / v * 2.004; lop.getContext('2d').drawImage(platno, (W - px) / 2, (H - px) / 2, px, px, 0, 0, 1000, 1000); s.remove(m); m.geometry.dispose(); }
  const mutne = {}, mutna = (f) => (mutne[f] ??= (() => { let c = slike[f]; for (const n of [90, 34]) { const q = document.createElement('canvas'); q.width = n; q.height = Math.round(n * slike[f].height / slike[f].width); const x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, q.width, q.height); c = q; } return c; })());
  const novo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, zbir = novo(), xz = zbir.getContext('2d'), kopija = novo(), xk = kopija.getContext('2d'), v3 = new THREE.Vector3(); let pr = {}; // pr = deo slike stadiona koji se vidi
  const vinjeta = novo(); { const x = vinjeta.getContext('2d'), g = x.createRadialGradient(W / 2, H * .46, H * .30, W / 2, H * .5, H * .74); g.addColorStop(0, 'rgba(4,7,16,0)'); g.addColorStop(1, 'rgba(4,7,16,.62)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }

  /** Kamera `id` sa uvećanjem z oko tačke (cx, cy) slike, u udelima. `dub` 0–1: koliko stadion zaostaje za likom, pa se vidi dubina. */
  function gledaj(id, z = 1, cx = .5, cy = .5, dub = 0) {
    const c = KAM[id], fw = c.a * H, isecak = (q) => { const w = W / q, h = H / q; return [izm(0, fw - w, cx * fw - w / 2), izm(0, H - h, cy * H - h / 2), w, h]; }, [x, y, w, h] = isecak(z), [X, Y, B, V] = isecak(Math.max(1, 1 + (z - 1) * (1 - dub)));
    k.fov = c.fov; k.aspect = c.a; k.position.set(...c.p); k.lookAt(...c.m); k.setViewOffset(fw, H, x, y, w, h); k.updateMatrixWorld(); pr = { id, x: X / fw, y: Y / H, w: B / fw, h: V / H };
  }
  const tacka = (id, p) => { const c = KAM[id], q = new THREE.PerspectiveCamera(c.fov, c.a, .05, 120); q.position.set(...c.p); q.lookAt(...c.m); q.updateMatrixWorld(); v3.set(...p).project(q); return [(v3.x + 1) / 2, (1 - v3.y) / 2]; }; // gde je tačka na slici, u udelima
  const ekran = (p) => { v3.copy(p).project(k); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
  const LICE = tacka('kartica', [.0, 1.70, 0]), SAKA = tacka('kartica', [.13, 1.16, .4]);
  const lopta = (x, px, py, rr, ug = 0) => { if (rr < .6) return; x.save(); x.translate(px, py); x.rotate(ug); x.drawImage(lop, -rr, -rr, 2 * rr, 2 * rr); x.restore(); };
  // prelaz: loptica poleti u kameru i prekrije sliku; sledeći kadar počinje tako što se od nje udaljava
  const naKameru = (x, u, [x0, y0], r0) => { const e = u ** 2.6; lopta(x, mix(x0, W * .5, Math.min(1, u * 1.15)), mix(y0, H * .5, Math.min(1, u * 1.15)), mix(r0, 1450, e), u * 5); };
  const saKamere = (x, u, [x1, y1]) => { if (u < 1) lopta(x, mix(W * .5, x1, u), mix(H * .5, y1, u), 1450 * (1 - u) ** 2.4, -u * 4); };
  const spremnost = (p, t, faza = 0) => { p.k[1] += .012 * Math.sin(t * 5.2 + faza); return p; };
  // diše, prebacuje težinu i jednom pogleda u stranu
  const zivi = (p, t) => { const d = Math.sin(t * 1.7), w = Math.sin(t * .8 + .4); p.k[0] += .010 * w; p.kR[2] -= w; p.l1[2] += .6 * w; p.gr[2] += .4 * w; p.gr[0] -= .8 * d; p.rR[2] += .7 * d; p.rL[2] -= .7 * d; p.dR[0] += .009 * w; p.dL[0] += .009 * w; p.gl[1] += 5 * Math.sin(t * .9 + 1); return p; };
  const iz = new Map(); // mesto loptice u trenutku kad napusti ruku, za svako odelo
  function odbija(l, u) { // ceo pokret „odbija lopticu“ u trenutku u
    const z = POKRETI.odbija, q = ODBIJANJE.find(([a, b]) => u >= a && u < b), b = l.lopta; b.visible = u > .42 && u < 3.3; b.userData.slobodna = false; const kl = q && l.grupa.uuid + q[0];
    if (q && !iz.has(kl)) { l.postavi(traka(z, q[0])); iz.set(kl, b.position.clone()); } b.userData.slobodna = Boolean(q); l.postavi(traka(z, u)); if (q) { odbijena(b, (u - q[0]) / (q[1] - q[0]), iz.get(kl), l.uSaci('l', .0551, .0550, .0140)); b.rotation.x = u * 9; }
  }
  const pre_ = new Map(), zam = (l, ime, t) => { const d = t - (pre_.get(l) ?? 99); pre_.set(l, t); l.postavi(zamah(ime, t), false, true); l.tkaj(d > 0 && d < .2 ? d : 0); }; // zamah sa živom odećom, slika po slika
  const baci = new Map();
  function servira(l, q) { // servis u trenutku pokreta q, sa lopticom iz ruke do reketa; vraća mesto pogotka
    const b = l.lopta, sv = (x) => (x < .36 ? -1.76 + x / .36 * .96 : x < .72 ? -.80 + (x - .36) / .36 * .80 : x - .72); b.visible = true; b.userData.slobodna = false; if (!baci.has(l)) { l.postavi(zamah('servis', -.80)); const a = b.position.clone(); l.postavi(zamah('servis', 0)); baci.set(l, [a, l.vrhReketa(.44)]); } // q je u staroj meri filma: ruka pusti u .36, pogodak u .72
    const [a, c] = baci.get(l); zam(l, 'servis', sv(q)); b.userData.slobodna = q > .36; if (q > .36) { const u = Math.min(1, (q - .36) / .36); b.position.lerpVectors(a, c, u); b.position.y += 1.15 * 4 * u * (1 - u) * .32; } b.visible = q < .722; return c;
  }

  // Trk do loptice: potrči, prokliza i udari u sekundi `kad`; plan se napravi jednom po odelu, pa je i dalje sve funkcija vremena.
  const igraci = new Map(), trci = (l, kl, napravi_) => { const k = l.grupa.uuid + kl; if (!igraci.has(k)) { const ig = new Igrac(l, { lice: .25 }); napravi_(ig); igraci.set(k, ig); } return igraci.get(k); };
  const uTrku = (l, vrsta, kad, odakle, dubina = 0) => trci(l, `${vrsta}${kad}`, (ig) => { ig.postavi0(odakle, dubina); ig.lice = vrsta === 'forhend' ? .30 : -.30; ig.idi(0, { od: 0, dok: kad + .16, z: dubina, nacin: 'trk', ka: vrsta === 'forhend' ? .62 : .12, ubrza: .02, uspori: .46 }); ig.udari(vrsta, kad, { klizi: 1 }); });
  const pogoci = new Map(), pogodi = (ig, kad) => { if (!pogoci.has(ig)) { ig.postavi(ig.kadar(kad)); const g = ig.lik.grupa; g.updateMatrixWorld(true); pogoci.set(ig, g.localToWorld(ig.lik.vrhReketa(.44))); } return pogoci.get(ig); }; // gde je reket u trenutku pogotka, dok još klizi
  // loptica preko slike: doleti do mesta pogotka `c` u trenutku `kad`, pa ode nazad preko mreže
  const kroz = (x, u, kad, c, s) => { const w = u < kad ? (kad - u) / .62 : (u - kad) / .42; if (w > 1) return; const ide = u < kad ? 1 : 1.25; lopta(x, c[0] - s * 330 * w * ide, mix(c[1], H * (u < kad ? .30 : .12), w), mix(22, 210, w ** 2.1), u * 9); }; // protivnik je iza kamere: loptica dođe iz nje i vrati se pored nje, ne preko tela

  // ---------- kratki kadrovi za dane u nedelji; svaki dan dobije drugi pokret ----------
  const DAN = {
    trk(u, T) { const ig = uTrku(ti, 'forhend', 1.0, 2.5), w = pogodi(ig, 1.0); ig.postavi(ig.kadar(u + .12)); gledaj('bok', 1.0 + .06 * mek(0, T, u), .5, .5, .4); const c = ekran(w); return { brzo: u > .1 && u < 1.25 ? 10 : 0, udar: .88, preko: (x) => kroz(x, u, .88, c, 1) }; },
    trkbek(u, T) { const ig = uTrku(ti, 'bekhend', 1.0, -2.5), w = pogodi(ig, 1.0); ig.postavi(ig.kadar(u + .12)); gledaj('bok', 1.0 + .06 * mek(0, T, u), .5, .5, .4); const c = ekran(w); return { brzo: u > .1 && u < 1.25 ? 10 : 0, udar: .88, preko: (x) => kroz(x, u, .88, c, -1) }; },
    forhend(u, T) { ti.grupa.rotation.y = .32; zam(ti, 'forhendBomba', u - .75); gledaj('bok', 1.02 + .08 * mek(0, T, u), .5, .5, .4); return { brzo: u > .45 && u < 1.05, udar: .75 }; },
    bekhend(u, T) { ti.grupa.rotation.y = -.35; zam(ti, 'bekhend', u - .75); gledaj('bok', 1.10 - .06 * mek(0, T, u), .5, .5, .4); return { brzo: u > .45 && u < 1.05, udar: .75 }; },
    servis(u, T) { ti.grupa.rotation.y = -.10; servira(ti, vreme(u, KRATKI)); gledaj('odozdo', 1.02 + .07 * mek(0, T, u), .5, .47, .4); return { brzo: u > .55 && u < 1.35, udar: 1 }; },
    slavi(u, T) { ti.grupa.rotation.y = .12; ti.grupa.position.x = .16; ti.postavi(traka(POKRETI.slavlje, u + .1)); gledaj('kartica', 1.12 + .08 * mek(0, T, u), .52, .52, .5); return { publika: [2, .3, .8] }; },
    odbija(u) { ti.grupa.rotation.y = -.22; ti.grupa.position.x = .2; odbija(ti, .8 + u); gledaj('kartica', 1.14, .5, .56, .5); return { publika: [0, 0, 0] }; },
    ponos(u, T) { ti.grupa.rotation.y = .3 - .22 * mek(0, T, u); ti.grupa.position.x = .16; ti.postavi(zivi(traka([[0, 'stoji'], [.7, 'ponos'], [T + 1, 'ponos']], u), u)); gledaj('kartica', 1.34 - .16 * mek(0, T, u), .52, .46, .5); return { publika: [0, 0, 0] }; },
    sirom(u, T) { ti.grupa.rotation.y = .05; ti.postavi(traka([[0, 'stisni'], [.2, 'stisni'], [.7, 'sirom'], [T + .2, 'sirom']], u)); gledaj('odozdo', 1.0 + .06 * mek(0, T, u), .5, .5, .4); return { publika: [2, .2, .9], brzo: u > .2 && u < .7 }; },
  };
  let KONTAKT_C = [W * .3, H * .5];
  const KADAR = {
    zora(u, T) { // prazan teren u zoru, sam odbija lopticu; kamera se polako diže sa njega na ceo teren
      ti.grupa.rotation.y = Math.PI; ti.grupa.position.set(0, 0, .55); kadar(.95, 3.4); odbija(ti, .55 + u * .93); const e = mek(.2, T, u); gledaj('uvod', 1.62 - .60 * e, .5, .70 - .22 * e); return { vidi: [ti], preko: (x) => { if (u > T - .32) naKameru(x, (u - T + .32) / .32, [W * .5, H * .62], 4); } };
    },
    tunel(u, T) { // sa leđa kroz tunel, ka svetlu; na kraju slika pobeli, pa sledeći kadar kreće na terenu
      const ig = trci(ti, 'tunel', (q) => { q.postavi0(0, 1.2); q.lice = Math.PI; q.idi(0, { od: 0, dok: 3.1, z: -8.4, nacin: 'trk', ubrza: .01, uspori: .01 }); q.putevi[0].f0 = 0; }); ig.postavi(ig.kadar(u + .1)); kadar(.95, 1.8, 0, ig.gde(u + .1).z); gledaj('tunel', 1.02 + .16 * mek(0, T, u), .5, .5, 0); const b = mek(T - .5, T, u);
      return { publika: null, tamnije: .55 * (1 - mek(.6, T - .3, u)), vidi: [ti], preko: (x) => { if (b > 0) { x.fillStyle = `rgba(255,250,240,${b})`; x.fillRect(0, 0, W, H); } } };
    },
    naslov(u, T) { ti.grupa.rotation.y = .10; ti.postavi(zivi(traka([[0, 'stoji'], [.35, 'stoji'], [1.0, 'ponos'], [T + 1, 'ponos']], u), u)); gledaj('odozdo', 1.10 - .08 * mek(0, T, u), .5, .5, .5); return { publika: [1, 0, .7], vidi: [ti] }; },
    dan(u, T, kd) { ti = moji[kd.odelo % moji.length]; const o = DAN[kd.pokret](u, T); return { publika: [0, 0, 0], vidi: [ti], ...o }; },
    kilaze(u, T) { ti.grupa.rotation.y = -.18 + .3 * mek(0, T, u); ti.postavi(zivi(traka([[0, 'stisni'], [.5, 'stisni'], [1.1, 'ponos'], [T - 1.2, 'ponos'], [T - .6, 'stisni'], [T, 'stisni']], u), u)); gledaj('kartica', 1.26 - .12 * mek(0, T, u), .5, .30, .55); return { publika: [0, 0, 0], vidi: [ti], preko: (x) => { if (u > T - .28) naKameru(x, (u - T + .28) / .28, [W * .5, H * .7], 6); } }; },
    forhend(u, T) { // dotrči i prokliza, sa strane, usporeno: pogodak u 2.0
      const q = vreme(u, [[0, .12], [.8, .72], [1.4, .90], [2.0, 1.0], [2.55, 1.09], [3.1, 1.36], [T, 1.7]]), ig = uTrku(ti, 'forhend', 1.0, 2.6); ig.postavi(ig.kadar(q)); ti.grupa.updateMatrixWorld(true); const v = ti.vrhReketa(); v.applyMatrix4(ti.grupa.matrixWorld); const e = mek(0, T, u); gledaj('bok', 1.02 + .14 * e, .5 + .03 * e, .5, .45);
      return { publika: [0, 0, 0], brzo: u > 1.3 && u < 2.1, udar: 2, vidi: [ti], preko: (x) => { const c = ekran(v); if (u < 2 && u > 1.2) { const w = (u - 1.2) / .8; lopta(x, mix(-80, KONTAKT_C[0], w), mix(H * .30, KONTAKT_C[1], w) - 170 * Math.sin(Math.PI * w), mix(46, 24, w), u * 9); } else if (u >= 2 && u < 2.5) { const w = (u - 2) / .5; lopta(x, mix(KONTAKT_C[0], W + 200, w), mix(KONTAKT_C[1], H * .22, w), mix(24, 120, w * w), u * 9); } if (u < 2) KONTAKT_C = u > 1.93 ? c : KONTAKT_C; if (u > T - .28) naKameru(x, (u - T + .28) / .28, [W + 60, H * .3], 30); } };
    },
    rekordi(u, T) { ti.grupa.rotation.y = .1; ti.postavi(traka([[0, 'stoji'], [.2, 'stisni'], [.5, 'slavi'], [.9, 'stisni'], [1.25, 'slavi'], [T + .5, 'slavi']], u)); gledaj('odozdo', 1.18 - .10 * mek(0, T, u), .5, .44, .5); return { publika: [2, 0, .8], brzo: u > .2 && u < 1.25, vidi: [ti] }; },
    navike(u, T) { ti.grupa.rotation.y = -.2; ti.grupa.position.x = .05; odbija(ti, .85 + u * .9); gledaj('kartica', 1.12 + .06 * mek(0, T, u), .5, .30, .5); return { publika: [0, 0, 0], vidi: [ti] }; },
    lice(u, T) { // san: oči se otvore
      ti.grupa.rotation.y = .16; const p = zivi(poza('stoji'), u), z = 1 - mek(.22, .5, u); p.iz[0] = Math.max(z, u > 1.0 && u < 1.16 ? Math.sin((u - 1.0) / .16 * Math.PI) : 0); p.gl[0] += 7 * z; ti.postavi(p); gledaj('kartica', mix(3.3, 3.65, u / T), LICE[0], LICE[1] + .035); return { publika: null, mutno: 1, vidi: [ti] };
    },
    saka(u, T) { // skrol: u ruci je loptica, a ne telefon
      ti.grupa.rotation.y = .1; const p = spremnost(poza('ceka'), u); p.dL[1] += .05 * Math.abs(Math.sin(u * 6.28)); ti.lopta.userData.slobodna = false; ti.lopta.visible = true; ti.postavi(p); gledaj('kartica', mix(3.3, 2.9, u / T), SAKA[0] - .02, SAKA[1]); return { publika: null, mutno: 1, vidi: [ti] };
    },
    okret(u, T) { ti.grupa.rotation.y = .3 + Math.PI * 2 * (1 - (1 - Math.min(1, u / T * 1.05)) ** 3); ti.postavi(poza('ponos')); gledaj('kartica', 1.26, .5, .56); return { publika: [0, 0, 0], brzo: u < T * .5, vidi: [ti] }; },
    rival(u, T, { gubi }) { // teleobjektiv preko mreže: Stari ja kasni ili slavi
      on.grupa.position.set(0, 0, -23.9); const bezi = gubi && u < 1.75 ? trci(on, 'gubi', (q) => { q.lice = .05; q.postavi0(1.25, -23.9); q.idi(.05, { od: .1, dok: .98, z: -23.9, nacin: 'trk' }); q.udari('promasaj', .95, { klizi: .7 }); }) : null; if (bezi) bezi.postavi(bezi.kadar(u)); else { if (gubi) zam(on, 'razocaran', u - 1.6); else if (u < 1.3) zam(on, 'forhend', u - .7); else on.postavi(traka([[1.3, 'spreman'], [1.7, 'stisni'], [2.2, 'sirom'], [T + .2, 'sirom']], u)); }
      gledaj('preko', 1.30 + .12 * mek(0, T, u), .5, .60); return { publika: gubi ? [2, .7, .9] : [0, 0, 0], brzo: u > .3 && u < .85, vidi: [on], preko: (x) => { if (gubi && u > .2 && u < .85) { const w = (u - .2) / .65; lopta(x, mix(W * .72, W * -.1, w), mix(H * .72, H * .47, w) - 220 * Math.sin(Math.PI * Math.min(1, w * 1.1)), mix(30, 13, w), u * 12); } if (u > T - .26) naKameru(x, (u - T + .26) / .26, [W * .5, H * .4], 8); } };
    },
    kup(u, T, { slavi }) { // licem ka kameri, tribine iza njega prave talas
      const l = sa || ti; l.grupa.rotation.y = .06; l.postavi(sa ? traka([[0, 'peharDole'], [.4, 'peharDole'], [1.2, 'pehar'], [T + .3, 'pehar']], u) : slavi ? traka([[0, 'stoji'], [.3, 'stoji'], [.95, 'sirom'], [T + .3, 'sirom']], u) : zivi(traka([[0, 'stoji'], [.4, 'stoji'], [1.2, 'ponos'], [T + .3, 'ponos']], u), u)); gledaj('kartica', 1 + .09 * mek(0, T, u), .5, .5, .4);
      return { publika: slavi ? [3, -1.2, 1] : [1, 0, .5], vidi: [l], preko: (x) => { if (u > T - .26) naKameru(x, (u - T + .26) / .26, [W * .5, H * .75], 6); } };
    },
    servis(u, T) { // vrhunac: odozdo, sve sporije do pogotka
      ti.grupa.rotation.y = -.10; const q = vreme(u, VELIKI), vrh = servira(ti, q), trese = Math.exp(-Math.max(0, u - POGODAK) * 6) * (u >= POGODAK ? .008 : 0), g = u - POGODAK - .7; gledaj('odozdo', 1 + .07 * mek(0, POGODAK, u) + .06 * mek(POGODAK, POGODAK + .12, u), .5 + trese * Math.sin(u * 95), .46 + trese * Math.cos(u * 83), .4);
      return { publika: [2, POGODAK, 1], brzo: q > .60 && u < POGODAK + .4, udar: POGODAK, vidi: [ti], preko: (x) => { const c = ekran(vrh.clone().applyMatrix4(ti.grupa.matrixWorld)); if (u >= POGODAK && g < 0) lopta(x, c[0] + (u - POGODAK) * 60, c[1] + (u - POGODAK) * 90, 19 + (u - POGODAK) * 34, u); if (g >= 0) naKameru(x, Math.min(1, g / (T - POGODAK - .7)), [c[0] + 42, c[1] + 63], 42); } };
    },
    spisak(u, T) { // noć, ceo teren, tribine slave; natpisi idu kao odjavna špica
      ti.grupa.rotation.y = 0; ti.grupa.position.set(0, 0, .55); kadar(.95, 3.4); ti.postavi(traka([[0, 'sirom'], [1.6, 'sirom'], [2.4, 'stisni'], [2.8, 'slavi'], [T + .5, 'slavi']], u)); gledaj('uvod', 1.0 + .20 * mek(0, T, u), .5, .5 + .05 * mek(0, T, u)); return { publika: [3, -1, 1], vidi: [ti], tamno: .42 * mek(0, .5, u) };
    },
    kraj(u, T) { // skok sa pesnicom, pa loptica zatvara krug: kraj se lepi na početak
      ti.grupa.rotation.y = -.05; ti.postavi(traka(POKRETI.skok, vreme(u, [[0, .05], [.55, .60], [1.0, .74], [1.45, 1.14], [2.1, 1.62], [T, 1.62]]))); gledaj('odozdo', 1.0 + .06 * mek(0, T, u), .5, .5, .4); return { publika: [2, 0, .95], brzo: u > .15 && u < 1.2, vidi: [ti], preko: (x) => { if (u > T - .34) naKameru(x, (u - T + .34) / .34, [W * .5, H * .2], 12); } };
    },
  };
  function namesti(kd, u) { ti = moji[0]; for (const l of svi) { l.grupa.position.set(0, 0, 0); l.grupa.scale.setScalar(1); l.lopta.visible = false; l.lopta.userData.slobodna = false; } krd.visible = kd.id === 'zora' && Boolean(krd.material.map); krd.material.opacity = kd.id === 'zora' ? mek(kd.traje - 2.0, kd.traje - 1.3, u) : 0; kadar(.95, 1.35); const o = KADAR[kd.id](u, kd.traje, kd); for (const l of svi) l.grupa.visible = o.vidi.includes(l); return o; }

  /** Nacrtaj trenutak t (sekunde) na 2D platno 1080×1920. */
  function crtaj(x, t) {
    const i = Math.max(0, kadrovi.findIndex((q) => t < q.od + q.traje)), kd = kadrovi[i], u = t - kd.od, T = kd.traje; osvetljenje(dobaZa(KAMERA(kd), kd.doba || DOBA[kd.id] || 'zalazak')); const o = namesti(kd, u), f = `${dobaZa(pr.id, sad)}-${KAM[pr.id].slika}`, im = slike[f] || Object.entries(slike).find(([k]) => k.endsWith(KAM[pr.id].slika))?.[1] || Object.values(slike)[0]; // pregled ne čeka sliku koja se još skida; snimanje čeka (spremno)
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; x.drawImage(im, pr.x * im.width, pr.y * im.height, pr.w * im.width, pr.h * im.height, 0, 0, W, H);
    if (o.mutno) { const m = mutna(f); x.drawImage(m, pr.x * m.width, pr.y * m.height, pr.w * m.width, pr.h * m.height, 0, 0, W, H); }
    if (o.publika) { uP.uT.value = 60 + t; uP.uSta.value = o.publika[0]; uP.uOd.value = 60 + kd.od + o.publika[1]; uP.uJako.value = o.publika[2]; uP.uMutno.value = kd.id === 'rival' ? 1.2 : pr.id === 'uvod' ? .2 : 1.6; k.layers.set(1); r.render(s, k); x.drawImage(platno, 0, 0); } else if (krd.visible) { pub.o.visible = false; k.layers.set(1); r.render(s, k); pub.o.visible = true; x.drawImage(platno, 0, 0); }
    if (o.tamno) { x.fillStyle = `rgba(5,8,18,${o.tamno})`; x.fillRect(0, 0, W, H); }
    natpis('iza', x, kd, u);
    k.layers.set(0);
    if (o.brzo) { const n = o.brzo === true ? 5 : o.brzo; xz.globalCompositeOperation = 'source-over'; xz.clearRect(0, 0, W, H); xz.globalCompositeOperation = 'lighter'; xz.globalAlpha = 1 / n; for (let j = 0; j < n; j++) { namesti(kd, Math.max(0, u - (j / n) * .022)); r.render(s, k); xz.drawImage(platno, 0, 0); } x.drawImage(zbir, 0, 0); namesti(kd, u); } else { r.render(s, k); x.drawImage(platno, 0, 0); } // zamućenje brzih pokreta
    if (o.tamno) { x.fillStyle = `rgba(5,8,18,${o.tamno * .5})`; x.fillRect(0, 0, W, H); }
    if (o.tamnije) { x.fillStyle = `rgba(6,8,14,${o.tamnije})`; x.fillRect(0, 0, W, H); } // u tunelu je mrak, na izlazu svetlo
    x.drawImage(vinjeta, 0, 0);
    if (o.udar && u >= o.udar && u < o.udar + .22) { x.fillStyle = `rgba(255,252,236,${.34 * (1 - (u - o.udar) / .22) ** 2})`; x.fillRect(0, 0, W, H); } // blic u trenutku pogotka
    natpis('ispred', x, kd, u);
    o.preko?.(x); if (kd.ulaz === 'lopta' && u < .22) saKamere(x, u / .22, [W * .5, H * .42]); // loptica leti u kameru, pa prekrije i tekst
    // zamah kamere u stranu između dana: slika izleti ulevo, sledeća uleti zdesna, razvučena u pravcu kretanja
    const van = kd.izlaz === 'zamah' && u > T - .14 ? ((u - T + .14) / .14) ** 2 : 0, un = kd.ulaz === 'zamah' && u < .20 ? (1 - u / .20) ** 2.4 : 0;
    if (van || un) { xk.globalCompositeOperation = 'copy'; xk.drawImage(x.canvas, 0, 0); const dx = van ? -W * .62 * van : W * .62 * un, br = (van ? 190 : 230) * (van || un); for (let j = 0; j < 5; j++) { const p = dx + (j - 2) / 2 * br; x.globalAlpha = 1 / (j + 1); x.drawImage(kopija, p, 0); x.save(); x.translate(p + (p < 0 ? 2 * W : 0), 0); x.scale(-1, 1); x.drawImage(kopija, 0, 0); x.restore(); } x.globalAlpha = 1; }
  }
  await r.compileAsync(s, k);
  let spremno = Promise.resolve();
  return { crtaj, get spremno() { return spremno; }, postavi(kd, t) { kadrovi = kd; postaviTeren(t); spremno = spremiSlike(kd); spremno.catch(() => {}); }, otpusti() { krd.material.map?.dispose(); neba.forEach((n) => n.dispose()); svi.forEach((l) => l.otpusti()); pub.otpusti(); r.dispose(); r.forceContextLoss(); } };
}
