'use strict';
// Tvoj teniser na terenu (Meč) kao sličice pravog 3D modela iz lik3d/. Živ prikaz je u lik3d/scena.js, odeća u ormar.js.
// List „ti“ se pravi na telefonu u odeći koju nosiš (sliciceTerena u scena.js); slike/ti.webp je početni, dok se ne napravi.

const LIK_BOS = '<img src="lik3d/slike/bos.webp" width="640" height="640" alt="" decoding="async" loading="lazy">';

// ---------- teren: listovi sličica ----------
// Mere su u metrima od stopala; ćelija je deo lista koji se vidi. Redosled kadrova i mere pravi alati/lik-3d/slicice.py (mere.json).
const LIST = /*MERE*/{"ti":{"cel":[-1.28,-0.15,2.82,2.98],"kol":8,"red":["mir","umor","s0.06","s0.12","s0.17","s0.23","s0.29","s0.34","s0.4","s0.45","s0.5","s0.54","s0.58","s0.62","s0.66","s0.69","s0.72","s0.75","s0.78","s0.82","s0.88","s0.95","s1.02","s1.12","s1.24","s1.35","p1","p2","p3","p4","p5","p6","f1","f2","f3","f4","f5"],"ruka":[[0.558,1.126],[0.558,1.126],[0.593,0.996],[0.574,0.908],[0.581,0.888],[0.695,1.02],[0.789,1.552],[0.631,1.875],[0.542,1.967],[0.508,1.978],[0.444,1.986],[0.399,1.987],[0.388,1.994],[0.46,1.979],[0.446,1.617],[0.398,1.402],[0.367,1.25],[0.391,1.195],[0.437,1.154],[0.506,1.124],[0.587,1.13],[0.676,1.169],[0.706,1.186],[0.702,1.185],[0.656,1.168],[0.588,1.141],[0.601,1.084],[0.643,1.04],[0.57,1.088],[0.478,1.144],[0.423,1.18],[0.501,1.152],[0.545,1.236],[0.531,1.346],[0.378,1.596],[0.23,1.832],[0.396,1.496]],"udar":[0.547,2.633]},"pro":{"cel":[-1.2,-0.1,1.74,2.88],"kol":8,"red":["miran","nervozan","zavaljen","s0.06","s0.12","s0.17","s0.23","s0.29","s0.34","s0.4","s0.45","s0.5","s0.54","s0.58","s0.62","s0.66","s0.69","s0.72","s0.75","s0.78","s0.82","s0.88","s0.95","s1.02","s1.12","s1.24","s1.35","p1","p2","p3","p4","p5","p6"],"ruka":[[-0.338,1.2],[-0.093,1.637],[-0.292,1.26],[-0.42,1.015],[-0.391,0.978],[-0.378,0.963],[-0.369,1.225],[-0.39,1.444],[-0.38,1.658],[-0.364,1.916],[-0.386,1.939],[-0.4,1.954],[-0.405,1.96],[-0.403,1.944],[-0.386,1.812],[-0.348,1.534],[-0.316,1.408],[-0.28,1.29],[-0.273,1.241],[-0.265,1.191],[-0.254,1.123],[-0.301,1.041],[-0.356,0.991],[-0.367,0.98],[-0.367,0.98],[-0.362,1.049],[-0.346,1.161],[-0.424,1.154],[-0.516,1.093],[-0.4,1.097],[-0.202,1.082],[-0.069,1.077],[-0.24,1.183]],"udar":[-0.516,2.565]}}/*KRAJ*/;
// kadrovi servisa po sekundama; udarac je u SERVIS_UDAR
const SERVIS_KADROVI = [.06, .12, .17, .23, .29, .34, .40, .45, .50, .54, .58, .62, .66, .69, .72, .75, .78, .82, .88, .95, 1.02, 1.12, 1.24, 1.35], SERVIS_UDAR = .72, SERVIS_KRAJ = 1.45, SERVIS_IZBACAJ = .40;
const lm = (n) => +(n * 100).toFixed(2); // jedinice u crtežu su centimetri
// gde na listu stoji kadar: pomeraj cele slike tako da ćelija dođe na svoje mesto
function kadarTransform(ko, ime) {
  const l = LIST[ko], i = l.red.indexOf(ime);
  return `translate(${-lm((i % l.kol) * l.cel[2])}px, ${-lm(Math.floor(i / l.kol) * l.cel[3])}px)`;
}
function slicica(ko, slika, kadar) {
  const l = LIST[ko], [x, y, w, h] = l.cel, redova = Math.ceil(l.red.length / l.kol);
  return `<g class="telo"><ellipse cx="0" cy="-1" rx="46" ry="9" fill="#000" opacity=".26"/><g class="lik-dah"><svg x="${lm(x)}" y="${-lm(y + h)}" width="${lm(w)}" height="${lm(h)}" viewBox="0 0 ${lm(w)} ${lm(h)}" overflow="hidden"><g class="kadar" style="transform: ${kadarTransform(ko, kadar)}"><image href="${slika}" width="${lm(w * l.kol)}" height="${lm(h * redova)}" preserveAspectRatio="none"/></g></svg></g></g>`;
}
const teniserBocno = (slika, umor = 0) => slicica('ti', slika, umor > 0.45 ? 'umor' : 'mir');
const stariJaBocno = (stanje = 'miran') => slicica('pro', 'lik3d/slike/stari.webp', ['nervozan', 'zavaljen'].includes(stanje) ? stanje : 'miran');
// mesto loptice u ruci i vrh reketa u datom kadru: [desno, gore] u metrima od stopala
const rukaU = (ko, ime) => LIST[ko].ruka[LIST[ko].red.indexOf(ime)];
const UDARAC = { ti: LIST.ti?.udar, pro: LIST.pro?.udar };
// raspored kadrova [ms, ime] → ključni kadrovi za animate(); svaki stoji dok ne dođe sledeći
const kadroviZa = (ko, raspored, traje) => raspored.map(([ms, ime]) => ({ transform: kadarTransform(ko, ime), offset: Math.min(1, ms / traje), easing: 'steps(1, end)' }));
const LIK_TEREN_STIL = `<style>
  #teren .lik-dah { animation: lik-dah 3.4s steps(10) infinite; }
  #teren #igrac-pro .lik-dah { animation-delay: -1.3s; }
  @keyframes lik-dah { 50% { transform: scaleY(1.008); } }
  @media (prefers-reduced-motion: reduce) { #teren .lik-dah { animation: none; } }
</style>`;

if (typeof module !== 'undefined') module.exports = { LIK_BOS, LIST, SERVIS_KADROVI, SERVIS_UDAR, SERVIS_KRAJ, SERVIS_IZBACAJ, rukaU, UDARAC, kadroviZa, kadarTransform, teniserBocno, stariJaBocno, LIK_TEREN_STIL };
