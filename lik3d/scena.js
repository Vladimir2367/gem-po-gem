// Živ 3D teniser: na početnoj strani, u ormaru i u prozoru novog nivoa. Okreće se prstom, na dodir servira, udari forhend ili slavi.
// Jedno platno i jedan lik za celu aplikaciju; platno se seli tamo gde ga kartica traži. Dok se model ne učita (ili ako ne može), vidi se mirna slika.
import * as THREE from './three/three.module.js';
import { ZAMASI, ODBIJANJE, POKRETI, UGAO, odbijena, kamera as postaviKameru, izmedju, napravi, osvetli, poza, zamah, studio, traka, ucitajOdelo, ucitajPehar, ucitajUdarce } from './lik3d.js';
import { KAMERE, napraviPadavine, napraviPubliku, slikaPublike, svetloZa } from './tribina.js';

const mirno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DELOVI = { majica: ['majica', 'rukavi', 'kragna', 'paspul'], sorc: ['sorc'], patike: ['patike', 'pertle'], carape: ['carape'], reket: ['reket_ram'], torba: ['torba', 'torba_traka'] }; // šta zasija kad je komad nov
let S = null, radi = null, skrol = 0, ostrina = Math.min(2, globalThis.devicePixelRatio || 1), sporo = false;
addEventListener('scroll', () => { skrol = performance.now(); }, { passive: true, capture: true });
const prekriven = () => { const p = document.querySelector('dialog[open]'); return p && !p.contains(S.platno); };

function scena(svetlo) {
  const platno = document.createElement('canvas'); platno.className = 'lik3d';
  const st = studio(platno, { dpr: ostrina, senke: 1024, svetlo, nebo: false }), { r, s, kadar } = st; kadar(.95, 1.35); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
  const kamera = new THREE.PerspectiveCamera(), sto = new THREE.Group(); s.add(sto);
  // svetlo pod nogama u boji aure
  const krug = new THREE.Mesh(new THREE.RingGeometry(.36, .62, 72, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uB: { value: new THREE.Color('#d9f04a') }, uJ: { value: 0 } }, vertexShader: 'varying float vR; void main(){ vR = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uB; uniform float uJ; varying float vR; void main(){ float d = abs(vR - .49) / .13; gl_FragColor = vec4(uB, uJ * pow(max(0., 1. - d), 1.8)); }' }));
  krug.rotation.x = -Math.PI / 2; krug.position.y = .004; s.add(krug);
  return { platno, st, r, s, sto, krug, kamera, lik: null, kljuc: '', ugao: UGAO, brzina: 0, pokret: null, od: 0, vidi: false, kad: 0, trep: 2, posmatrac: null, domacin: null, stav: 'stoji' };
}
const zatvori = () => { S?.posmatrac?.disconnect(); S?.publika?.otpusti(); S?.platno.remove(); S?.domacin?.classList.remove('zivo'); S = null; };

