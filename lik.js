'use strict';
// Tvoj teniser. Pravi 3D model (telo, odeća, oprema, tvoje lice) je u lik3d/ i pravi se u alati/lik-3d. Ovde su:
// kartica (mirna slika dok se živi 3D prikaz ne učita, vidi lik3d/scena.js), dva igrača na terenu kao sličice istog modela, i sličice opreme.
// Oprema stiže sa nivoima kao u NIVOI (logika.js). Mišići (0–1) rastu od treninga, kosa raste između šišanja, san se vidi na držanju.

// reket, traka, znojnica, pruga, patike, kačket, naočare, torba, loptica, pehar
const BOJE_OPREME = ['#ff6a3d', '#ef3b4f', '#2ec4b6', '#3d7bfd', '#ff74b8', '#8f6bff', '#22324d', '#12b76a', '#d9f04a', '#e8b23a'];
const L_KREDA = '#f4f6f2';

const lSnaga = (x) => Math.max(0, Math.min(1, Number(x) || 0));
// Mišići su broj 0–1 za ceo lik ili deo po deo ({ grudi, ledja, ramena, ruke, noge }, iz snagaMisica u napredak.js).
const lDelovi = (x) => Object.fromEntries(['grudi', 'ledja', 'ramena', 'ruke', 'noge'].map((d) => [d, lSnaga(x && typeof x === 'object' ? x[d] : x)]));

// ---------- kartica i bista ----------
const lNivo = (n) => Math.max(0, Math.min(9, Math.floor(n) || 0));
const lik = (nivo) => `<img class="lik" src="lik3d/slike/p-${lNivo(nivo)}.webp" width="720" height="960" alt="" decoding="async" draggable="false">`;
const LIK_BOS = '<img src="lik3d/slike/bos.webp" width="640" height="640" alt="" decoding="async" loading="lazy">';

