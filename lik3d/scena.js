// Živ 3D teniser: na početnoj strani, u ormaru i u prozoru novog nivoa. Okreće se prstom, na dodir servira, udari forhend ili slavi.
// Jedno platno i jedan lik za celu aplikaciju; platno se seli tamo gde ga kartica traži. Dok se model ne učita (ili ako ne može), vidi se mirna slika.
import * as THREE from './three/three.module.js';
import { POKRETI, UGAO, kamera as postaviKameru, izmedju, napravi, osvetli, poza, studio, traka, ucitaj, ucitajPehar, ucitajUdarce } from './lik3d.js';
import { napraviPadavine, napraviPubliku, svetloZa } from './tribina.js';

const mirno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DELOVI = { majica: ['majica', 'rukavi', 'kragna', 'paspul'], sorc: ['sorc'], patike: ['patike', 'pertle'], carape: ['carape'], reket: ['reket_ram'], torba: ['torba', 'torba_traka'] }; // šta zasija kad je komad nov
let S = null, radi = null, skrol = 0;
addEventListener('scroll', () => { skrol = performance.now(); }, { passive: true, capture: true });
const prekriven = () => { const p = document.querySelector('dialog[open]'); return p && !p.contains(S.platno); };

function scena(svetlo) {
  const platno = document.createElement('canvas'); platno.className = 'lik3d';
  const st = studio(platno, { senke: 1024, svetlo }), { r, s, kadar } = st; kadar(.95, 1.35);
  const kamera = new THREE.PerspectiveCamera(), sto = new THREE.Group(); s.add(sto);
  // svetlo pod nogama u boji aure
  const krug = new THREE.Mesh(new THREE.RingGeometry(.36, .62, 72, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uB: { value: new THREE.Color('#d9f04a') }, uJ: { value: 0 } }, vertexShader: 'varying float vR; void main(){ vR = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uB; uniform float uJ; varying float vR; void main(){ float d = abs(vR - .49) / .13; gl_FragColor = vec4(uB, uJ * pow(max(0., 1. - d), 1.8)); }' }));
  krug.rotation.x = -Math.PI / 2; krug.position.y = .004; s.add(krug);
  return { platno, st, r, s, sto, krug, kamera, lik: null, kljuc: '', ugao: UGAO, brzina: 0, pokret: null, od: 0, vidi: false, kad: 0, trep: 2, posmatrac: null, domacin: null, stav: 'stoji' };
}
const zatvori = () => { S?.posmatrac?.disconnect(); S?.publika?.otpusti(); S?.platno.remove(); S?.domacin?.classList.remove('zivo'); S = null; };