function mera() {
  const w = S.domacin.clientWidth, h = S.domacin.clientHeight; if (!w || !h) return false; if (S.w === w && S.h === h) return true;
  S.w = w; S.h = h; S.r.setSize(w, h, false); postaviKameru(S.kamera, w, h, S.ulazak?.ig && !S.ulazak.vani ? KAMERE.tunel : undefined); return true;
}
const talas = (t, f, z) => Math.sin(t * f + z) * .62 + Math.sin(t * f * 1.73 + z * 2.1) * .38, meko = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * u * (u * (6 * u - 15) + 10); }; // dva talasa čiji se odnos ne ponavlja, da ljuljanje ne liči na klatno
// Živost dok stoji: diše, prebacuje težinu, ruke kasne za telom, a pogled povremeno ode u stranu (prvo oči, pa glava).
function zivi(p, t) {
  const d = Math.sin(t * 1.5), w = talas(t, .31, .4), k = talas(t - .35, .31, .4), o = talas(t, .19, 2.2);
  p.k[0] += .011 * w; p.k[1] -= .003 * Math.abs(w); p.kR[2] -= 1.1 * w; p.kR[1] += 1.4 * o; p.l1[2] += .7 * w; p.gr[2] += .5 * w; p.l2[0] += .3 * d; p.gr[0] -= .8 * d; p.rR[2] += .7 * d; p.rL[2] -= .7 * d;
  for (const [r, s] of [[p.dR, 1], [p.dL, -1]]) { r[0] += .012 * k; r[1] += .004 * d; r[2] += .007 * talas(t - .5, .37, s); }
  const g = S.pogled ??= { iz: 0, u: 0, od: t, sl: t + 5 }; if (t > g.sl) { g.iz = g.u; g.u = g.u ? 0 : (Math.random() < .5 ? -1 : 1) * (9 + Math.random() * 11); g.od = t; g.sl = t + (g.u ? 1.5 + Math.random() * 1.6 : 5 + Math.random() * 7); }
  const gl = g.iz + (g.u - g.iz) * meko((t - g.od - .09) / .75), oc = g.iz + (g.u - g.iz) * meko((t - g.od) / .22); p.vr[1] += gl * .38 + 1.2 * o; p.gl[1] += gl * .62 + 1.6 * talas(t, .27, 4); p.gl[0] += .8 * talas(t, .23, 1) - .4 * d; p.oc[0] += Math.max(-9, Math.min(9, oc - gl)) - .5 * o; return p;
}
const pretopi = (t, traje = .32) => { if (S.zadnja) S.preliv = { iz: S.zadnja, od: t, traje }; }; // svaka promena držanja kreće iz poze u kojoj se telo stvarno zateklo
function kadarLika(t, dah = 0) {
  const { lik } = S; let p;
  if (S.pokret) { const z = S.pokret.zamah, u = t - S.od + (z ? S.pokret.od : 0), kraj = z ? S.pokret.dok : S.pokret.at(-1)[0]; p = z ? zamah(z, u) : traka(S.pokret, u); if (z) S.zivo = t + 1.1; if (u >= kraj) { S.pokret = null; pretopi(t, .5); S.krug.material.uniforms.uJ.value = S.sija ? .5 : 0; if (S.lopta) { lik.lopta.visible = false; lik.lopta.userData.slobodna = false; S.lopta = false; } } }
  if (!S.pokret) p = zivi(poza(S.stav), dah);
  if (S.preliv) { const u = (t - S.preliv.od) / S.preliv.traje; if (u >= 1) S.preliv = null; else p = izmedju(S.preliv.iz, p, meko(u)); }
  S.zadnja = p; if (t > S.trep) { const u = (t - S.trep) / .21; if (u >= 1) S.trep = t + (Math.random() < .14 ? .12 : 2 + Math.random() * 3.4); else { p = izmedju(p, p, 0); p.iz[0] = Math.max(p.iz[0], u < .36 ? meko(u / .36) : 1 - meko((u - .36) / .64)); } }
  const zivo = S.zivo > t; lik.postavi(p, false, zivo); if (zivo) lik.tkaj(S.tkano && t - S.tkano < .2 ? t - S.tkano : 0); S.tkano = zivo ? t : 0; if (S.pokret && S.lopta) letLopte(t - S.od + (S.pokret.zamah ? S.pokret.od : 0)); // dok zamahuje, i malo posle, odeća je živa
}
// loptica pri servisu: iz ruke uvis, pa pravo u reket
function odbijLoptu(u) {
  const { lik } = S, l = lik.lopta, r = ODBIJANJE.find(([a, b]) => u >= a && u < b); l.visible = u > .42 && u < 3.3; l.userData.slobodna = Boolean(r); if (!r) { S.iz = null; return; }
  S.iz ??= l.position.clone(); odbijena(l, (u - r[0]) / (r[1] - r[0]), S.iz, lik.uSaci('l', .0551, .0550, .0140)); l.rotation.x = u * 9;
}
function letLopte(u) {
  if (S.lopta === 'odbija') return odbijLoptu(u);
  const { lik } = S, l = lik.lopta; l.visible = u > -1.45; l.userData.slobodna = u > BACA; // vreme je od pogotka
  if (u <= BACA) { S.iz = null; return; }
  if (!S.iz) { S.iz = l.position.clone(); lik.postavi(zamah('servis', 0), true); S.cilj = lik.vrhReketa(.44); lik.postavi(S.zadnja, true); }
  const T = -BACA, k = Math.min(1, (u - BACA) / T), g = 9.81; l.position.lerpVectors(S.iz, S.cilj, k); l.position.y = S.iz.y + ((S.cilj.y - S.iz.y) / T + g * T / 2) * k * T - g / 2 * (k * T) ** 2;
  if (u > 0) { const v = u; l.position.set(S.cilj.x, S.cilj.y - v * 3.5, S.cilj.z + v * 26); l.visible = v < .5; }
}
// Telefon sam bira oštrinu: ako slike kasne, platno se malo smanji, a ako ni to ne pomogne, u miru se crta svaka druga slika.
// Tačno 30 slika bez kolebanja je štednja baterije, a ne spor telefon, pa se tada ne dira ništa.
function meri(ms) {
  const d = ms - (S.pr || 0); S.pr = ms; if (d > 120 || performance.now() - skrol < 400) { S.uz = []; return; } (S.uz ??= []).push(d); if (S.uz.length < 48) return;
  const a = S.uz.sort((x, y) => x - y), sr = a[24], sir = a[40] - a[8]; S.uz = []; if (sr < 19.5 || (sr > 30 && sir < 4)) return; if (ostrina > 1.3) S.r.setPixelRatio(ostrina = Math.max(1.3, ostrina * .84)); else sporo = true;
}
// ---------- ulazak: kroz tunel na teren, pa trkom do svog mesta; jednom dnevno, dodir ga preskače ----------
const TUNEL = 2.0, DOTRCI = 1.65; // sekundi u tunelu i do mesta
let KR = null; // kretanje.js: učita se samo kad se izlazi kroz tunel
function zavrsiUlazak(t) { // stao je: dalje živi kao i uvek, a torba koja ga je čekala vraća se uz njega
  const U = S.ulazak, { lik } = S; if (!U.vani) naTeren(U); S.ulazak = null; lik.grupa.position.set(0, 0, 0); lik.grupa.rotation.y = 0; S.sto.position.x = U.x; S.ugao = S.polazni; U.stvari.forEach((o) => lik.grupa.add(o)); U.ostalo.removeFromParent(); S.krug.visible = true; S.st.kadar(.95, 1.35); pretopi(t, .5); S.naPrvi?.();
}
function naTeren(U) { U.vani = true; U.el?.classList.add('vani'); setTimeout(() => U.el?.remove(), 700); postaviKameru(S.kamera, S.w, S.h); S.r.toneMappingExposure = U.svetlo; if (S.publika) { S.publika.o.visible = true; S.publika.reaguj('aplauz', 3, .8); } U.ostalo.visible = true; U.ig = new KR.Igrac(S.lik, { x: U.x + 2.7, z: -3.1, lice: S.polazni, osnova: S.stav }); U.ig.idi(U.x, { z: 0, od: 0, dok: DOTRCI, nacin: 'trk', ka: .12, ubrza: .04, uspori: .55 }); }
function ulazi(t, dt) {
  const U = S.ulazak, { lik } = S; if (!U.ig) { // tek sad, kad se stvarno crta: torba i rezervna loptica ga čekaju na mestu
    U.el.dispatchEvent(new Event('krenuo')); U.u = 0; U.svetlo = S.r.toneMappingExposure; U.ostalo = new THREE.Group(); U.ostalo.position.x = U.x; U.ostalo.rotation.y = S.polazni; U.ostalo.visible = false; U.stvari = lik.grupa.children.filter((o) => o !== lik.lopta && !o.isBone && !o.isSkinnedMesh); U.stvari.forEach((o) => U.ostalo.add(o)); S.s.add(U.ostalo); S.krug.visible = false; S.sto.position.x = 0; S.sto.rotation.y = 0; postaviKameru(S.kamera, S.w, S.h, KAMERE.tunel);
    U.ig = new KR.Igrac(lik, { z: 1.0, lice: Math.PI }); U.ig.idi(0, { z: -8.6, od: 0, dok: TUNEL, nacin: 'trk', ubrza: .02, uspori: .02 }); if (S.publika) S.publika.o.visible = false;
  }
  let u = U.u += dt; if (!U.vani && u >= TUNEL) naTeren(U); if (U.vani) u -= TUNEL; else { if (S.publika) S.publika.o.visible = false; S.r.toneMappingExposure = U.svetlo * (.42 + .58 * KR.mek(.8, TUNEL, u)); U.el?.style.setProperty('--izlaz-u', KR.mek(TUNEL - .42, TUNEL, u).toFixed(3)); }
  const k = U.ig.kadar(u); S.zadnja = k.p; U.ig.postavi(k); S.st.kadar(.95, 1.6, k.x, k.z); if (U.vani && u >= DOTRCI) zavrsiUlazak(t);
}
function petlja(ms) {
  radi = null; if (!S || !S.vidi || document.hidden || !S.platno.isConnected) return; meri(ms);
  const t = ms / 1000, dt = Math.min(.05, t - (S.kad || t)), zivo = S.ulazak || S.pokret || S.vuce || S.sjaj || S.preliv || Math.abs(S.brzina) >= .02, skroluje = performance.now() - skrol < 160;
  if (S.crtan && (prekriven() || (!zivo && ((skroluje && sporo) || ((skroluje || sporo) && ms - S.ms < 30))))) return pokreni(); // ispod prozora se ne crta ništa, a dok se skroluje svaka druga slika
  S.kad = t; S.ms = ms; S.dah = (S.dah || 0) + dt; if (!mera()) return pokreni();
  if (!S.vuce) { S.ugao += S.brzina * dt; S.brzina *= Math.exp(-dt * 3.2); if (!S.slobodno && !S.sjaj && Math.abs(S.brzina) < .3) S.ugao += (S.polazni + 2 * Math.PI * Math.round((S.ugao - S.polazni) / (2 * Math.PI)) - S.ugao) * Math.min(1, dt * 1.6); } // sam se vrati licem ka tebi
  if (S.lik.pehar && !S.pokret && !mirno && t - S.od > 7.5) dodir(); // na dodeli ga podiže iznova
  if (!S.lik.pehar && !zivo && !mirno && (S.dosada = (S.dosada || 0) + dt) > (S.ceka ??= 13 + Math.random() * 9)) { S.dosada = 0; S.ceka = null; dodir('odbija'); } // dugo stoji: odbije lopticu dvaput
  if (S.sjaj) { const u = (t - S.sjaj) / 2.2; if (u >= 1) S.sjaj = 0; for (const m of S.novo) { m.emissive.set(S.boja); m.emissiveIntensity = u >= 1 ? 0 : .55 * Math.sin(Math.min(1, u * 1.02) * Math.PI) ** 2; } if (S.ulaz !== null) S.ugao = S.ulaz + (1 - (1 - Math.min(1, u * 1.5)) ** 3) * Math.PI * 2; }
  if (S.krug.material.uniforms.uJ.value > 0) S.krug.material.uniforms.uJ.value = .42 + .10 * Math.sin(t * 2.1);
  if (!mirno) { S.publika?.korak(dt); S.padavine?.korak(dt); } if (S.ulazak) ulazi(t, dt); else { S.sto.rotation.y = S.ugao; if (!mirno || !S.crtan) kadarLika(t, S.dah); } S.publika?.osvezi(S.r, S.kamera, t); S.br = (S.br || 0) + 1; S.r.shadowMap.needsUpdate = Boolean(zivo) || !S.crtan || S.br % 3 === 0; S.r.render(S.s, S.kamera); /* senka u miru jedva mrda: svaka treća slika */ S.domacin.classList.add('zivo');
  if (!S.crtan) { S.crtan = true; if (!S.ulazak) S.naPrvi?.(); }
  if (!mirno || S.vuce || Math.abs(S.brzina) > .02) pokreni();
}
const pokreni = () => { radi ??= requestAnimationFrame(petlja); };
document.addEventListener('visibilitychange', () => { if (S) S.kad = 0; pokreni(); });

