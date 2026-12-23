// Snimak nedelje u 3D-u: kadrovi, usporenja i loptica koja preleti preko kamere kao prelaz.
// Sve je funkcija vremena, pa slika za slikom ispada isto na svakom telefonu. Natpise crta snimak.js (iza lika i ispred njega).
import * as THREE from './three/three.module.js';
import { POKRETI, izmedju, napravi, poza, studio, traka, ucitajPehar, ucitajUdarce } from './lik3d.js';
import { napraviPubliku, svetloZa } from './tribina.js';

export const W = 1080, H = 1920;
// Iste kamere kojima su slikani stadioni (alati/stadioni/stadion2.py); a = odnos strana te slike
const KAM = {
  uvod: { slika: 'duel', a: .6, fov: 44, p: [0, 6.4, 12.5], m: [0, .25, -7] },
  kartica: { slika: 'kartica', a: 5 / 6, fov: 30, p: [0, .55, 5.13], m: [0, 1.25, 0] },
  odozdo: { slika: 'odozdo', a: 9 / 16, fov: 47, p: [-1.05, .20, 3.05], m: [.06, 1.42, 0] },
  bok: { slika: 'bok', a: 9 / 16, fov: 32, p: [-1.75, 1.22, 4.3], m: [.16, 1.22, 0] },
  preko: { slika: 'preko', a: 9 / 16, fov: 9.5, p: [1.5, 1.75, 3.4], m: [.12, 1.42, -23.9] },
};
const SIVI = { majica: { kroj: 'rukav', tip: 0, boja: '#7d838d', okov: '#6b717b' }, sorc: { boja: '#2b3142', pruga: '#2b3142' }, patike: { osn: '#c9c6bd', boja: '#8f8d86' }, carape: { boja: '#b9b7b0' }, reket: { ram: '#9aa1ad' }, sat: null };
const izm = (a, b, x) => Math.min(b, Math.max(a, x)), mek = (a, b, x) => { const u = izm(0, 1, (x - a) / (b - a)); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
// Vreme pokreta po delovima: [[vreme kadra, vreme pokreta], …]; tako nastaje usporenje oko pogotka
const vreme = (t, z) => { if (t <= z[0][0]) return z[0][1]; for (let i = 1; i < z.length; i++) if (t < z[i][0]) return mix(z[i - 1][1], z[i][1], (t - z[i - 1][0]) / (z[i][0] - z[i - 1][0])); return z.at(-1)[1]; };
const SERVIS = [[0, .0], [.75, .40], [1.35, .60], [2.0, .72], [2.4, .745], [3.2, 1.12]]; // pogodak je u 2.0
const ucitajSliku = (src) => new Promise((da, ne) => { const i = new Image(); i.onload = () => da(i); i.onerror = () => ne(new Error('nema slike ' + src)); i.src = src; });

/** `kadrovi`: [{ id, od, traje, … }] iz snimak.js; `natpis(sloj, x, kadar, u)` crta tekst ('iza' lika ili 'ispred'). Vraća { crtaj(x, t), otpusti }. */
export async function napraviSnimak({ izgled, stadion, rival = null, pehar = null, kadrovi, natpis, teren = null }) {
  const d = await ucitajUdarce(); if (pehar) await ucitajPehar();
  const osnova = `${new URL('.', import.meta.url).href}stadioni/${stadion.koji}-${stadion.doba}-`, slike = {};
  await Promise.all(Object.values(KAM).map(async ({ slika: f }) => { slike[f] = await ucitajSliku(`${osnova}${f}.webp`); }));
  const platno = document.createElement('canvas'), st = studio(platno, { dpr: 1, senke: 2048, svetlo: svetloZa(stadion.koji, stadion.doba) }), { r, s, pod, kadar } = st, k = new THREE.PerspectiveCamera(30, 1, .05, 120); r.setSize(W, H, false);
  const { odelo, misici, kosa } = izgled, ti = napravi(d, { odelo: { ...odelo, torba: null }, misici, kosa }), nula = { grudi: 0, ledja: 0, ramena: 0, ruke: 0, noge: 0 };
  const on = napravi(d, { odelo: rival === 'isto' ? { ...odelo, torba: null } : { ...SIVI, majica: { ...SIVI.majica, ...rival } }, misici: nula, kosa: .85, nered: 1 }), sa = pehar ? napravi(d, { odelo: { ...odelo, torba: null, pehar }, misici, kosa }) : null;
  s.add(ti.grupa, on.grupa); if (sa) s.add(sa.grupa); pod.scale.setScalar(4);
  const pub = await napraviPubliku({ ...stadion, mutno: .4, sirina: 14 }); pub.odmah(); pub.o.layers.set(1); s.add(pub.o); const uP = pub.o.material.uniforms;
  // imena iscrtana na terenu između servis linije i mreže; providno platno crta snimak.js
  const krd = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 5.3), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, color: '#fffaf2' })); krd.rotation.x = -Math.PI / 2; krd.position.set(0, .01, -8.35); krd.layers.set(1); krd.visible = false; s.add(krd);
  const postaviTeren = (c) => { krd.material.map?.dispose(); krd.material.map = c && Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }); krd.material.needsUpdate = true; }; postaviTeren(teren);
  // loptica izbliza: isti filc i šav kao na modelu, slikana jednom pa se samo uvećava
  const lop = document.createElement('canvas'); lop.width = lop.height = 1000; { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), ti.lopta.material); m.layers.set(2); m.rotation.set(.5, .4, .3); s.add(m); st.sv.forEach((l) => l.layers.enable(2)); const c = new THREE.PerspectiveCamera(20, W / H, .1, 20); c.position.set(0, 0, 11); c.layers.set(2); r.render(s, c); const v = 2 * 11 * Math.tan(10 * Math.PI / 180), px = H / v * 2.004; lop.getContext('2d').drawImage(platno, (W - px) / 2, (H - px) / 2, px, px, 0, 0, 1000, 1000); s.remove(m); m.geometry.dispose(); }
  const mutne = {}, mutna = (f) => (mutne[f] ??= (() => { let c = slike[f]; for (const n of [90, 34]) { const q = document.createElement('canvas'); q.width = n; q.height = Math.round(n * slike[f].height / slike[f].width); const x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, q.width, q.height); c = q; } return c; })());
  const zbir = document.createElement('canvas'); zbir.width = W; zbir.height = H; const xz = zbir.getContext('2d'), v3 = new THREE.Vector3(); let pr = {}; // pr = deo slike stadiona koji se vidi

  /** Kamera `id` sa uvećanjem z oko tačke (cx, cy) slike, u udelima. Isti isečak važi i za 3D i za sliku stadiona. */
  function gledaj(id, z = 1, cx = .5, cy = .5) {
    const c = KAM[id], fw = c.a * H, w = W / z, h = H / z, x = izm(0, fw - w, cx * fw - w / 2), y = izm(0, H - h, cy * H - h / 2);
    k.fov = c.fov; k.aspect = c.a; k.position.set(...c.p); k.lookAt(...c.m); k.setViewOffset(fw, H, x, y, w, h); k.updateMatrixWorld(); pr = { f: c.slika, x: x / fw, y: y / H, w: w / fw, h: h / H };
  }
  const tacka = (id, p) => { const c = KAM[id], q = new THREE.PerspectiveCamera(c.fov, c.a, .05, 120); q.position.set(...c.p); q.lookAt(...c.m); q.updateMatrixWorld(); v3.set(...p).project(q); return [(v3.x + 1) / 2, (1 - v3.y) / 2]; }; // gde je tačka na slici, u udelima
  const ekran = (p) => { v3.copy(p).project(k); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
  const LICE = tacka('kartica', [.0, 1.70, 0]), SAKA = tacka('kartica', [.13, 1.16, .4]);
  const lopta = (x, px, py, rr, ug = 0) => { if (rr < .6) return; x.save(); x.translate(px, py); x.rotate(ug); x.drawImage(lop, -rr, -rr, 2 * rr, 2 * rr); x.restore(); };
  // prelaz: loptica poleti u kameru i prekrije sliku; sledeći kadar počinje tako što se od nje udaljava
  const naKameru = (x, u, [x0, y0], r0) => { const e = u ** 2.6; lopta(x, mix(x0, W * .5, Math.min(1, u * 1.15)), mix(y0, H * .5, Math.min(1, u * 1.15)), mix(r0, 1450, e), u * 5); };
  const saKamere = (x, u, [x1, y1]) => { if (u < 1) lopta(x, mix(W * .5, x1, u), mix(H * .5, y1, u), 1450 * (1 - u) ** 2.4, -u * 4); };

  // ---------- kadrovi: namesti likove i kameru za vreme u; vraća šta se crta preko (loptica) ----------
  const spremnost = (p, t, faza = 0) => { p.k[1] += .012 * Math.sin(t * 5.2 + faza); return p; };
  const KADAR = {
    uvod(u, T) { // TV kadar celog terena, polako ka mreži
      ti.grupa.rotation.y = Math.PI; ti.grupa.position.set(0, 0, .55); on.grupa.scale.setScalar(1.35); on.grupa.position.set(0, 0, -24.2); kadar(.95, 3.4); ti.postavi(spremnost(poza('spreman'), u)); on.postavi(u < T - .75 ? spremnost(poza('spreman'), u, 1) : traka([[0, 'spreman'], [.32, 'fpri'], [.46, 'fudar'], [.70, 'fkraj']], u - T + .75));
      const e = mek(0, T, u); krd.material.opacity = mek(.55, 1.15, u); gledaj('uvod', 1 + .13 * e, .5, .47 - .02 * e); return { publika: [1, 0, .7], vidi: [ti, on], preko: (x) => { if (u > T - .32) naKameru(x, (u - T + .32) / .32, ekran(on.vrhReketa().applyMatrix4(on.grupa.matrixWorld)), 5); } };
    },
    servis(u, T) { // odozdo, usporeno do pogotka
      const q = vreme(u, SERVIS), l = ti.lopta; ti.grupa.rotation.y = -.10; ti.postavi(traka(POKRETI.servis, q)); let ruka = null, vrh = null;
      { l.visible = true; l.userData.slobodna = false; ti.postavi(traka(POKRETI.servis, .36)); ruka = l.position.clone(); ti.postavi(poza('udar')); vrh = ti.vrhReketa(); ti.postavi(traka(POKRETI.servis, q)); }
      l.userData.slobodna = q > .36; if (q > .36) { const kk = Math.min(1, (q - .36) / .36); l.position.lerpVectors(ruka, vrh, kk); l.position.y += 1.15 * 4 * kk * (1 - kk) * .32; } l.visible = q < .722;
      const trese = Math.exp(-Math.max(0, u - 2) * 7) * (u >= 2 ? .006 : 0); gledaj('odozdo', 1 + .05 * mek(0, 2, u) + .05 * mek(2, 2.12, u), .5 + trese * Math.sin(u * 95), .46 + trese * Math.cos(u * 83)); const g = u - 2.4;
      return { publika: [0, 0, 0], brzo: q > .60 && u < 2.4, vidi: [ti], preko: (x) => { const c = ekran(vrh.clone().applyMatrix4(ti.grupa.matrixWorld)); if (u >= 2 && g < 0) lopta(x, c[0] + (u - 2) * 60, c[1] + (u - 2) * 90, 19 + (u - 2) * 34, u); if (g >= 0) naKameru(x, g / (T - 2.4), [c[0] + 24, c[1] + 36], 33); } };
    },
    forhend(u, T) { // sa strane, pogodak u 1.5
      ti.grupa.rotation.y = .32; ti.postavi(traka([[0, 'spreman'], [.5, 'fpri'], [1.16, 'fpri'], [1.5, 'fudar', 'brz'], [1.95, 'fkraj', 'spor'], [T, 'fkraj']], u)); const v = ti.vrhReketa(); v.applyMatrix4(ti.grupa.matrixWorld);
      const e = mek(0, T, u); gledaj('bok', 1.02 + .10 * e, .5 + .03 * e, .5); return { publika: [0, 0, 0], brzo: u > 1.2 && u < 1.75, vidi: [ti], preko: (x) => { const c = ekran(v); if (u < 1.5 && u > .95) { const w = (u - .95) / .55; lopta(x, mix(-80, KONTAKT_C[0], w), mix(H * .30, KONTAKT_C[1], w) - 170 * Math.sin(Math.PI * w), mix(46, 24, w), u * 9); } else if (u >= 1.5 && u < 1.8) { const w = (u - 1.5) / .3; lopta(x, mix(KONTAKT_C[0], W + 200, w), mix(KONTAKT_C[1], H * .22, w), mix(24, 120, w * w), u * 9); } if (u < 1.5) KONTAKT_C = u > 1.44 ? c : KONTAKT_C; if (u > T - .28) naKameru(x, (u - T + .28) / .28, [W + 60, H * .3], 30); } };
    },
    rival(u, T, { gubi }) { // teleobjektiv preko mreže: Stari ja kasni ili slavi
      on.grupa.scale.setScalar(1); on.grupa.position.set(0, 0, -23.9); kadar(.95, 1.35); on.postavi(gubi ? traka([[0, 'spreman'], [.22, 'spreman'], [.55, 'zakasni', 'spor'], [.95, 'zakasni'], [1.45, 'nervozan'], [T, 'nervozan']], u) : traka([[0, 'spreman'], [.3, 'fpri'], [.5, 'fudar', 'brz'], [.75, 'fkraj'], [1.2, 'stisni'], [1.5, 'sirom'], [T, 'sirom']], u));
      gledaj('preko', 1.32 + .08 * mek(0, T, u), .5, .60); return { publika: gubi ? [2, .5, .9] : [0, 0, 0], brzo: u > .2 && u < .6, vidi: [on], preko: (x) => { if (gubi && u > .12 && u < .62) { const w = (u - .12) / .5; lopta(x, mix(W * .72, W * -.1, w), mix(H * .72, H * .47, w) - 220 * Math.sin(Math.PI * Math.min(1, w * 1.1)), mix(30, 13, w), u * 12); } if (u > T - .26) naKameru(x, (u - T + .26) / .26, [W * .5, H * .4], 8); } };
    },
    lice(u, T) { // san: oči se otvore
      ti.grupa.rotation.y = .16; const p = poza('stoji'), z = 1 - mek(.16, .34, u); p.iz[0] = Math.max(z, u > .7 && u < .82 ? Math.sin((u - .7) / .12 * Math.PI) : 0); p.gl[0] += 7 * z; ti.postavi(p); gledaj('kartica', mix(3.5, 3.75, u / T), LICE[0], LICE[1] + .035); return { publika: null, mutno: 1, vidi: [ti] };
    },
    saka(u, T) { // skrol: u ruci je loptica, a ne telefon
      ti.grupa.rotation.y = .1; const p = spremnost(poza('ceka'), u); p.dL[1] += .05 * Math.abs(Math.sin(u * 6.28)); ti.lopta.userData.slobodna = false; ti.lopta.visible = true; ti.postavi(p); gledaj('kartica', mix(3.3, 3.0, u / T), SAKA[0] - .02, SAKA[1]); return { publika: null, mutno: 1, vidi: [ti] };
    },
    okret(u, T) { // težina: jedan krug
      ti.grupa.rotation.y = .3 + Math.PI * 2 * (1 - (1 - Math.min(1, u / T * 1.08)) ** 3); ti.postavi(poza('ponos')); gledaj('kartica', 1.26, .5, .56); return { publika: [0, 0, 0], brzo: u < T * .55, vidi: [ti] };
    },
    kup(u, T, { slavi }) { // licem ka kameri, tribine iza njega prave talas
      const l = sa || ti; l.grupa.rotation.y = .06; l.postavi(sa ? traka([[0, 'peharDole'], [.25, 'peharDole'], [.95, 'pehar', 'spor'], [T, 'pehar']], u) : slavi ? traka([[0, 'stoji'], [.2, 'stoji'], [.75, 'sirom', 'spor'], [T, 'sirom']], u) : traka([[0, 'stoji'], [.3, 'stoji'], [.9, 'ponos'], [T, 'ponos']], u)); gledaj('kartica', 1 + .07 * mek(0, T, u), .5, .5);
      return { publika: slavi ? [3, -1.2, 1] : [1, 0, .5], vidi: [l], preko: (x) => { if (u > T - .26) naKameru(x, (u - T + .26) / .26, [W * .5, H * .75], 6); } };
    },
    kraj(u, T) { // skok sa pesnicom, pa loptica zatvara krug: kraj se lepi na početak
      ti.grupa.rotation.y = -.05; ti.postavi(traka([[0, 'stisni'], [.22, 'stisni'], [.55, 'skok', 'spor'], [.78, 'skok'], [1.05, 'stisni', 'brz'], [1.35, 'slavi', 'spor'], [T, 'slavi']], u)); gledaj('odozdo', 1.0 + .04 * mek(0, T, u), .5, .5); return { publika: [2, 0, .95], brzo: u > .22 && u < 1.05, vidi: [ti], preko: (x) => { if (u > T - .34) naKameru(x, (u - T + .34) / .34, [W * .5, H * .2], 12); } };
    },
  };
  let KONTAKT_C = [W * .3, H * .5];
  const svi = [ti, on, sa].filter(Boolean);
  function namesti(kd, u) { ti.grupa.position.set(0, 0, 0); ti.lopta.visible = false; ti.lopta.userData.slobodna = false; krd.visible = kd.id === 'uvod' && Boolean(krd.material.map); if (kd.id !== 'uvod') kadar(.95, 1.35); const o = KADAR[kd.id](u, kd.traje, kd); for (const l of svi) l.grupa.visible = o.vidi.includes(l); return o; }

  /** Nacrtaj trenutak t (sekunde) na 2D platno 1080×1920. */
  function crtaj(x, t) {
    const i = Math.max(0, kadrovi.findIndex((q) => t < q.od + q.traje)), kd = kadrovi[i], u = t - kd.od, o = namesti(kd, u), im = slike[pr.f];
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; x.drawImage(im, pr.x * im.width, pr.y * im.height, pr.w * im.width, pr.h * im.height, 0, 0, W, H);
    if (o.mutno) { const m = mutna(pr.f); x.drawImage(m, pr.x * m.width, pr.y * m.height, pr.w * m.width, pr.h * m.height, 0, 0, W, H); }
    if (o.publika) { uP.uT.value = 60 + t; uP.uSta.value = o.publika[0]; uP.uOd.value = 60 + kd.od + o.publika[1]; uP.uJako.value = o.publika[2]; uP.uMutno.value = kd.id === 'rival' ? 1.2 : kd.id === 'uvod' ? .2 : 1.6; k.layers.set(1); r.render(s, k); x.drawImage(platno, 0, 0); }
    natpis('iza', x, kd, u);
    k.layers.set(0);
    if (o.brzo) { const n = 7; xz.globalCompositeOperation = 'source-over'; xz.clearRect(0, 0, W, H); xz.globalCompositeOperation = 'lighter'; xz.globalAlpha = 1 / n; for (let j = 0; j < n; j++) { namesti(kd, Math.max(0, u - (j / n) * .024)); r.render(s, k); xz.drawImage(platno, 0, 0); } x.drawImage(zbir, 0, 0); namesti(kd, u); } else { r.render(s, k); x.drawImage(platno, 0, 0); } // zamućenje brzih pokreta
    o.preko?.(x); if (kd.ulaz !== false && u < .22) saKamere(x, u / .22, kd.cilj || [W * .5, H * .42]);
    natpis('ispred', x, kd, u);
  }
  await r.compileAsync(s, k);
  return { crtaj, postavi(kd, t) { kadrovi = kd; postaviTeren(t); }, otpusti() { krd.material.map?.dispose(); svi.forEach((l) => l.otpusti()); pub.otpusti(); r.dispose(); r.forceContextLoss(); } };
}