function mera() {
  const w = S.domacin.clientWidth, h = S.domacin.clientHeight; if (!w || !h) return false; if (S.w === w && S.h === h) return true;
  S.w = w; S.h = h; S.r.setSize(w, h, false); postaviKameru(S.kamera, w, h); return true;
}
function kadarLika(t, dah = 0) {
  const { lik } = S; let p;
  if (S.pokret) { const u = t - S.od, kraj = S.pokret.at(-1)[0]; p = traka(S.pokret, u); if (S.lopta) letLopte(u); if (u >= kraj) { S.pokret = null; S.krug.material.uniforms.uJ.value = S.sija ? .5 : 0; if (S.lopta) { lik.lopta.visible = false; lik.lopta.userData.slobodna = false; S.lopta = false; } } }
  else { p = poza(S.stav); const d = Math.sin(dah * 1.75), n = Math.sin(dah * .42); p.gr[0] += d * .7; p.l2[0] += d * .35; p.rR[2] += d * .5; p.rL[2] -= d * .5; p.k[0] += n * .006; p.gl[1] += n * 4; p.vr[1] += n * 2; p.dL[1] += d * .003; p.dR[1] += d * .003; }
  if (t > S.trep) { const u = (t - S.trep) / .17; if (u >= 1) S.trep = t + 2.2 + Math.random() * 3; else p.iz[0] = Math.max(p.iz[0], Math.sin(u * Math.PI)); }
  lik.postavi(p);
}
// loptica pri servisu: iz ruke uvis, pa pravo u reket
function letLopte(u) {
  const { lik } = S, l = lik.lopta; l.visible = true; l.userData.slobodna = u > .36;
  if (u <= .36) { S.iz = null; return; }
  if (!S.iz) { S.iz = l.position.clone(); const q = poza('udar'); lik.postavi(q); S.cilj = lik.vrhReketa(); lik.postavi(traka(S.pokret, u)); }
  const T = .36, k = Math.min(1, (u - .36) / T), g = 9.81; l.position.lerpVectors(S.iz, S.cilj, k); l.position.y = S.iz.y + ((S.cilj.y - S.iz.y) / T + g * T / 2) * k * T - g / 2 * (k * T) ** 2;
  if (u > .72) { const v = u - .72; l.position.set(S.cilj.x, S.cilj.y - v * 3.5, S.cilj.z + v * 26); l.visible = v < .5; }
}
function petlja(ms) {
  radi = null; if (!S || !S.vidi || document.hidden || !S.platno.isConnected) return;
  const t = ms / 1000, dt = Math.min(.05, t - (S.kad || t)); if (!S.pokret && !S.vuce && !S.sjaj && Math.abs(S.brzina) < .02 && (ms - (S.ms || 0) < 30 || (S.crtan && (performance.now() - skrol < 160 || prekriven())))) return pokreni(); // u miru 30 slika u sekundi, a dok se skroluje ili ga prozor pokriva nijedna
  S.kad = t; S.ms = ms; S.dah = (S.dah || 0) + dt; if (!mera()) return pokreni();
  if (!S.vuce) { S.ugao += S.brzina * dt; S.brzina *= Math.exp(-dt * 3.2); if (!S.slobodno && !S.sjaj && Math.abs(S.brzina) < .3) S.ugao += (S.polazni + 2 * Math.PI * Math.round((S.ugao - S.polazni) / (2 * Math.PI)) - S.ugao) * Math.min(1, dt * 1.6); } // sam se vrati licem ka tebi
  if (S.lik.pehar && !S.pokret && !mirno && t - S.od > 7.5) dodir(); // na dodeli ga podiže iznova
  if (S.sjaj) { const u = (t - S.sjaj) / 2.2; if (u >= 1) S.sjaj = 0; for (const m of S.novo) { m.emissive.set(S.boja); m.emissiveIntensity = u >= 1 ? 0 : .55 * Math.sin(Math.min(1, u * 1.02) * Math.PI) ** 2; } if (S.ulaz !== null) S.ugao = S.ulaz + (1 - (1 - Math.min(1, u * 1.5)) ** 3) * Math.PI * 2; }
  if (S.krug.material.uniforms.uJ.value > 0) S.krug.material.uniforms.uJ.value = .42 + .10 * Math.sin(t * 2.1);
  if (!mirno) { S.publika?.korak(dt); S.padavine?.korak(dt); } S.sto.rotation.y = S.ugao; if (!mirno || !S.crtan) kadarLika(t, S.dah); S.r.render(S.s, S.kamera); S.domacin.classList.add('zivo');
  if (!S.crtan) { S.crtan = true; S.naPrvi?.(); }
  if (!mirno || S.vuce || Math.abs(S.brzina) > .02) pokreni();
}
const pokreni = () => { radi ??= requestAnimationFrame(petlja); };
document.addEventListener('visibilitychange', () => { if (S) S.kad = 0; pokreni(); });