function prsti(el) {
  // put meri i pomeraj naniže, da skrol koji krene sa kartice ne pokrene servis
  let x0 = 0, y0 = 0, x = 0, t = 0, put = 0; const kraj = (e) => { if (!S?.vuce) return; S.vuce = false; if (e.type === 'pointerup' && put < 8) dodir(); pokreni(); };
  el.addEventListener('pointerdown', (e) => { if (!S || S.domacin !== el || e.button || e.target.closest('button, input, a')) return; if (S.ulazak) { if (S.ulazak.ig) zavrsiUlazak(performance.now() / 1000); return; } S.vuce = true; x0 = x = e.clientX; y0 = e.clientY; put = 0; t = e.timeStamp; S.brzina = 0; S.ulaz = null; el.setPointerCapture(e.pointerId); pokreni(); });
  el.addEventListener('pointermove', (e) => { if (!S?.vuce || S.domacin !== el) return; const dx = e.clientX - x, dt = Math.max(8, e.timeStamp - t) / 1000; put = Math.max(put, Math.abs(e.clientX - x0), Math.abs(e.clientY - y0)); S.ugao += dx * .0105; S.brzina = Math.max(-9, Math.min(9, .6 * S.brzina + .4 * (dx * .0105) / dt)); x = e.clientX; t = e.timeStamp; pokreni(); });
  el.addEventListener('pointerup', kraj); el.addEventListener('pointercancel', kraj);
  el.addEventListener('keydown', (e) => { if (!S || S.domacin !== el || e.target !== el) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { S.ugao += e.key === 'ArrowLeft' ? -.35 : .35; S.ulaz = null; } else if (e.key === 'Enter' || e.key === ' ') dodir(); else return; e.preventDefault(); pokreni(); });
}
let red = 0; const UDARCI_KUCA = ['forhendBomba', 'bekhend', 'forhendSpin', 'bekhendSlajs', 'forhend'], BACA = -.80; // kad kod servisa loptica napusti ruku (isto u kretanje.js)
/** Pokret: 'servis', 'forhend', 'slavlje', 'sirom', 'skok', 'ponos'; bez imena se smenjuju servis, forhend i izabrana proslava. */
export async function dodir(sta) {
  if (!S?.lik || mirno || S.pokret || S.ulazak) return;
  if (S.lik.pehar) sta = 'pehar'; sta ??= ['servis', S.potez, UDARCI_KUCA[red % UDARCI_KUCA.length]][red++ % 3];
  const Z = ZAMASI[sta === 'slavlje' ? 'pesnica' : sta]; if (Z) { S.dosada = 0; S.pokret = { zamah: sta === 'slavlje' ? 'pesnica' : sta, od: Z.od, dok: sta === 'servis' ? 1.25 : Z.od + (Z.p.length - 1) / Z.fps - .05 }; S.od = performance.now() / 1000; pretopi(S.od, sta === 'servis' ? .5 : .32); S.lopta = sta === 'servis'; if (sta === 'slavlje') S.krug.material.uniforms.uJ.value = .5; return pokreni(); }
  if (sta !== 'odbija') S.dosada = 0; S.pokret = (POKRETI[sta] || POKRETI.slavlje).map((k) => (k[1] === 'stoji' ? [k[0], S.stav, ...k.slice(2)] : k)); S.od = performance.now() / 1000; pretopi(S.od); S.lopta = sta === 'odbija' ? sta : false; if (sta !== 'odbija') S.krug.material.uniforms.uJ.value = .5; pokreni();
}

