// Živ 3D teniser na kartici Karijera i u prozoru novog nivoa: okreće se prstom, na dodir servira ili slavi.
// Jedno platno i jedan lik za celu aplikaciju; platno se seli tamo gde ga kartica traži. Dok se model ne učita (ili ako ne može), vidi se mirna slika.
import * as THREE from './three/three.module.js';
import { BOJE, POKRETI, UGAO, kamera as postaviKameru, linije, napravi, poza, studio, traka, ucitaj } from './lik3d.js';

const mirno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOVO = [['reket_ram'], ['traka'], ['znojnica'], ['majica', 'kragna'], ['patike', 'pertle'], ['kacket'], ['naocare'], ['kais', 'torba'], [], []]; // šta zasija na novom nivou
let S = null, radi = null;

function scena() {
  const platno = document.createElement('canvas'); platno.className = 'lik3d';
  const { r, s, kadar } = studio(platno, { senke: 1024 }); kadar(.95, 1.35);
  const kamera = new THREE.PerspectiveCamera(), sto = new THREE.Group(); s.add(sto, linije());
  return { platno, r, s, sto, kamera, lik: null, kljuc: '', ugao: UGAO, brzina: 0, pokret: null, od: 0, vidi: false, kad: 0, trep: 2, posmatrac: null, domacin: null };
}
const zatvori = () => { S?.posmatrac?.disconnect(); S?.platno.remove(); S?.domacin?.classList.remove('zivo'); S = null; };

function mera() {
  const w = S.domacin.clientWidth, h = S.domacin.clientHeight; if (!w || !h) return false; if (S.w === w && S.h === h) return true;
  S.w = w; S.h = h; S.r.setSize(w, h, false); postaviKameru(S.kamera, w, h); return true;
}
function kadarLika(t) {
  const { lik } = S; let p;
  if (S.pokret) { const u = t - S.od, kraj = S.pokret.at(-1)[0]; p = traka(S.pokret, u); if (S.lopta) letLopte(u); if (u >= kraj) { S.pokret = null; if (S.lopta) { lik.lopta.visible = S.ima8; lik.lopta.userData.slobodna = false; S.lopta = false; } } }
  else { p = poza('stoji'); const d = Math.sin(t * 1.75), n = Math.sin(t * .42); p.gr[0] += d * .7; p.l2[0] += d * .35; p.rR[2] += d * .5; p.rL[2] -= d * .5; p.k[0] += n * .006; p.gl[1] += n * 4; p.vr[1] += n * 2; p.dL[1] += d * .003; p.dR[1] += d * .003; }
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
  const t = ms / 1000, dt = Math.min(.05, t - (S.kad || t)); if (!S.pokret && !S.vuce && !S.sjaj && Math.abs(S.brzina) < .02 && ms - (S.ms || 0) < 30) return pokreni(); // u miru 30 slika u sekundi, da ne troši bateriju
  S.kad = t; S.ms = ms; if (!mera()) return pokreni();
  if (!S.vuce) { S.ugao += S.brzina * dt; S.brzina *= Math.exp(-dt * 3.2); }
  if (S.sjaj) { const u = (t - S.sjaj) / 2.6; if (u >= 1) S.sjaj = 0; for (const m of S.novo) { m.emissive.set(BOJE[S.nivo]); m.emissiveIntensity = u >= 1 ? 0 : .75 * Math.sin(Math.min(1, u * 1.02) * Math.PI) ** 2; } if (S.ulaz) S.ugao = S.ulaz + (1 - (1 - Math.min(1, u * 1.5)) ** 3) * Math.PI * 2; }
  S.sto.rotation.y = S.ugao; if (!mirno || !S.crtan) kadarLika(t); S.crtan = true; S.r.render(S.s, S.kamera); S.domacin.classList.add('zivo');
  if (!mirno || S.vuce || Math.abs(S.brzina) > .02) pokreni();
}
const pokreni = () => { radi ??= requestAnimationFrame(petlja); };
document.addEventListener('visibilitychange', () => { if (S) S.kad = 0; pokreni(); });

function prsti(el) {
  let x0 = 0, x = 0, t = 0, put = 0; const kraj = (e) => { if (!S?.vuce) return; S.vuce = false; if (e.type === 'pointerup' && put < 8) dodir(); pokreni(); };
  el.addEventListener('pointerdown', (e) => { if (!S || S.domacin !== el || e.button) return; S.vuce = true; x0 = x = e.clientX; put = 0; t = e.timeStamp; S.brzina = 0; S.ulaz = 0; el.setPointerCapture(e.pointerId); pokreni(); });
  el.addEventListener('pointermove', (e) => { if (!S?.vuce || S.domacin !== el) return; const dx = e.clientX - x, dt = Math.max(8, e.timeStamp - t) / 1000; put = Math.max(put, Math.abs(e.clientX - x0)); S.ugao += dx * .0105; S.brzina = Math.max(-9, Math.min(9, .6 * S.brzina + .4 * (dx * .0105) / dt)); x = e.clientX; t = e.timeStamp; pokreni(); });
  el.addEventListener('pointerup', kraj); el.addEventListener('pointercancel', kraj);
  el.addEventListener('keydown', (e) => { if (!S || S.domacin !== el) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { S.ugao += e.key === 'ArrowLeft' ? -.35 : .35; S.ulaz = 0; } else if (e.key === 'Enter' || e.key === ' ') dodir(); else return; e.preventDefault(); pokreni(); });
}
let red = 0;
export function dodir(sta = red++ % 2 ? 'slavlje' : 'servis') {
  if (!S?.lik || mirno || S.pokret) return; const s = sta === 'servis';
  S.pokret = s ? POKRETI.servis.concat([[1.95, 'stoji']]) : POKRETI.slavlje; S.od = performance.now() / 1000; S.lopta = s; S.ima8 = S.nivo >= 8; if (s) { S.od += .35; S.pokret = [[-.35, 'stoji'], ...S.pokret]; } pokreni();
}

/** Oživi karticu: `el` je .avatar, `st` je { nivo, misici, umor, kosa }, `novo` pusti proslavu i osvetli novu opremu. */
export async function ozivi(el, st, novo = false) {
  const d = await ucitaj(); if (!el.isConnected) return;
  if (!S) { S = scena(); S.platno.addEventListener('webglcontextlost', (e) => { e.preventDefault(); zatvori(); }); }
  const kljuc = JSON.stringify(st);
  if (S.kljuc !== kljuc) { if (S.lik) { S.sto.remove(S.lik.grupa); S.lik.otpusti(); } S.lik = napravi(d, st); S.sto.add(S.lik.grupa); S.kljuc = kljuc; S.nivo = st.nivo; S.crtan = false; S.pokret = null; S.lopta = false; }
  S.posmatrac?.disconnect(); if (S.domacin !== el) S.domacin?.classList.remove('zivo'); S.domacin = el; el.append(S.platno); S.w = 0; S.vuce = false; S.brzina = 0; if (!el.dataset.prsti) { el.dataset.prsti = '1'; prsti(el); }
  S.posmatrac = new IntersectionObserver((z) => { if (!S) return; S.vidi = z.at(-1).isIntersecting; S.kad = 0; pokreni(); }); S.posmatrac.observe(el);
  S.sjaj = 0; S.ulaz = 0; if (novo && !mirno) { S.novo = NOVO[st.nivo].map((k) => S.lik.del[k]?.material).filter((m) => m?.emissive); S.sjaj = performance.now() / 1000; S.ulaz = UGAO; dodir('slavlje'); }
}