function prsti(el) {
  // put meri i pomeraj naniže, da skrol koji krene sa kartice ne pokrene servis
  let x0 = 0, y0 = 0, x = 0, t = 0, put = 0; const kraj = (e) => { if (!S?.vuce) return; S.vuce = false; if (e.type === 'pointerup' && put < 8) dodir(); pokreni(); };
  el.addEventListener('pointerdown', (e) => { if (!S || S.domacin !== el || e.button || e.target.closest('button, input, a')) return; S.vuce = true; x0 = x = e.clientX; y0 = e.clientY; put = 0; t = e.timeStamp; S.brzina = 0; S.ulaz = null; el.setPointerCapture(e.pointerId); pokreni(); });
  el.addEventListener('pointermove', (e) => { if (!S?.vuce || S.domacin !== el) return; const dx = e.clientX - x, dt = Math.max(8, e.timeStamp - t) / 1000; put = Math.max(put, Math.abs(e.clientX - x0), Math.abs(e.clientY - y0)); S.ugao += dx * .0105; S.brzina = Math.max(-9, Math.min(9, .6 * S.brzina + .4 * (dx * .0105) / dt)); x = e.clientX; t = e.timeStamp; pokreni(); });
  el.addEventListener('pointerup', kraj); el.addEventListener('pointercancel', kraj);
  el.addEventListener('keydown', (e) => { if (!S || S.domacin !== el || e.target !== el) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { S.ugao += e.key === 'ArrowLeft' ? -.35 : .35; S.ulaz = null; } else if (e.key === 'Enter' || e.key === ' ') dodir(); else return; e.preventDefault(); pokreni(); });
}
let red = 0;
/** Pokret: 'servis', 'forhend', 'slavlje', 'sirom', 'skok', 'ponos'; bez imena se smenjuju servis, forhend i izabrana proslava. */
export async function dodir(sta) {
  if (!S?.lik || mirno || S.pokret) return;
  if (S.lik.pehar) sta = 'pehar'; sta ??= ['servis', S.potez, 'forhend'][red++ % 3];
  if (sta === 'forhend') { try { await ucitajUdarce(); } catch { sta = 'servis'; } if (!S?.lik || S.pokret) return; }
  const s = sta === 'servis'; S.pokret = s ? POKRETI.servis.concat([[1.95, S.stav]]) : (POKRETI[sta] || POKRETI.slavlje).map((k) => (k[1] === 'stoji' ? [k[0], S.stav, ...k.slice(2)] : k)); S.od = performance.now() / 1000; S.lopta = s; if (s) { S.od += .35; S.pokret = [[-.35, S.stav], ...S.pokret]; } else if (sta !== 'forhend') S.krug.material.uniforms.uJ.value = .5; pokreni();
}

/** Mirne slike za sledeće otvaranje (providna pozadina): posebno lik, posebno publika, jer se menjaju u različito vreme. */
export const snimci = async () => {
  if (!S?.lik || !S.crtan) return null; const slikaj = () => { S.r.render(S.s, S.kamera); return new Promise((r) => { S.platno.toBlob(r, 'image/webp', .86); }); }, P = S.publika?.o, D = S.padavine?.o, telo = [S.sto, S.krug, S.st.pod];
  if (D) D.visible = false; if (P) P.visible = false; const lik = slikaj(); let publika = null; if (P) { P.visible = true; telo.forEach((o) => { o.visible = false; }); publika = slikaj(); telo.forEach((o) => { o.visible = true; }); } if (D) D.visible = true; S.r.render(S.s, S.kamera);
  return { lik: await lik, publika: await publika };
};
/** Publika na početnoj: 'aplauz', 'slavlje' ili 'talas'. */
export const publikaRadi = (sta, sek, jako) => { S?.publika?.reaguj(sta, sek, jako); pokreni(); };

// Publika i padavine stižu posle lika, da prvi prikaz ne čeka; ista tribina samo menja koliko je puna.
async function ozivljenStadion(st) {
  const k = `${st.koji}-${st.doba}-${st.zima}`; if (S.pubKljuc === k) S.publika?.postavi(st.puno); else { S.pubKljuc = k; const p = await napraviPubliku(st); if (!S || S.pubKljuc !== k) return p.otpusti(); S.publika?.o.removeFromParent(); S.publika?.otpusti(); S.publika = p; S.s.add(p.o); if (mirno || st.odmah) p.odmah(); }
  if (S.pada !== st.pada) { S.pada = st.pada; S.padavine?.o.removeFromParent(); S.padavine?.otpusti(); S.padavine = null; if (st.pada) { S.padavine = napraviPadavine(st.pada, { mrak: /noc$/.test(st.doba) }); S.s.add(S.padavine.o); } }
  pokreni();
}