/** Mirne slike za sledeće otvaranje (providna pozadina): posebno lik, posebno publika, jer se menjaju u različito vreme. */
export const snimci = async () => {
  if (!S?.lik || !S.crtan || S.ulazak) return null; const slikaj = () => { S.r.render(S.s, S.kamera); return new Promise((r) => { S.platno.toBlob(r, 'image/webp', .86); }); }, P = S.publika?.o, D = S.padavine?.o, telo = [S.sto, S.krug, S.st.pod];
  if (D) D.visible = false; if (P) P.visible = false; const lik = slikaj(); let publika = null; if (P) { P.visible = true; telo.forEach((o) => { o.visible = false; }); publika = slikaj(); telo.forEach((o) => { o.visible = true; }); } if (D) D.visible = true; S.r.render(S.s, S.kamera);
  return { lik: await lik, publika: await publika };
};
/** Publika na početnoj: 'aplauz', 'slavlje' ili 'talas'. */
export const publikaRadi = (sta, sek, jako) => { S?.publika?.reaguj(sta, sek, jako); pokreni(); };

// Publika i padavine stižu posle lika, da prvi prikaz ne čeka; ista tribina samo menja koliko je puna.
async function ozivljenStadion(st) {
  const k = `${st.koji}-${st.doba}-${st.zima}`; if (S.pubKljuc === k) S.publika?.postavi(st.puno); else { S.pubKljuc = k; const p = slikaPublike(await napraviPubliku(st)); if (!S || S.pubKljuc !== k) return p.otpusti(); S.publika?.o.removeFromParent(); S.publika?.otpusti(); S.publika = p; S.s.add(p.o); if (mirno || st.odmah) p.odmah(); }
  if (S.pada !== st.pada) { S.pada = st.pada; S.padavine?.o.removeFromParent(); S.padavine?.otpusti(); S.padavine = null; if (st.pada) { S.padavine = napraviPadavine(st.pada, { mrak: /noc$/.test(st.doba) }); S.s.add(S.padavine.o); } }
  pokreni();
}