// ---------- teren: listovi sličica ----------
// Mere su u metrima od stopala; ćelija je deo lista koji se vidi. Redosled kadrova i mere pravi alati/lik-3d/slicice.py (mere.json).
const LIST = /*MERE*/{"ti":{"cel":[-1.04,-0.14,2.2,2.88],"kol":8,"red":["mir","umor","s0.06","s0.12","s0.17","s0.23","s0.29","s0.34","s0.4","s0.45","s0.5","s0.54","s0.58","s0.62","s0.66","s0.69","s0.72","s0.75","s0.78","s0.82","s0.88","s0.95","s1.02","s1.12","s1.24","s1.35","p1","p2","p3","p4","p5","p6","f1","f2","f3","f4","f5"],"ruka":[[0.481,1.053],[0.481,1.053],[0.468,1.034],[0.445,1],[0.435,0.986],[0.428,1.246],[0.438,1.46],[0.444,1.677],[0.434,1.934],[0.454,1.957],[0.467,1.971],[0.471,1.976],[0.471,1.961],[0.466,1.834],[0.452,1.566],[0.359,1.422],[0.282,1.291],[0.299,1.25],[0.317,1.21],[0.34,1.156],[0.422,1.088],[0.495,1.046],[0.511,1.037],[0.511,1.037],[0.498,1.039],[0.489,1.056],[0.508,1.083],[0.538,1.102],[0.454,1.117],[0.334,1.131],[0.224,1.134],[0.382,1.085],[0.438,1.136],[0.392,1.204],[0.336,1.469],[0.283,1.726],[0.394,1.41]],"udar":[0.435,2.553]},"pro":{"cel":[-1.2,-0.1,1.74,2.88],"kol":8,"red":["miran","nervozan","zavaljen","s0.06","s0.12","s0.17","s0.23","s0.29","s0.34","s0.4","s0.45","s0.5","s0.54","s0.58","s0.62","s0.66","s0.69","s0.72","s0.75","s0.78","s0.82","s0.88","s0.95","s1.02","s1.12","s1.24","s1.35","p1","p2","p3","p4","p5","p6"],"ruka":[[-0.338,1.2],[-0.093,1.637],[-0.292,1.26],[-0.42,1.015],[-0.391,0.978],[-0.378,0.963],[-0.369,1.225],[-0.39,1.444],[-0.38,1.658],[-0.364,1.916],[-0.386,1.939],[-0.4,1.954],[-0.405,1.96],[-0.403,1.944],[-0.386,1.812],[-0.348,1.534],[-0.316,1.408],[-0.28,1.29],[-0.273,1.241],[-0.265,1.191],[-0.254,1.123],[-0.301,1.041],[-0.356,0.991],[-0.367,0.98],[-0.367,0.98],[-0.362,1.049],[-0.346,1.161],[-0.424,1.154],[-0.516,1.093],[-0.4,1.097],[-0.202,1.082],[-0.069,1.077],[-0.24,1.183]],"udar":[-0.516,2.565]}}/*KRAJ*/;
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
  return `<g class="telo"><ellipse cx="0" cy="-1" rx="46" ry="9" fill="#000" opacity=".26"/><g class="lik-dah"><svg x="${lm(x)}" y="${-lm(y + h)}" width="${lm(w)}" height="${lm(h)}" viewBox="0 0 ${lm(w)} ${lm(h)}" overflow="hidden"><g class="kadar" style="transform: ${kadarTransform(ko, kadar)}"><image href="lik3d/slike/${slika}.webp" width="${lm(w * l.kol)}" height="${lm(h * redova)}" preserveAspectRatio="none"/></g></svg></g></g>`;
}
const teniserSlika = (nivo, { misici = 0, kosa = 0 } = {}) => {
  const n = lNivo(nivo), m = Object.values(lDelovi(misici)).reduce((a, b) => a + b, 0) / 5;
  return `ti-${n}-${Math.round(m * 2)}-${n < 5 && kosa > 0.3 ? 1 : 0}`; // od kačketa kosa se ne vidi
};
const teniserBocno = (nivo, o = {}) => slicica('ti', teniserSlika(nivo, o), o.umor > 0.45 ? 'umor' : 'mir');
const stariJaBocno = (stanje = 'miran') => slicica('pro', 'stari', ['nervozan', 'zavaljen'].includes(stanje) ? stanje : 'miran');
// mesto loptice u ruci i vrh reketa u datom kadru: [desno, gore] u metrima od stopala
const rukaU = (ko, ime) => LIST[ko].ruka[LIST[ko].red.indexOf(ime)];
const UDARAC = { ti: LIST.ti?.udar, pro: LIST.pro?.udar };
// raspored kadrova [ms, ime] → ključni kadrovi za animate(); svaki stoji dok ne dođe sledeći
const kadroviZa = (ko, raspored, traje) => raspored.map(([ms, ime]) => ({ transform: kadarTransform(ko, ime), offset: Math.min(1, ms / traje), easing: 'steps(1, end)' }));
const LIK_TEREN_STIL = `<style>
  #teren .lik-dah { animation: lik-dah 3.4s ease-in-out infinite; }
  #teren #igrac-pro .lik-dah { animation-delay: -1.3s; }
  @keyframes lik-dah { 50% { transform: scaleY(1.008); } }
  @media (prefers-reduced-motion: reduce) { #teren .lik-dah { animation: none; } }
</style>`;