/** Oživi karticu. `st`: { odelo, misici, umor, kosa, stav, potez, aura, sija, x, ugao, slobodno, stadion: { koji, doba, puno, zima, pada } }; `novo`: vrsta komada koji treba da zasija, ili true za slavlje. */
let poziv = 0;
export async function ozivi(el, st, novo = null, naPrvi = null) {
  const moj = ++poziv, d = await ucitaj(); if (st.odelo?.pehar) await ucitajPehar().catch(() => {}); if (moj !== poziv || !el.isConnected) return; // bez tkanine za pehar majica je samo manje lepa
  const jos = async () => { do await new Promise((r) => { setTimeout(r, 8); }); while (performance.now() - skrol < 200); return moj === poziv && S && el.isConnected; }; // predah između delova posla; dok prst skroluje, posao čeka
  const svetlo = st.stadion && svetloZa(st.stadion.koji, st.stadion.doba), kSvetla = st.stadion && `${st.stadion.koji}-${st.stadion.doba}`;
  if (!S) { S = scena(svetlo); S.kSvetla = kSvetla; S.platno.addEventListener('webglcontextlost', (e) => { e.preventDefault(); zatvori(); }); }
  if (!await jos()) return;
  const { stav = 'stoji', potez = 'slavlje', aura = '#d9f04a', sija = false, x = 0, ugao = UGAO, slobodno = false, stadion = null, ...izgled } = st, kljuc = JSON.stringify(izgled), presvucen = S.kljuc !== kljuc, prvi = !S.lik;
  Object.assign(S, { stav, potez, boja: aura, sija, polazni: ugao, slobodno, naPrvi }); S.krug.material.uniforms.uB.value.set(aura); S.krug.material.uniforms.uJ.value = sija ? .5 : 0; S.sto.position.x = S.krug.position.x = x;
  if (presvucen && S.prevod) { await S.prevod; if (!await jos()) return; } // dok se šejderi prevode, stari lik mora da ostane: čekanje bi inače visilo zauvek
  if (presvucen) { const l = napravi(d, izgled); if (S.lik) { S.sto.remove(S.lik.grupa); S.lik.otpusti(); } S.lik = l; S.sto.add(l.grupa); S.kljuc = kljuc; S.pokret = null; S.lopta = false; } // isti materijali imaju isti program, pa presvlačenje ne prevodi šejdere
  if (svetlo && S.kSvetla !== kSvetla) { S.kSvetla = kSvetla; osvetli(S.st, svetlo, [S.lik]); }
  if (prvi || S.domacin !== el) S.crtan = false;
  if (!await jos()) return;
  await (S.prevod = S.r.compileAsync(S.s, S.kamera)); if (moj !== poziv || !S || !el.isConnected) return; // šejderi se prave u pozadini, skrol ne staje
  S.posmatrac?.disconnect(); if (S.domacin !== el) { S.domacin?.classList.remove('zivo'); S.ugao = ugao; } S.domacin = el; if (S.platno.parentNode !== el) el.append(S.platno); S.w = 0; S.vuce = false; S.brzina = 0; if (!el.dataset.prsti) { el.dataset.prsti = '1'; prsti(el); }
  if (prvi && mera()) { // prvo crtanje deo po deo, dok se vidi mirna slika: svaki deo u svom kadru napravi šejdere i pošalje teksturu
    S.vidi = false; kadarLika(performance.now() / 1000);
    const delovi = []; S.s.traverse((o) => { if (o.material) { delovi.push(o); o.layers.disableAll(); } });
    const sve = () => delovi.forEach((o) => o.layers.enable(0)); // i kad se prekine na pola, svaki deo mora da ostane vidljiv
    for (const o of delovi) { o.layers.enable(0); S?.r.render(S.s, S.kamera); if (!await jos()) return sve(); }
  }
  S.posmatrac = new IntersectionObserver((z) => { if (!S) return; S.vidi = z.at(-1).isIntersecting; S.kad = 0; pokreni(); }); S.posmatrac.observe(el);
  S.sjaj = 0; S.ulaz = null; S.novo?.forEach((m) => { m.emissiveIntensity = 0; });
  if (novo && !mirno) { S.novo = (DELOVI[novo] || (novo === true ? [] : [novo])).map((k) => S.lik.del[k]?.material).filter((m) => m?.emissive); S.sjaj = performance.now() / 1000; if (['majica', 'sorc', 'patike', 'torba', true].includes(novo)) S.ulaz = ugao; if (novo === true) dodir(potez); }
  if (stadion) ozivljenStadion(stadion).catch(() => { if (S) S.pubKljuc = ''; }); // bez publike (nema interneta prvi put) ostaju prazne tribine
  if (!mirno) for (const k of S.lik.pozeTkanine) { if (!await jos()) return; if (!S.pokret) { S.lik.pripremi(k); S.lik.postavi(poza(S.stav)); } } // tkanina za servis spremna unapred, da prvi servis ne zastane
}