/** Oživi karticu. `st`: { odelo, misici, umor, kosa, stav, potez, aura, sija, x, ugao, slobodno, stadion: { koji, doba, puno, zima, pada } }; `novo`: vrsta komada koji treba da zasija, ili true za slavlje. */
let poziv = 0;
export async function ozivi(el, st, novo = null, naPrvi = null) {
  const moj = ++poziv, d = await ucitajOdelo([st.odelo]); if (st.odelo?.pehar) await ucitajPehar().catch(() => {}); if (moj !== poziv || !el.isConnected) return; // bez tkanine za pehar majica je samo manje lepa
  const jos = async () => { do await new Promise((r) => { setTimeout(r, 8); }); while (performance.now() - skrol < 200); return moj === poziv && S && el.isConnected; }; // predah između delova posla; dok prst skroluje, posao čeka
  const svetlo = st.stadion && svetloZa(st.stadion.koji, st.stadion.doba), kSvetla = st.stadion && `${st.stadion.koji}-${st.stadion.doba}`;
  if (!S) { S = scena(svetlo); S.kSvetla = kSvetla; S.platno.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const el = S?.domacin; zatvori(); el?.dispatchEvent(new CustomEvent('ugaslo', { bubbles: true })); }); }
  if (!await jos()) return;
  if (!S.s.environment) { S.st.dodajNebo(); if (!await jos()) return; }
  const { stav = 'stoji', potez = 'slavlje', aura = '#d9f04a', sija = false, x = 0, ugao = UGAO, slobodno = false, stadion = null, ulazak = null, ...izgled } = st, kljuc = JSON.stringify(izgled), presvucen = S.kljuc !== kljuc, prvi = !S.lik;
  Object.assign(S, { stav, potez, boja: aura, sija, polazni: ugao, slobodno, naPrvi }); S.krug.material.uniforms.uB.value.set(aura); S.krug.material.uniforms.uJ.value = sija ? .5 : 0; S.krug.position.x = x; if (S.ulazak?.ig && (presvucen || x !== S.ulazak.x)) zavrsiUlazak(performance.now() / 1000); /* usred ulaska je otišao u ormar ili se presvukao */ if (S.ulazak) S.ulazak.x = x; else S.sto.position.x = x; if (ulazak && S.crtan) ulazak.remove(); else if (ulazak && !S.ulazak && !mirno) { KR ??= await import('./kretanje.js').then(async (m) => { await m.spremiHod(); return m; }).catch(() => null); if (!await jos()) return; if (KR && ulazak.isConnected) S.ulazak ??= { el: ulazak, x }; else ulazak.remove(); }
  if (presvucen && S.prevod) { await S.prevod; if (!await jos()) return; } // dok se šejderi prevode, stari lik mora da ostane: čekanje bi inače visilo zauvek
  if (presvucen) { const l = napravi(d, izgled); if (S.lik) { S.sto.remove(S.lik.grupa); S.stari?.otpusti(); S.stari = S.lik; } S.lik = l; S.sto.add(l.grupa); S.kljuc = kljuc; S.pokret = null; S.lopta = false; S.r.shadowMap.needsUpdate = true; } // isti materijali imaju isti program, pa presvlačenje ne prevodi šejdere
  if (svetlo && S.kSvetla !== kSvetla) { S.kSvetla = kSvetla; osvetli(S.st, svetlo, [S.lik]); }
  if (prvi || S.domacin !== el) S.crtan = false;
  if (!await jos()) return;
  await (S.prevod = S.r.compileAsync(S.s, S.kamera)); if (S?.stari) { S.stari.otpusti(); S.stari = null; } /* tek sad: dok neko nosi iste materijale, programi se ne brišu */ if (moj !== poziv || !S || !el.isConnected) return; // šejderi se prave u pozadini, skrol ne staje
  S.posmatrac?.disconnect(); if (S.domacin !== el) { S.domacin?.classList.remove('zivo'); S.ugao = ugao; } S.domacin = el; if (S.platno.parentNode !== el) el.append(S.platno); S.w = 0; S.vuce = false; S.brzina = 0; if (!el.dataset.prsti) { el.dataset.prsti = '1'; prsti(el); }
  if (prvi && mera()) { // prvo crtanje deo po deo, dok se vidi mirna slika: svaki deo u svom kadru napravi šejdere i pošalje teksturu
    S.vidi = false; kadarLika(performance.now() / 1000);
    const delovi = []; S.s.traverse((o) => { if (o.material) { delovi.push(o); o.layers.disableAll(); } });
    const sve = () => delovi.forEach((o) => o.layers.enable(0)); // i kad se prekine na pola, svaki deo mora da ostane vidljiv
    for (const o of delovi) { o.layers.enable(0); S?.r.render(S.s, S.kamera); if (!await jos()) return sve(); }
  }
  if (S.ulazak) for (let i = 0; i < 8; i++) { S.lik.pripremi('t' + i); if (!await jos()) return; } // nabori za trčanje unapred, da ulazak ne zastane
  S.posmatrac = new IntersectionObserver((z) => { if (!S) return; S.vidi = z.at(-1).isIntersecting; S.kad = 0; pokreni(); }); S.posmatrac.observe(el);
  S.sjaj = 0; S.ulaz = null; S.novo?.forEach((m) => { m.emissiveIntensity = 0; });
  if (novo && !mirno) { S.novo = (DELOVI[novo] || (novo === true ? [] : [novo])).map((k) => S.lik.del[k]?.material).filter((m) => m?.emissive); S.sjaj = performance.now() / 1000; if (['majica', 'sorc', 'patike', 'torba', true].includes(novo)) S.ulaz = ugao; if (novo === true) dodir(potez); }
  if (stadion) ozivljenStadion(stadion).catch(() => { if (S) S.pubKljuc = ''; }); // bez publike (nema interneta prvi put) ostaju prazne tribine
  if (!mirno) for (const k of S.lik.pozeTkanine) { do if (!await jos()) return; while (S.ulazak); if (!S.pokret) { S.lik.pripremi(k); S.lik.postavi(poza(S.stav)); } } // tkanina za servis spremna unapred, da prvi servis ne zastane
}

// ---------- sličice za teren na Meču: isti lik, u istoj odeći, slikan kadar po kadar ----------
const M = 140, SS = 1.5, W0 = 3.4, H0 = 3.5, X0 = 1.7, Y0 = .25; // px po metru; velika slika oko stopala, pa se iseče na ćeliju
/** `list` je LIST.ti iz lik.js ({ cel, kol, red }). Vraća { slika: Blob, ruka, udar } ili null ako je prekinuto. */
export async function sliciceTerena(st, list, zivo = () => true) {
  await ucitajOdelo([st.odelo]); const d = await ucitajUdarce(), c = document.createElement('canvas'), { r, s, pod } = studio(c, { dpr: 1, senke: 1024 }); pod.visible = false; const VW = Math.round(W0 * M * SS), VH = Math.round(H0 * M * SS); r.setSize(VW, VH, false);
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