// Sličica jedne opreme (za spisak nivoa i prozor novog nivoa), u istim bojama kao na teniseru.
function predmet(i) {
  const b = BOJE_OPREME[i];
  const k = `stroke="${L_KREDA}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"`;
  const crtez = [
    `<g transform="rotate(35 16 16)"><ellipse cx="16" cy="11" rx="6.4" ry="8.4" stroke="${b}" stroke-width="2.2"/><path d="M13 5.5V16.5M16 3V19M19 5.5V16.5M10.4 8H21.6M10 11.5H22M10.6 15H21.4" stroke="${L_KREDA}" stroke-opacity=".7" stroke-width=".7"/><path d="M14.4 19.2 L16 22 L17.6 19.2" stroke="${b}" stroke-width="1.6"/><path d="M16 22 V30" stroke="#2b2f38" stroke-width="2.8" stroke-linecap="round"/><path d="M14.8 25h2.4M14.8 27.4h2.4" stroke="${L_KREDA}" stroke-width=".6"/></g>`,
    `<ellipse cx="14" cy="16" rx="10" ry="4.6" stroke="${b}" stroke-width="3.2"/><path d="M22.6 18 q4 1 6 5 M22 19.4 q2.6 2 3.2 5.6" stroke="#c22a3d" stroke-width="2" stroke-linecap="round"/>`,
    `<path d="M9 9.4 Q16 7 23 9.4 V22.6 Q16 25 9 22.6 Z" fill="${b}"/><ellipse cx="16" cy="9.4" rx="7" ry="2.4" fill="#5fd9ce"/><path d="M9 16 Q16 18.4 23 16" ${k}/>`,
    `<path d="M10 6 L4 10 L6.6 15 L9.6 13.6 V27 H22.4 V13.6 L25.4 15 L28 10 L22 6 Q16 9.4 10 6 Z" fill="${L_KREDA}"/><path d="M9.6 16 H22.4 V19.4 H9.6 Z" fill="${b}"/><path d="M4.6 11.2 L7 14.4 M27.4 11.2 L25 14.4" stroke="${b}" stroke-width="1.6"/>`,
    `<path d="M4 21 Q3.4 14.4 7 12.6 L12 11.6 L14 15 Q22 15.4 27 19 Q28.6 20.6 28 23 H4.6 Z" fill="${b}"/><path d="M4 21.6 H28.2 Q28.2 25 26 25.4 H5 Q4 24.4 4 21.6 Z" fill="${L_KREDA}"/><path d="M8.6 19 Q13 15.6 18.4 18.4" ${k}/>`,
    `<path d="M4.6 20 Q4 9 15 8.6 Q25 9 24.6 19.6 Q14.6 17.6 4.6 20 Z" fill="${b}"/><path d="M20 18.4 Q26 17.6 29.4 19.6 Q28.6 22 22 21.6 Z" fill="#6447d6"/><path d="M15 8.6 Q13 14 14.6 18.4" stroke="#6447d6" stroke-width="1.1"/><circle cx="15" cy="8.6" r="1.2" fill="#6447d6"/>`,
    `<path d="M3 13 H29" stroke="${L_KREDA}" stroke-width="1.4"/><path d="M4 12.6 H14.4 Q14.6 20.4 9.2 20.6 Q4 20.4 4 12.6 Z M17.6 12.6 H28 Q28 20.4 22.8 20.6 Q17.4 20.4 17.6 12.6 Z" fill="${b}" stroke="${L_KREDA}" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.4 15 l2.6 -1.2 M20 15 l2.6 -1.2" stroke="#fff" stroke-width="1" stroke-linecap="round"/>`,
    `<g transform="rotate(-30 16 16)"><rect x="2" y="11.4" width="26" height="9.2" rx="4.6" fill="${b}"/><path d="M5 16 H25" stroke="#0c8a50" stroke-width="1"/><path d="M28 13.6 h3 M28 18.4 h2.6" stroke="${L_KREDA}" stroke-width="2.2" stroke-linecap="round"/></g>`,
    `<circle cx="16" cy="16" r="10" fill="${b}"/><path d="M8.4 9.4 C12 13 12 19 8.4 22.6 M23.6 9.4 C20 13 20 19 23.6 22.6" stroke="#fbfdf0" stroke-width="1.5"/>`,
    `<path d="M9.4 4.4 H22.6 Q23 17 16 18.6 Q9 17 9.4 4.4 Z" fill="${b}"/><path d="M9.6 7 Q4.6 7 5.2 11.4 Q6 14.6 10.4 14.6 M22.4 7 Q27.4 7 26.8 11.4 Q26 14.6 21.6 14.6" stroke="${b}" stroke-width="1.8"/><path d="M14.6 18.4 V23 H17.4 V18.4 Z M10.6 27.6 H21.4 L20.4 23 H11.6 Z" fill="#c9922a"/><path d="M12.4 7 Q12.6 13 15 15.6" stroke="#fff" stroke-opacity=".65" stroke-width="1.2" stroke-linecap="round"/>`,
  ][i];
  return `<svg class="lik-predmet" viewBox="0 0 32 32" fill="none" aria-hidden="true">${crtez}</svg>`;
}

if (typeof module !== 'undefined') module.exports = { lik, predmet, BOJE_OPREME, LIK_BOS, LIST, SERVIS_KADROVI, SERVIS_UDAR, SERVIS_KRAJ, SERVIS_IZBACAJ, rukaU, UDARAC, kadroviZa, kadarTransform, teniserSlika, teniserBocno, stariJaBocno, LIK_TEREN_STIL, lDelovi };