// ---------- sličice za teren na Meču: isti lik, u istoj odeći, slikan kadar po kadar ----------
const M = 140, SS = 1.5, W0 = 3.4, H0 = 3.5, X0 = 1.7, Y0 = .25; // px po metru; velika slika oko stopala, pa se iseče na ćeliju
/** `list` je LIST.ti iz lik.js ({ cel, kol, red }). Vraća { slika: Blob, ruka, udar } ili null ako je prekinuto. */
export async function sliciceTerena(st, list, zivo = () => true) {
  const d = await ucitajUdarce(), c = document.createElement('canvas'), { r, s, pod } = studio(c, { dpr: 1, senke: 1024 }); pod.visible = false; const VW = Math.round(W0 * M * SS), VH = Math.round(H0 * M * SS); r.setSize(VW, VH, false);
  const fov = 12, D = H0 / 2 / Math.tan(fov * Math.PI / 360), e = 7 * Math.PI / 180, cy = H0 / 2 - Y0, k = new THREE.PerspectiveCamera(fov, W0 / H0, .1, 80); k.position.set(0, cy + Math.sin(e) * D, Math.cos(e) * D); k.lookAt(0, cy, 0); k.updateMatrixWorld();
  const { odelo, misici, kosa, umor } = st, l = napravi(d, { odelo: { ...odelo, torba: null, lopta: false, pehar: null }, misici, kosa, umor: 0 }), P = poza, mid = izmedju, mir = P('ceka'), sp = P('spreman'), za = P('fpri'), sti = P('stisni'), sl = P('slavi');
  const K = { mir, umor: mir, p1: mid(mir, sp, .5), p2: sp, p3: mid(sp, za, .35), p4: mid(sp, za, .75), p5: za, p6: mid(za, mir, .55), f1: mid(mir, sti, .5), f2: sti, f3: mid(sti, sl, .5), f4: sl, f5: mid(sl, mir, .5) };
  l.grupa.rotation.y = 68 * Math.PI / 180; s.add(l.grupa); const [x0, y0, w, h] = list.cel, cw = Math.round(w * M), ch = Math.round(h * M), at = document.createElement('canvas'); at.width = list.kol * cw; at.height = Math.ceil(list.red.length / list.kol) * ch; const ax = at.getContext('2d'); ax.imageSmoothingQuality = 'high';
  const v = new THREE.Vector3(), ekran = (p) => { v.copy(p); l.grupa.localToWorld(v); v.project(k); return [+((v.x + 1) / 2 * W0 - X0).toFixed(3), +((v.y + 1) / 2 * H0 - Y0).toFixed(3)]; }, ruka = []; let udar = null;
  await r.compileAsync(s, k); let u = null;
  for (const [i, ime] of list.red.entries()) {
    if (!zivo()) break; const p = K[ime] || traka(POKRETI.servis, +ime.slice(1)); if (ime === 'umor') { p.iz = [0, Math.max(.4, umor || 0), 0]; } l.postavi(p); if (ime === 'umor') p.iz = [0, .06, .15]; l.lopta.visible = false; l.grupa.updateMatrixWorld(true); ruka.push(ekran(l.uSaci('l', .034, .048))); if (ime === 's0.72') udar = ekran(l.vrhReketa()); r.render(s, k);
    ax.drawImage(c, (X0 + x0) * M * SS, (H0 - Y0 - y0 - h) * M * SS, w * M * SS, h * M * SS, (i % list.kol) * cw, Math.floor(i / list.kol) * ch, cw, ch); await new Promise((g) => { setTimeout(g, 4); }); if (i === list.red.length - 1) u = await new Promise((g) => { at.toBlob(g, 'image/webp', .82); });
  }
  l.otpusti(); r.dispose(); r.forceContextLoss(); return u && { slika: u, ruka, udar };
}
