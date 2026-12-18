'use strict';
// Tvoj teniser: spreda u Karijeri, iz profila na terenu (strana Danas), i Stari ja na terenu.
// Oprema stiže sa nivoima kao u NIVOI (logika.js) i svaka ima svoju boju, da se nov nivo vidi na prvi pogled.
// Mišići (0–1, po delovima tela) rastu od treninga (snagaMisica u napredak.js): šira ramena, deblje ruke, grudi, vrat, butine i listovi; struk ostaje isti.
// Ništa ne liči na stvarnu osobu. Pokreti: samo transform i opacity, a uz „smanji pokrete“ sve stoji.

// reket, traka, znojnica, pruga, patike, kačket, naočare, torba, loptica, pehar
const BOJE_OPREME = ['#ff6a3d', '#ef3b4f', '#2ec4b6', '#3d7bfd', '#ff74b8', '#8f6bff', '#22324d', '#12b76a', '#d9f04a', '#e8b23a'];

const L_KOZA = '#d29b74', L_SENKA = '#b07c58', L_KOSA = '#2a1d16', L_KREDA = '#f4f6f2', L_MAJICA_SENKA = '#d3d9d4', L_OBRIS = '#0b1220';
const L_KOZA_DALJE = '#bf8862'; // dalja ruka i noga na terenu, malo u senci

const lf = (n) => +n.toFixed(2);
const lSnaga = (x) => Math.max(0, Math.min(1, Number(x) || 0));
// Mišići su broj 0–1 za ceo lik ili deo po deo ({ grudi, ledja, ramena, ruke, noge }, iz snagaMisica u napredak.js).
const lDelovi = (x) => Object.fromEntries(['grudi', 'ledja', 'ramena', 'ruke', 'noge'].map((d) => [d, lSnaga(x && typeof x === 'object' ? x[d] : x)]));
const elipsaL = ([cx, cy, rx, ry, rot = 0], atr) =>
  `<ellipse cx="${lf(cx)}" cy="${lf(cy)}" rx="${lf(rx)}" ry="${lf(ry)}"${rot ? ` transform="rotate(${lf(rot)} ${lf(cx)} ${lf(cy)})"` : ''} ${atr}/>`;

// Mišić uz deo uda od a do b: na delu t dužine, pomeren za `pomak` popreko (pozitivno = desno kad ud ide naniže).
const misic = ([ax, ay], [bx, by], t, pomak, rx, ry) => {
  const d = Math.hypot(bx - ax, by - ay);
  const [ux, uy] = [(bx - ax) / d, (by - ay) / d];
  return [ax + (bx - ax) * t + uy * pomak, ay + (by - ay) * t - ux * pomak, rx, ry, (Math.atan2(-ux, uy) * 180) / Math.PI];
};

// Ud (ruka, noga) od debelih linija i elipsi mišića sa tamnom ivicom: prvo sve ivice, pa boja, da zglob nema šav.
const udM = (linije, boja, elipse = [], ivica = 1.3) =>
  linije.map(([d, w]) => `<path d="${d}" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="${lf(w + ivica)}" stroke-linecap="round"/>`).join('') +
  elipse.map((e) => elipsaL(e, `fill="none" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="${ivica}"`)).join('') +
  linije.map(([d, w]) => `<path d="${d}" stroke="${boja}" stroke-width="${lf(w)}" stroke-linecap="round"/>`).join('') +
  elipse.map((e) => elipsaL(e, `fill="${boja}"`)).join('');
const obris = `stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width=".65" stroke-linejoin="round"`;
const obrisT = `stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width=".5" stroke-linejoin="round"`; // tanja ivica za sitan lik na terenu

// Glava reketa sa žicama (koordinate glave, pre okretanja): elipsa rx × ry, žice samo unutar nje.
function zice(rx, ry, korak) {
  let d = '';
  for (let x = -rx + korak; x < rx - 0.3; x += korak) { const h = ry * Math.sqrt(1 - (x * x) / (rx * rx)); d += `M${x.toFixed(2)} ${(-h).toFixed(2)}V${h.toFixed(2)}`; }
  for (let y = -ry + korak; y < ry - 0.3; y += korak) { const w = rx * Math.sqrt(1 - (y * y) / (ry * ry)); d += `M${(-w).toFixed(2)} ${y.toFixed(2)}H${w.toFixed(2)}`; }
  return d;
}
const ZICE = zice(6.6, 8.8, 1.6);
const ZICE_MALE = zice(4.6, 7, 1.35);

// Patika: vrh gleda u stranu `smer` (-1 levo, 1 desno), peta u (x, 0).
const patika = (x, smer, boja, djon, pruga) => `<g transform="translate(${x} 0) scale(${smer * 1.12} 1.12)">
    <path d="M-2.6 -7.4 Q-3.6 -4.6 -3.4 -1.8 L-3 0 H5.6 Q7.2 -0.2 7 -1.8 Q6.6 -3.8 2.6 -5 L1.6 -7.6 Z" fill="${boja}" ${obris}/>
    <path d="M-3.2 -1.5 H6.9 Q7 -0.2 5.6 0 H-3 Z" fill="${djon}"/>
    ${pruga ? `<path d="M-1.6 -3.2 Q1.6 -4.8 4 -2.6" fill="none" stroke="${pruga}" stroke-width="1" stroke-linecap="round"/>` : ''}
  </g>`;

// Mala zvezdica odsjaja na mestu nove opreme.
const ODSJAJ = { 0: [-28, -100], 1: [9, -104], 2: [-17, -77], 3: [12, -82], 4: [-17, -6], 5: [10, -108], 6: [7, -101], 7: [24, -98], 8: [15, -55], 9: [28, -76] };
const zvezda = ([x, y]) => `<path class="lik-sjaj" d="M${x} ${y - 4}Q${x + 0.6} ${y - 0.6} ${x + 4} ${y}Q${x + 0.6} ${y + 0.6} ${x} ${y + 4}Q${x - 0.6} ${y + 0.6} ${x - 4} ${y}Q${x - 0.6} ${y - 0.6} ${x} ${y - 4}Z" fill="${L_KREDA}"/>`;

const LIK_STIL = `<style>
  .lik .lik-stav { animation: lik-stav 5.2s ease-in-out infinite; }
  .lik .lik-dah { animation: lik-dah 3.6s ease-in-out infinite; }
  .lik .lik-oci { transform-box: fill-box; transform-origin: center; animation: lik-oci 4.6s infinite; }
  .lik .lik-lopta { animation: lik-lopta 1.7s infinite; }
  .lik .lik-krajevi { transform-box: fill-box; transform-origin: 0 20%; animation: lik-vetar 2.2s ease-in-out infinite; }
  .lik .lik-novo { transform-box: fill-box; transform-origin: center; animation: lik-pop .75s cubic-bezier(.34, 1.56, .64, 1) both; }
  .lik .lik-sjaj { transform-box: fill-box; transform-origin: center; animation: lik-sjaj 2.4s .5s ease-in-out infinite both; }
  @keyframes lik-stav { 50% { transform: rotate(.9deg) translateX(.5px); } }
  @keyframes lik-dah { 50% { transform: translateY(-.55px); } }
  @keyframes lik-oci { 0%, 93%, 100% { transform: none; } 95% { transform: scaleY(.1); } }
  @keyframes lik-lopta {
    0% { transform: none; animation-timing-function: cubic-bezier(.2, .7, .4, 1); }
    42% { transform: translateY(-11px); animation-timing-function: cubic-bezier(.6, 0, .8, .3); }
    80%, 100% { transform: none; }
  }
  @keyframes lik-vetar { 50% { transform: rotate(12deg); } }
  @keyframes lik-pop { from { transform: scale(1.7); opacity: 0; } }
  @keyframes lik-sjaj { 0%, 55%, 100% { transform: scale(0) rotate(0); opacity: 0; } 25% { transform: scale(1) rotate(45deg); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .lik * { animation: none !important; } }
</style>`;

// nivo: indeks u NIVOI; novo: indeks opreme koja je upravo stigla (dobija odsjaj); misici: 0–1.
// umor: 0–1 od sna (umorLika u logika.js): podočnjaci, teški kapci, pognuta glava.
function lik(nivo, { novo = -1, misici = nivo / 9, umor = 0, kosa = 0 } = {}) {
  const u = lSnaga(umor);
  const ima = (i) => nivo >= i;
  const B = BOJE_OPREME;
  const deo = (i, html) => (ima(i) ? `<g${i === novo ? ' class="lik-novo"' : ''}>${html}</g>` : '');
  const { grudi: mG, ledja: mL, ramena: mR, ruke: mU, noge: mN } = lDelovi(misici);
  const sh = 3.8 * mR; // za koliko je svako rame šire
  // ivice majice od ramena (y -88) do grudi (y -72), za prugu
  const lev = (y) => -15 - sh + (2.8 + sh - 1.8 * mG) * ((y + 88) / 16);
  const des = (y) => 16.2 + sh - (2.6 + sh - 1.8 * mG) * ((y + 88) / 16);

  const torba = deo(7, `<g transform="rotate(-38 2 -80)">
      <rect x="-21" y="-85" width="46" height="10.4" rx="5.2" fill="${B[7]}" ${obris}/>
      <path d="M-18 -80 H22" stroke="${L_OBRIS}" stroke-opacity=".35" stroke-width=".7"/>
      <path d="M25 -83 h3.6 M25 -77.8 h3.2" stroke="${L_OBRIS}" stroke-width="2.4" stroke-linecap="round"/>
    </g>`);
  const kaisTorbe = deo(7, `<path d="M${lf(15.6 + sh)} -87.6 L-11.4 -62.6" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="2.6"/><path d="M${lf(15.6 + sh)} -87.6 L-11.4 -62.6" stroke="#0c8a50" stroke-width="1.8"/>`);

  // Svaka noga se širi oko svoje sredine; čarapa je deo noge.
  const k = lf(1 + 0.2 * mN);
  const noga = (cx, d, senka, koleno, kvad, carapa) => `<g transform="translate(${cx} 0) scale(${k} 1) translate(${-cx} 0)">
      <path d="${d}" fill="${L_KOZA}" ${obris}/><path d="${senka}" fill="${L_SENKA}"/>
      <path d="${koleno}" stroke="${L_SENKA}" stroke-width=".7" fill="none" stroke-linecap="round"/>
      ${mN > 0.15 ? `<path d="${kvad}" stroke="${L_SENKA}" stroke-width=".6" fill="none" stroke-linecap="round" opacity="${lf(mN)}"/>` : ''}
      <path d="${carapa}" fill="${L_KREDA}" ${obris}/></g>`;
  const nogeIPatike = `
    ${noga(-7.8, 'M-11.8 -44 C-12 -38 -11 -33 -10.6 -29.4 C-10.4 -27 -11.9 -24 -11.7 -20.4 C-11.5 -16 -10.4 -12 -10.3 -7.6 L-6.9 -7.6 C-6.8 -11 -5.6 -15.6 -5.5 -20.4 C-5.4 -24 -5.9 -27 -5.7 -29.4 C-5.2 -33 -2.6 -38 -2 -44 Z',
      'M-6 -26.6 C-6.2 -22 -6.6 -17 -7 -13.4 L-7.4 -13.4 C-7 -18 -7.6 -23 -7.4 -26 Z', 'M-9.6 -30.6 Q-8.2 -29 -6.6 -30.4', 'M-5 -41.4 Q-6.4 -36 -6.4 -31.8', 'M-10.5 -13.6 H-6.6 L-6.8 -7.4 H-10.4 Z')}
    ${noga(9.4, 'M3 -44 C3.4 -38 5.2 -33 5.4 -29.4 C5.8 -27 5.6 -24 6.4 -20.4 C7.2 -16.4 8.6 -12 8.9 -7.6 L12.4 -7.6 C12.2 -11.4 12.6 -16 12.3 -20.4 C12.2 -24 11.2 -27 11 -29.4 C11.6 -33 13.8 -38 13.8 -44 Z',
      'M10.8 -26.6 C11.6 -22 11.8 -17 11.6 -13.4 L11.2 -13.4 C11 -18 10.2 -23 9.8 -26 Z', 'M6.4 -30.6 Q8 -29 9.8 -30.4', 'M6.2 -41.4 Q7.8 -36 7.8 -31.8', 'M8.6 -13.6 H12.5 L12.5 -7.4 H8.8 Z')}
    ${ima(4)
      ? deo(4, patika(-9.1, -1, B[4], L_KREDA, L_KREDA) + patika(11.6, 1, B[4], L_KREDA, L_KREDA))
      : patika(-9.1, -1, '#dfe3df', '#a9b0ab', '') + patika(11.6, 1, '#dfe3df', '#a9b0ab', '')}`;

  const sorc = `<g transform="translate(1 0) scale(${lf(1 + 0.1 * mN)} 1) translate(-1 0)">
    <path d="M-10.8 -60.4 Q1 -58.6 12.6 -60.4 L14.6 -43.6 Q9 -42.4 3.4 -42.6 L1.2 -51 L-0.6 -42.6 Q-6 -42.4 -12 -43.6 Z" fill="var(--okolina, #0d1b33)" ${obris}/>
    <path d="M-10.4 -57.8 Q1 -56.4 12.4 -57.8" stroke="${L_KREDA}" stroke-opacity=".25" stroke-width=".7" fill="none"/>
    <path d="M1.2 -51 L1.1 -56.6 M-9.6 -44.6 L-11 -53" stroke="#fff" stroke-opacity=".12" stroke-width=".8" fill="none"/>
    ${deo(8, `<circle cx="11.2" cy="-53" r="3.5" fill="${B[8]}" ${obris}/><path d="M8.8 -54.8 Q11.2 -52.8 9 -50.6" stroke="#fbfdf0" stroke-width=".7" fill="none"/><path d="M7.2 -51.4 L13.7 -51.4 L14 -46.8 L7.4 -46.8 Z" fill="var(--okolina, #0d1b33)"/><path d="M7.2 -51.4 L13.7 -51.4" stroke="${L_KREDA}" stroke-opacity=".35" stroke-width=".6"/>`)}</g>`;

  const trapez = lf(-91.2 - 1.6 * mL); // jači trapez diže liniju majice uz vrat
  const majica = `
    <path d="M${lf(-15 - sh)} -88 Q-8.4 ${trapez} -3 -90.6 Q1 -88.6 5 -90.6 Q10.4 ${trapez} ${lf(16.2 + sh)} -88 L${lf(13.6 + 1.8 * mG)} -72 L12.6 -59.4 Q1 -57.6 -10.8 -59.4 L${lf(-12.2 - 1.8 * mG)} -72 Z" fill="${L_KREDA}" ${obris}/>
    <path d="M-2.8 -90.6 L1 -86.2 L4.8 -90.6 Z" fill="${L_KOZA}"/>
    <path d="M-3.2 -90.8 L1 -85.8 L5.2 -90.8" stroke="${L_MAJICA_SENKA}" stroke-width="1" fill="none" stroke-linejoin="round"/>
    <path d="M${lf(12.6 + 1.8 * mG)} -72 Q${lf(7 + mG)} -66 12.4 -60 L12.6 -59.4 Q8 -58.6 5 -58.8 Q${lf(9 + mG)} -66 ${lf(12.6 + 1.8 * mG)} -72 Z" fill="${L_MAJICA_SENKA}"/>
    <path d="M-8.6 -70 Q-5.6 -66.6 -6.4 -61.6 M4.4 -76 Q6.2 -71 4.6 -66" stroke="${L_MAJICA_SENKA}" stroke-width=".9" fill="none" stroke-linecap="round"/>
    ${mG > 0.1 ? `<path d="M${lf(-9.4 - sh * 0.45)} -76.4 Q-4.6 ${lf(-72.6 - 0.8 * mG)} 0.1 -74.6 M1.9 -74.6 Q6.6 ${lf(-72.6 - 0.8 * mG)} ${lf(11.4 + sh * 0.45)} -76.4" stroke="${L_MAJICA_SENKA}" stroke-width=".95" fill="none" stroke-linecap="round" opacity="${lf(Math.min(1, mG * 1.3))}"/>` : ''}
    ${deo(3, `<path d="M${lf(lev(-80.6) + 0.1)} -80.6 Q1 -78.6 ${lf(des(-80.6) - 0.1)} -80.6 L${lf(des(-76.6) - 0.1)} -76.6 Q1 -74.6 ${lf(lev(-76.6) + 0.1)} -76.6 Z" fill="${B[3]}"/>`)}
    <path d="M${lf(-15 - sh)} -88 Q${lf(-19.6 - sh - 1.2 * mR)} -86 ${lf(-21.2 - sh - 1.6 * mR)} -79.4 L${lf(-15.2 - sh)} -77.4 L${lf(-13.4 - sh)} -84 Z" fill="${L_KREDA}" ${obris}/>
    <path d="M${lf(16.2 + sh)} -88 Q${lf(20.8 + sh + 1.2 * mR)} -86 ${lf(21.6 + sh + 1.6 * mR)} -79 L${lf(15.8 + sh)} -77.4 L${lf(14.6 + sh)} -84 Z" fill="${L_KREDA}" ${obris}/>
    ${deo(3, `<path d="M${lf(-21.2 - sh - 1.6 * mR)} -79.4 L${lf(-15.2 - sh)} -77.4 M${lf(21.6 + sh + 1.6 * mR)} -79 L${lf(15.8 + sh)} -77.4" stroke="${B[3]}" stroke-width="1.5" stroke-linecap="round"/>`)}`;

  // reket leži na desnom ramenu: drška u pesnici, glava iza ramena
  const reket = `<g transform="translate(-11.8 -76.4) rotate(-27)">
      <path d="M0 4.6 V-6.8" stroke="${L_OBRIS}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M0 4 V-6" stroke="#2b2f38" stroke-width="1.8"/>
      <path d="M-0.4 -6.6 L-3.2 -13.2 M0.4 -6.6 L3.2 -13.2" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-0.4 -6.6 L-3.2 -13.2 M0.4 -6.6 L3.2 -13.2" stroke="${B[0]}" stroke-width="1.6" stroke-linecap="round"/>
      <g transform="translate(0 -21)">
        <path d="${ZICE}" stroke="${L_KREDA}" stroke-opacity=".75" stroke-width=".4"/>
        <ellipse rx="6.6" ry="8.8" fill="none" stroke="${L_OBRIS}" stroke-opacity=".55" stroke-width="2.9"/>
        <ellipse rx="6.6" ry="8.8" fill="none" stroke="${B[0]}" stroke-width="1.9"/>
        <path d="M-5 -5.8 A6.6 8.8 0 0 1 2.8 -8" stroke="#fff" stroke-opacity=".55" stroke-width=".7" fill="none"/>
      </g>
    </g>`;

  const vena = (d) => (mU > 0.6 ? `<path d="${d}" stroke="#a8714f" stroke-width=".45" fill="none" stroke-linecap="round" opacity="${lf((mU - 0.6) * 2)}"/>` : '');
  // Ruka sa reketom je savijena (biceps je ka telu); ruka sa lopticom visi.
  const desnaRuka = `<g transform="translate(${lf(-sh)} 0)">
    ${udM([['M-18.2 -80.4 L-20.8 -70.4', 5.2 + 3.4 * mU], ['M-20.8 -70.4 L-16.6 -73.3', 4.6 + 1.9 * mU], ['M-16.6 -73.3 L-12.4 -76.2', 4.2 + 1.1 * mU]], L_KOZA,
      [misic([-18.2, -80.4], [-20.8, -70.4], 0.6, 1 + 0.9 * mU, 0.8 + 2.2 * mU, 3 + 0.9 * mU)])}
    <path d="M${lf(-19.6 - 0.4 * mU)} -78.6 Q${lf(-21 - 0.9 * mU)} -75 ${lf(-20.4 - 0.9 * mU)} -72" stroke="${L_SENKA}" stroke-width=".8" fill="none" stroke-linecap="round"/>
    ${vena('M-18.6 -72.4 Q-16.4 -73.4 -14.8 -75.2')}
    ${deo(2, `<path d="M-15.6 -73.8 L-13.7 -75.1" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="${lf(7 + 1.2 * mU)}"/><path d="M-15.6 -73.8 L-13.7 -75.1" stroke="${B[2]}" stroke-width="${lf(6 + 1.2 * mU)}"/><path d="M-16.4 -75.6 L-14.6 -72.8" stroke="${L_KREDA}" stroke-width=".8"/>`)}
    ${reket}
    <circle cx="-11.8" cy="-76.2" r="${lf(2.8 + 0.3 * mU)}" fill="${L_KOZA}" ${obris}/>
    <path d="M-13.8 -77.2 h3.6 M-14 -75.6 h3.8" stroke="${L_SENKA}" stroke-width=".6"/></g>`;

  const pehar = `<g>
      <path d="M18.4 -77 H27.6 Q27.8 -69 23 -67.6 Q18.2 -69 18.4 -77 Z" fill="${B[9]}" ${obris}/>
      <path d="M18.6 -75.4 Q15.2 -75.4 15.6 -72.6 Q16.2 -70.4 19 -70.2 M27.4 -75.4 Q30.8 -75.4 30.4 -72.6 Q29.8 -70.4 27 -70.2" stroke="${B[9]}" stroke-width="1.2" fill="none"/>
      <path d="M22.2 -67.8 V-64.6 H23.8 V-67.8 Z M20 -62.6 H26 L25.4 -64.6 H20.6 Z" fill="#c9922a"/>
      <path d="M20.4 -75.6 Q20.6 -71 22.4 -69.2" stroke="#fff" stroke-opacity=".6" stroke-width=".8" fill="none" stroke-linecap="round"/>
    </g>`;
  const loptaURuci = `<g class="lik-lopta"><circle cx="23" cy="-65" r="2.6" fill="${B[8]}" ${obris}/><path d="M21.2 -66.6 Q23 -65 21.3 -63.3" stroke="#fbfdf0" stroke-width=".6" fill="none"/></g>`;
  const levaRuka = `<g transform="translate(${lf(sh)} 0)">
    ${udM([['M17.8 -80.4 L19.8 -70', 5.2 + 3.4 * mU], ['M19.8 -70 L22.6 -61.8', 4.4 + 1.7 * mU]], L_KOZA,
      [misic([17.8, -80.4], [19.8, -70], 0.55, -(0.9 + 0.7 * mU), 0.7 + 1.7 * mU, 3 + 0.8 * mU), misic([17.8, -80.4], [19.8, -70], 0.3, 1 + 0.8 * mU, 0.6 + 1.5 * mU, 2.6 + 0.6 * mU)])}
    <path d="M${lf(20.4 + 0.5 * mU)} -78.4 Q${lf(21.4 + mU)} -75 ${lf(20.8 + mU)} -72" stroke="${L_SENKA}" stroke-width=".8" fill="none" stroke-linecap="round"/>
    ${vena('M20.4 -68.6 Q21.4 -66.2 21.9 -63.8')}
    ${deo(2, `<path d="M21.5 -65 L22.2 -63" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="${lf(7 + 1.2 * mU)}"/><path d="M21.5 -65 L22.2 -63" stroke="${B[2]}" stroke-width="${lf(6 + 1.2 * mU)}"/><path d="M19.4 -63.4 L24.6 -65.2" stroke="${L_KREDA}" stroke-width=".8"/>`)}
    ${ima(9) ? deo(9, pehar) : loptaURuci}
    <ellipse cx="23" cy="-60.6" rx="2.9" ry="2.2" fill="${L_KOZA}" ${obris}/></g>`;

  const vrat = lf(6 + 2.4 * mL);
  // kosa: 0 = tek ošišan, 1 = oko šest nedelja; svaka tačka putanje ide od stare do nove vrednosti
  const kk = lSnaga(kosa);
  const g = (a, b) => lf(a + (b - a) * kk);
  const vis = lf(2.4 * kk * (ima(5) ? 0.15 : 1)); // pod kačketom vrh ne sme da viri iznad njega
  const kosaPut = kk > 0
    ? `M${g(-6.3, -6.2)} ${g(-98.4, -97.6)} C${g(-7.2, -7.9)} ${lf(-104.4 - vis / 2)} ${g(-4, -4.8)} ${lf(-108.8 - vis)} 1.2 ${lf(-108.8 - vis)} C${g(6.6, 7.6)} ${lf(-108.8 - vis)} ${g(8.8, 9.5)} ${lf(-105 - vis / 2)} ${g(7.8, 7.6)} ${g(-98.6, -97.2)} C${g(7.2, 7.1)} ${g(-101.4, -100.4)} ${g(6, 5.8)} ${g(-102.8, -101.8)} 4 ${g(-103.4, -102.1)} C1.6 ${g(-102, -100.9)} -2.2 ${g(-102.4, -101.4)} -4.4 ${g(-103.2, -102.2)} C${g(-5.6, -5.2)} ${g(-101.8, -100.4)} ${g(-6, -5.3)} ${g(-100.2, -98.8)} ${g(-6.3, -6.2)} ${g(-98.4, -97.6)} Z`
    : 'M-6.3 -98.4 C-7.2 -104.4 -4 -108.8 1.2 -108.8 C6.6 -108.8 8.8 -105 7.8 -98.6 C7.2 -101.4 6 -102.8 4 -103.4 C1.6 -102 -2.2 -102.4 -4.4 -103.2 C-5.6 -101.8 -6 -100.2 -6.3 -98.4 Z';
  // kosa iza ušiju i na potiljku viri pored vrata
  const zaUvom = kk > 0 ? `<path d="M-5.2 -100.6 Q${g(-5.6, -6.8)} ${g(-97, -96.6)} ${g(-4.6, -5.8)} ${g(-94, -93.4)} L-3 -93.2 Z M7.2 -100.6 Q${g(7.6, 8.8)} ${g(-97, -96.6)} ${g(6.6, 7.8)} ${g(-94, -93.4)} L5 -93.2 Z" fill="${L_KOSA}"/>` : '';
  // šiške preko trake
  const kt = lf(Math.max(0, kk - 0.3) / 0.7);
  const preko = kk > 0.3 && ima(1) && !ima(5) ? `<path d="M-4.4 -104 Q-3.4 ${lf(-103.4 + 2.6 * kt)} -2 ${lf(-103.6 + 3 * kt)} Q-1.4 ${lf(-103 + 1.4 * kt)} -0.2 -104.1 Q1.2 ${lf(-103.2 + 2.2 * kt)} 2.6 ${lf(-103.6 + 2.8 * kt)} Q3.2 -103 4.4 -104.2 Z" fill="${L_KOSA}"/>` : '';
  const lice = `
    <path d="M${lf(0.4 - vrat / 2)} -94.4 h${vrat} v6.4 h${-vrat} Z" fill="${L_SENKA}"/>
    ${mL > 0.4 ? `<path d="M-1.4 -93.2 L0.1 -89.4 M2.2 -93.2 L0.7 -89.4" stroke="${L_KOZA}" stroke-width=".6" stroke-linecap="round" opacity="${lf(Math.min(1, (mL - 0.4) * 1.6))}"/>` : ''}
    ${zaUvom}<ellipse cx="-5.3" cy="-99.4" rx="1.3" ry="2" fill="${L_SENKA}"/><ellipse cx="7.3" cy="-99.4" rx="1.3" ry="2" fill="${L_SENKA}"/>
    <path d="M1 -107.4 C5.6 -107.4 7.3 -104 7.1 -99.6 C6.9 -95.4 4.4 -92.6 1 -92.6 C-2.4 -92.6 -4.9 -95.4 -5.1 -99.6 C-5.3 -104 -3.6 -107.4 1 -107.4 Z" fill="${L_KOZA}" ${obris}/>
    <path d="${kosaPut}" fill="${L_KOSA}"/>
    <path d="M-2.6 ${lf(-106.6 - vis * 0.8)} Q0 ${lf(-107.6 - vis * 0.8)} 3 ${lf(-106.8 - vis * 0.8)} M-4 ${lf(-104.6 - vis * 0.4)} Q-2 ${lf(-105.8 - vis * 0.4)} 0.6 ${lf(-105.4 - vis * 0.4)}" stroke="#5a4335" stroke-width=".5" fill="none" stroke-linecap="round"/>
    <path d="M-2.6 -101.6 Q-1.4 -102.2 -0.2 -101.7 M2.4 -101.7 Q3.6 -102.2 4.8 -101.6" stroke="${L_KOSA}" stroke-width=".65" fill="none" stroke-linecap="round"/>
    <g class="lik-oci"><ellipse cx="-1.4" cy="-99.7" rx=".7" ry=".9" fill="#1b1410"/><ellipse cx="3.6" cy="-99.7" rx=".7" ry=".9" fill="#1b1410"/></g>
    ${u > 0.15 ? `<path d="M-2.3 -100.7 H-0.5 V-99.8 H-2.3 Z M2.7 -100.7 H4.5 V-99.8 H2.7 Z" fill="${L_KOZA}" opacity="${lf(u)}"/>
      <path d="M-2.4 -98.3 Q-1.4 -97.5 -0.4 -98.3 M2.6 -98.3 Q3.6 -97.5 4.6 -98.3" stroke="#8c6470" stroke-width=".5" fill="none" stroke-linecap="round" opacity="${lf(u)}"/>` : ''}
    <path d="M1.4 -99 Q2.2 -97.2 1.2 -96.7" stroke="${L_SENKA}" stroke-width=".6" fill="none" stroke-linecap="round"/>
    <path d="M0 -94.9 Q1.3 ${lf(-94.4 - 0.5 * u)} 2.6 -94.9" stroke="#8a4d3a" stroke-width=".55" fill="none" stroke-linecap="round"/>`;

  const glava = `${lice}
    ${ima(5) ? '' : deo(1, `<g class="lik-krajevi"><path d="M7.4 -101.8 q4 .4 6.6 3.2 l-1.1 1 q-2.6 -2.2 -5.5 -2.4 z M7.4 -100.8 q3.4 1.4 4.6 4.8 l-1.3 .4 q-1.2 -2.8 -3.6 -3.8 z" fill="#c22a3d"/></g>
      <path d="M-6.5 -102.6 Q1 -105 8 -102.8 L8 -100.2 Q1 -102.4 -6.5 -100.1 Z" fill="${B[1]}" ${obris}/>
      <path d="M-4 -102.6 Q1 -104 5.8 -102.8" stroke="#fff" stroke-opacity=".35" stroke-width=".5" fill="none"/>`)}${preko}
    ${deo(5, `<path d="M-6.8 -100.8 Q-7.6 -110.2 1 -110.4 Q9.4 -110.2 8.8 -100.6 Q1 -102.6 -6.8 -100.8 Z" fill="${B[5]}" ${obris}/>
      <path d="M1 -110.4 Q0 -105 1 -101.8 M-3.6 -108.8 Q-4.6 -105 -4.2 -101.6 M5.6 -108.8 Q6.4 -105 6 -101.4" stroke="#6447d6" stroke-width=".55" fill="none"/>
      <path d="M-6.6 -101.2 Q1.4 -103.4 9.2 -100.8 Q13 -99.6 12.4 -98 Q1.8 -99.8 -6.8 -99.6 Z" fill="#6447d6" ${obris}/>
      <circle cx="1" cy="-110.3" r=".9" fill="#6447d6"/>`)}
    ${deo(6, `<path d="M-4 -100.9 H6.2" stroke="#0d1117" stroke-width=".7"/>
      <path d="M-4.5 -101.2 H1 Q1.1 -97.4 -1.7 -97.3 Q-4.4 -97.4 -4.5 -101.2 Z M1.8 -101.2 H7.3 Q7.3 -97.4 4.5 -97.3 Q1.8 -97.4 1.8 -101.2 Z" fill="${B[6]}" stroke="#0d1117" stroke-width=".7" stroke-linejoin="round"/>
      <path d="M-3 -100.2 l1.4 -.6 M3 -100.2 l1.4 -.6" stroke="#fff" stroke-opacity=".75" stroke-width=".55" stroke-linecap="round"/>`)}`;

  // odsjaj nove opreme prati ruke kad se ramena rašire
  const [ox, oy] = ODSJAJ[novo] || [0, 0];
  const odsjaj = [lf(ox + ([0, 2].includes(novo) ? -sh : novo === 9 ? sh : 0)), oy];

  return `<svg class="lik" viewBox="-60 -115 122 122" role="img" aria-label="Tvoj teniser, nivo ${nivo + 1}" fill="none">${LIK_STIL}
    <path d="M-60 0.6 H62" stroke="${L_KREDA}" stroke-opacity=".55" stroke-width="1.4"/>
    <ellipse cx="1" cy="0.4" rx="${lf(17 + 2 * mR)}" ry="2" fill="#000" fill-opacity=".22"/>
    <g class="lik-stav">
      ${nogeIPatike}${sorc}
      <g class="lik-dah">${torba}${majica}${kaisTorbe}${levaRuka}${desnaRuka}${u ? `<g transform="translate(0 ${lf(1.6 * u)}) rotate(${lf(5 * u)} 1 -93)">${glava}</g>` : glava}</g>
    </g>
    ${novo >= 0 && ima(novo) ? zvezda(odsjaj) : ''}
  </svg>`;
}

// ---------- teren: iz profila ----------
// Likovi za teren na strani Danas gledaju nadesno, stopala su u 0 0, visoki su oko 58.
// Kostur je isti kao kod piktograma pre njih, jer index.html na njemu igra servis: .telo se okreće oko stopala,
// .reket oko ramena (-1, -40), .baca oko (2, -41); loptica u ruci je u (9, -30), vrh izbačaja u (12.5, -64).

const LIK_TEREN_STIL = `<style>
  .lik-bocno .lik-dah { animation: lik-dah 3.6s ease-in-out infinite; }
  .lik-bocno .lik-oci { transform-box: fill-box; transform-origin: center; animation: lik-oci 4.6s infinite; }
  .lik-bocno .lik-krajevi { transform-box: fill-box; transform-origin: 100% 20%; animation: lik-vetar 2.2s ease-in-out infinite; }
  .lik-bocno .stari-glava { transform-box: fill-box; transform-origin: 30% 100%; animation: stari-glava 7s ease-in-out infinite; }
  .lik-bocno .stari-ekran { animation: stari-ekran 2.6s steps(1) infinite; }
  .lik-bocno .stari-sjaj { animation: stari-sjaj 2.6s steps(1) infinite; }
  @keyframes lik-dah { 50% { transform: translateY(-.55px); } }
  @keyframes lik-oci { 0%, 93%, 100% { transform: none; } 95% { transform: scaleY(.1); } }
  @keyframes lik-vetar { 50% { transform: rotate(12deg); } }
  @keyframes stari-glava { 0%, 52%, 100% { transform: none; } 60%, 90% { transform: rotate(8deg); } }
  @keyframes stari-ekran { 0%, 100% { opacity: 1; } 30% { opacity: .72; } 55% { opacity: .9; } 80% { opacity: .66; } }
  @keyframes stari-sjaj { 0%, 100% { opacity: .2; } 30% { opacity: .1; } 55% { opacity: .16; } 80% { opacity: .08; } }
  .lik-bocno .stari-trese { animation: stari-trese .46s steps(2) infinite; }
  .lik-bocno .stari-osvrce { transform-box: fill-box; transform-origin: 30% 100%; animation: stari-osvrce 2.4s ease-in-out infinite; }
  .lik-bocno .stari-znoj { animation: stari-znoj 1.6s ease-in infinite; }
  @keyframes stari-trese { 50% { transform: translateX(.45px); } }
  @keyframes stari-osvrce { 0%, 40%, 100% { transform: none; } 55%, 70% { transform: rotate(-9deg); } 85% { transform: rotate(5deg); } }
  @keyframes stari-znoj { 0% { transform: none; opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(3px); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .lik-bocno * { animation: none !important; } }
</style>`;

// Reket koji visi iz šake (koordinate ruke: rame u 0 0, šaka u -6 13).
const reketBocno = (okvir, drska, zicaOp = 0.7) => `
    <path d="M-5.8 12.6 L-8.6 18.6" stroke="${L_OBRIS}" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M-5.8 12.6 L-8.6 18.6" stroke="${drska}" stroke-width="1.6" stroke-linecap="round"/>
    <g transform="translate(-11.5 25) rotate(25)">
      <path d="${ZICE_MALE}" stroke="${L_KREDA}" stroke-opacity="${zicaOp}" stroke-width=".32"/>
      <ellipse rx="4.6" ry="7" fill="none" stroke="${L_OBRIS}" stroke-opacity=".55" stroke-width="2.3"/>
      <ellipse rx="4.6" ry="7" fill="none" stroke="${okvir}" stroke-width="1.45"/>
      <path d="M-3.4 -4.6 A4.6 7 0 0 1 1.8 -6.7" stroke="#fff" stroke-opacity=".45" stroke-width=".55" fill="none"/>
    </g>`;

// Kratak rukav majice oko ramena (0 0), okrenut za ugao ruke; `sirina` je kod poruba, `duz` dužina ispod ramena.
const rukav = (ugao, sirina, duz, boja, pruga = '') => {
  const [a, b] = [lf(sirina / 2), lf(sirina / 2 + 0.15)];
  return `<g transform="rotate(${lf(ugao)})"><path d="M${-a} ${lf(duz)} L${-b} 0.3 C${-b} -2.5 ${b} -2.5 ${b} 0.3 L${a} ${lf(duz)} Q0 ${lf(duz + 0.5)} ${-a} ${lf(duz)} Z" fill="${boja}" ${obrisT}/>
    ${pruga ? `<path d="M${-a} ${lf(duz - 1)} Q0 ${lf(duz - 0.5)} ${a} ${lf(duz - 1)}" stroke="${pruga}" stroke-width=".75" fill="none"/>` : ''}</g>`;
};

// Patika iz profila, vrh gleda nadesno, peta je 2,5 iza članka (x).
const patikaBocno = (x, gornji, djon, crta) => `<g transform="translate(${lf(x)} 0)">
    <path d="M-2.5 -1.1 L-2.3 -3.9 Q-0.8 -4.7 1.3 -4.4 L2.3 -3.3 Q5.4 -2.9 6.5 -1.4 L6.6 -1.1 Z" fill="${gornji}" ${obrisT}/>
    <path d="M-2.7 -1.3 H6.7 Q6.8 0 5.8 0 H-2.5 Q-2.9 -0.4 -2.7 -1.3 Z" fill="${djon}" ${obrisT}/>
    ${crta ? `<path d="M-1 -2.3 Q1.8 -3.3 4.6 -1.9" stroke="${crta}" stroke-width=".6" fill="none" stroke-linecap="round"/>` : ''}
  </g>`;

// Noge iz profila: dalja (prednja, ka mreži) pa bliža (zadnja). Kvadriceps napred, list pozadi; `dno` je čarapa ili nogavica.
function nogeBocno(m, { bliza, dalja, butina, list, dno, patike: [gornji, djon, crta] }) {
  const t = butina + 1.5 * m, s = list + 0.9 * m;
  const noga = (kuk, koleno, clanak, boja) => {
    const d = Math.hypot(clanak[0] - koleno[0], clanak[1] - koleno[1]);
    const [ux, uy] = [(clanak[0] - koleno[0]) / d, (clanak[1] - koleno[1]) / d];
    return udM([[`M${kuk.join(' ')} L${koleno.join(' ')}`, t], [`M${koleno.join(' ')} L${clanak.join(' ')}`, s]], boja,
      [misic(kuk, koleno, 0.45, 0.7 + 0.6 * m, 1.3 + 0.9 * m, 4), misic(koleno, clanak, 0.32, -(0.8 + 0.5 * m), 1.2 + 0.6 * m, 2.8)], 1) +
      `<path d="M${lf(clanak[0] - ux * 2.2)} ${lf(clanak[1] - uy * 2.2)} L${clanak.join(' ')}" stroke="${dno}" stroke-width="${lf(s + 0.2)}"/>` +
      patikaBocno(clanak[0], gornji, djon, crta);
  };
  return noga([0.4, -24.4], [3.5, -12.8], [6, -2.8], dalja) + noga([-2.8, -24.4], [-5.2, -12.8], [-8.9, -2.8], bliza);
}

// Glava iz profila (gleda nadesno). Stari ja: raščupan, umoran pogled, neobrijan.
function glavaBocno(stari, umor = 0, kosa = 0, kapa = false) {
  const lice = 'M2.4 -57.7 C5.4 -57.8 7.2 -56.2 7.4 -54 L7.6 -53 L8.8 -51.3 Q8.9 -50.7 7.8 -50.5 L7.95 -49.9 Q7.4 -49.5 7.8 -48.9 Q7.7 -47.6 7.2 -47.3 Q6.6 -46.8 5.8 -46.9 C4.6 -47 3.4 -47.3 2.6 -47.9 C1.4 -48.4 -0.4 -49.4 -1.2 -50.8 C-1.9 -52.4 -1.9 -54.8 -0.6 -56.3 C0.2 -57.2 1.2 -57.7 2.4 -57.7 Z';
  // kod Starog ja vrh kose je neravan, kao kad se ne očešlja
  const kk = lSnaga(kosa);
  const g = (a, b) => lf(a + (b - a) * kk);
  const vis = 1.3 * kk * (kapa ? 0.15 : 1);
  const kosaPut = stari
    ? 'M6.9 -56 C6.8 -57 6.2 -57.6 5.6 -58 C5.9 -58.7 5.5 -59.3 4.8 -59.2 C4.4 -59.9 3.4 -60 2.8 -59.4 C2.2 -60 1 -59.9 0.6 -59.2 C-0.2 -59.5 -1.2 -59 -1.3 -58.2 C-2.1 -58 -2.6 -57.1 -2.3 -56.3 C-2.8 -55.4 -2.5 -54.4 -2.1 -53.6 C-2 -51.6 -1.4 -50.4 -0.6 -49.6 C-0.2 -50.8 0.4 -51.6 1 -53 C1.6 -53.8 2.6 -53.4 3.1 -51.2 L3.6 -51.4 C3.6 -53 3.8 -54.2 4.6 -54.8 C5.6 -55.4 6.4 -55.4 6.9 -56 Z'
    : kk > 0
      ? `M${g(6.9, 7.2)} ${g(-56, -55.1)} C${g(6.4, 6.8)} ${lf(-57.6 - vis * 0.6)} ${g(4.6, 4.8)} ${lf(-58.6 - vis)} ${g(2.4, 2.2)} ${lf(-58.5 - vis)} C${g(-0.4, -1.2)} ${lf(-58.4 - vis)} ${g(-2.3, -3.1)} ${lf(-56.6 - vis * 0.5)} ${g(-2.1, -2.9)} ${g(-53.6, -53.2)} C${g(-2, -2.8)} ${g(-51.6, -50.6)} ${g(-1.4, -2.2)} ${g(-50.4, -49.6)} ${g(-0.6, -1.3)} ${g(-49.6, -48.4)} C${g(-0.2, -0.5)} ${g(-50.8, -48.6)} ${g(0.4, 0.2)} ${g(-51.6, -50.4)} ${g(1, 0.9)} ${g(-53, -51.8)} C${g(1.6, 1.5)} ${g(-53.8, -52.3)} ${g(2.6, 2.6)} ${g(-53.4, -52.1)} ${g(3.1, 3.2)} ${g(-51.2, -50.6)} L${g(3.6, 3.7)} ${g(-51.4, -50.8)} C3.6 ${g(-53, -52.5)} ${g(3.8, 3.9)} ${g(-54.2, -53.8)} ${g(4.6, 4.8)} ${g(-54.8, -54.7)} C${g(5.6, 5.8)} ${g(-55.4, -55.6)} ${g(6.4, 6.6)} ${g(-55.4, -55.5)} ${g(6.9, 7.2)} ${g(-56, -55.1)} Z`
      : 'M6.9 -56 C6.4 -57.6 4.6 -58.6 2.4 -58.5 C-0.4 -58.4 -2.3 -56.6 -2.1 -53.6 C-2 -51.6 -1.4 -50.4 -0.6 -49.6 C-0.2 -50.8 0.4 -51.6 1 -53 C1.6 -53.8 2.6 -53.4 3.1 -51.2 L3.6 -51.4 C3.6 -53 3.8 -54.2 4.6 -54.8 C5.6 -55.4 6.4 -55.4 6.9 -56 Z';
  const linija = (d, boja, w, op = 1) => `<path d="${d}" stroke="${boja}" stroke-width="${w}" fill="none" stroke-linecap="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  return `<path d="${lice}" fill="${L_KOZA}" ${obrisT}/>
    ${stari ? '<path d="M7.8 -50.4 L7.95 -49.9 Q7.4 -49.5 7.8 -48.9 Q7.7 -47.6 7.2 -47.3 Q6.6 -46.8 5.8 -46.9 C4.6 -47 3.4 -47.3 2.6 -47.9 L3.2 -49 C4.4 -48.6 5.6 -49.4 6.4 -50.4 Z" fill="#3b2b22" opacity=".2"/>' : ''}
    <ellipse cx="1.9" cy="-51.6" rx="1.05" ry="1.55" fill="${L_KOZA}" ${obrisT}/>
    ${linija('M1.6 -52.5 Q2.4 -51.8 1.8 -50.8', L_SENKA, 0.4)}
    <path d="${kosaPut}" fill="${L_KOSA}"/>
    ${linija('M7.7 -51.1 Q8.1 -50.7 8.5 -50.9', L_SENKA, 0.35)}
    ${stari
      ? `${linija('M5.3 -53.6 Q6.3 -53.8 7.3 -53.5', L_KOSA, 0.55)}
        <g class="lik-oci"><ellipse cx="6.15" cy="-52.45" rx=".45" ry=".38" fill="#1b1410"/></g>
        ${linija('M5.5 -52.85 Q6.2 -53.15 6.85 -52.8', L_SENKA, 0.45)}${linija('M5.6 -51.95 Q6.2 -51.6 6.85 -51.9', L_SENKA, 0.32, 0.8)}
        ${linija('M6.9 -49.25 Q7.3 -49.45 7.75 -49.25', '#8a4d3a', 0.42)}`
      : `${linija('M5.3 -54 Q6.3 -54.5 7.3 -54.1', L_KOSA, 0.55)}
        <g class="lik-oci"><ellipse cx="6.1" cy="-52.7" rx=".5" ry=".62" fill="#1b1410"/></g>
        ${umor > 0.15 ? `<path d="M5.55 -53.4 H6.7 V-52.8 H5.55 Z" fill="${L_KOZA}" opacity="${lf(umor)}"/>${linija('M5.6 -51.95 Q6.2 -51.6 6.85 -51.9', '#8c6470', 0.32, lf(umor))}` : ''}
        ${linija('M6.85 -49.55 Q7.3 -49.3 7.75 -49.45', '#8a4d3a', 0.42)}`}`;
}

const trofejBocno = (zlato) => `<g transform="translate(-17 0)">
    <path d="M-3 -9.4 H3 Q3.1 -5 0 -4.2 Q-3.1 -5 -3 -9.4 Z" fill="${zlato}" ${obrisT}/>
    <path d="M-2.9 -8.6 Q-5 -8.6 -4.6 -7 Q-4.2 -5.8 -2.4 -5.8 M2.9 -8.6 Q5 -8.6 4.6 -7 Q4.2 -5.8 2.4 -5.8" stroke="${zlato}" stroke-width=".8" fill="none"/>
    <path d="M-.5 -4.3 V-1.8 H.5 V-4.3 Z M-2.2 0 H2.2 L1.7 -1.8 H-1.7 Z" fill="#c9922a"/>
    <path d="M-1.6 -8.6 Q-1.5 -6 -.4 -4.9" stroke="#fff" stroke-opacity=".6" stroke-width=".5" fill="none" stroke-linecap="round"/>
  </g>`;

// Tvoj teniser na terenu: ista oprema i isti mišići kao u Karijeri, samo iz profila.
function teniserBocno(nivo, { misici = nivo / 9, umor = 0, kosa = 0 } = {}) {
  const { grudi: mG, ledja: mL, ruke: mU, noge: mN } = lDelovi(misici);
  const u = lSnaga(umor);
  const ima = (i) => nivo >= i;
  const B = BOJE_OPREME;
  const pr = 1.6 * mG, le = 1.35 * mL; // grudi napred, leđa (latovi) nazad

  const noge = nogeBocno(mN, { bliza: L_KOZA, dalja: L_KOZA_DALJE, butina: 4.9, list: 3.7, dno: L_KREDA,
    patike: ima(4) ? [B[4], L_KREDA, L_KREDA] : ['#dfe3df', '#a9b0ab', ''] });

  const sorc = `<g transform="translate(-1 0) scale(${lf(1 + 0.12 * mN)} 1) translate(1 0)">
      <path d="M-5.3 -27.6 L4.9 -27.6 C5.6 -25 6.1 -22.4 5.7 -19 L0.4 -18.2 L-0.6 -20.6 L-1.8 -18.2 L-7.6 -18.9 C-7.4 -22 -6.6 -25.2 -5.3 -27.6 Z" fill="var(--okolina, #0d1b33)" ${obrisT}/>
      <path d="M-5 -26.5 H4.9" stroke="${L_KREDA}" stroke-opacity=".22" stroke-width=".5"/>
    </g>
    ${ima(8) ? `<circle cx="-6" cy="-22.6" r="1.6" fill="${B[8]}" ${obrisT}/><path d="M-6.9 -23.5 Q-6 -22.6 -6.8 -21.6" stroke="#fbfdf0" stroke-width=".4" fill="none"/>
      <path d="M-7.6 -21.3 Q-6 -20.5 -4.4 -21.3" stroke="var(--okolina, #0d1b33)" stroke-width="1.1" fill="none"/>` : ''}`;

  const torba = ima(7) ? `<g transform="rotate(-64 -6 -35.5)">
      <rect x="-17.2" y="-38.5" width="22.4" height="6" rx="3" fill="${B[7]}" ${obrisT}/>
      <path d="M-14.6 -35.5 H2.6" stroke="${L_OBRIS}" stroke-opacity=".3" stroke-width=".5"/>
      <path d="M5.1 -37.2 h1.3 M5.1 -33.8 h1.1" stroke="${L_OBRIS}" stroke-width="1.2" stroke-linecap="round"/>
    </g>` : '';

  const znojnica = (d, w) => `<path d="${d}" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="${lf(w + 2.2)}"/><path d="${d}" stroke="${B[2]}" stroke-width="${lf(w + 1.2)}"/>`;
  const daljaRuka = `<g transform="translate(2 -41)"><g class="baca">
      ${udM([['M0.2 0.6 L1.4 6.2', 3.4 + 1.7 * mU], ['M1.4 6.2 L4.3 8.9', 3.1 + mU], ['M4.3 8.9 L6.4 10.6', 2.7 + 0.6 * mU]], L_KOZA_DALJE,
        [misic([0.2, 0.6], [1.4, 6.2], 0.5, 0.8 + 0.7 * mU, 0.9 + mU, 2.2 + 0.5 * mU)], 1)}
      ${ima(2) ? znojnica('M5.2 9.75 L6.15 10.5', 2.7 + 0.6 * mU) : ''}
      <circle cx="6.95" cy="11.05" r="${lf(1.6 + 0.2 * mU)}" fill="${L_KOZA_DALJE}" ${obrisT}/>
      ${rukav(-12.1, 4.7 + 1.7 * mU, 3.7 + 0.4 * mU, L_MAJICA_SENKA, ima(3) ? B[3] : '')}
    </g></g>`;

  const majica = `<path d="M2.8 -44.4 C${lf(5.1 + 0.6 * mG)} -43.7 ${lf(6.4 + pr)} -41.4 ${lf(6.3 + pr)} -38.3 C${lf(6.2 + pr)} -36 ${lf(5 + 0.8 * mG)} -34.4 4.75 -32 C4.55 -30 4.75 -28 4.95 -25.4 Q-0.2 -24.4 -5.35 -25.6 C-4.95 -28.4 -4.55 -30.8 ${lf(-4.75 - 0.9 * mL)} -33.8 C${lf(-5.4 - le)} -37.4 ${lf(-4.8 - le)} -42 -0.9 -44.8 C0.3 -45.4 1.8 -45.1 2.8 -44.4 Z" fill="${L_KREDA}" ${obrisT}/>
    <path d="M${lf(-4 - le)} -40.2 C${lf(-4.5 - le)} -36.8 -3.9 -31.2 -4.2 -26.4" stroke="${L_MAJICA_SENKA}" stroke-width="1" fill="none" stroke-linecap="round"/>
    <path d="M3.3 -35 Q${lf(4.9 + 0.9 * mG)} -34.1 ${lf(5.6 + 1.2 * mG)} -35.4" stroke="${L_MAJICA_SENKA}" stroke-width=".7" fill="none" stroke-linecap="round" opacity="${lf(0.3 + 0.7 * mG)}"/>
    <path d="M-1.6 -30.2 Q0.8 -29.4 3.4 -30.4" stroke="${L_MAJICA_SENKA}" stroke-width=".55" fill="none" stroke-linecap="round"/>
    <path d="M-0.7 -44.7 Q1.1 -43.7 2.9 -44.35" stroke="${L_MAJICA_SENKA}" stroke-width=".9" fill="none" stroke-linecap="round"/>
    ${ima(3) ? `<path d="M${lf(-4.95 - 0.95 * le)} -38.4 L${lf(6.2 + pr)} -38.4 L${lf(6.15 + pr)} -36.2 L${lf(-4.95 - 0.95 * le)} -36.2 Z" fill="${B[3]}"/>` : ''}
    ${ima(7) ? `<path d="M1.4 -44.8 C2.6 -40 3.8 -34.6 4.85 -28.6" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="1.8" fill="none"/><path d="M1.4 -44.8 C2.6 -40 3.8 -34.6 4.85 -28.6" stroke="#0c8a50" stroke-width="1.2" fill="none"/>` : ''}`;

  const traka = `<g class="lik-krajevi"><path d="M-1.7 -54.2 Q-4.2 -54 -6 -52 L-5.2 -51.3 Q-3.6 -52.9 -1.6 -53.2 Z M-1.6 -53.4 Q-3.6 -52.4 -4.4 -50 L-3.4 -49.7 Q-2.8 -51.6 -1.4 -52.6 Z" fill="#c22a3d"/></g>
    <path d="M-2 -54.6 C0.4 -56.2 4.6 -56.6 7.25 -55.7 L7.45 -54.2 C4.6 -55.1 0.6 -54.7 -1.85 -53 Z" fill="${B[1]}" ${obrisT}/>
    <path d="M0 -55.3 Q3.6 -56 6.4 -55.4" stroke="#fff" stroke-opacity=".35" stroke-width=".4" fill="none"/>`;
  const kacket = `<path d="M-2.3 -53.4 C-2.7 -57.8 0 -60 3 -59.9 C5.9 -59.8 7.7 -58 7.55 -55.3 Q3 -56.1 -2.3 -53.4 Z" fill="${B[5]}" ${obrisT}/>
    <path d="M3 -59.9 Q2.2 -57.2 2.5 -55.8 M0 -59.2 Q-0.9 -56.6 -0.5 -54.7" stroke="#6447d6" stroke-width=".4" fill="none"/>
    <path d="M7.3 -55.6 Q10.2 -55.9 12.1 -54.7 Q11.7 -54 9.8 -54.1 Q8.2 -54.2 6.9 -54.35 Z" fill="#6447d6" ${obrisT}/>
    <circle cx="3" cy="-59.9" r=".55" fill="#6447d6"/>`;
  const naocare = `<path d="M5.15 -53.5 L2.3 -52.7" stroke="#0d1117" stroke-width=".55" stroke-linecap="round"/>
    <path d="M5.1 -53.55 H8.05 Q8.05 -51.7 6.7 -51.6 Q5.25 -51.7 5.1 -53.55 Z" fill="${B[6]}" stroke="#0d1117" stroke-width=".45" stroke-linejoin="round"/>
    <path d="M5.8 -53.05 l.9 -.3" stroke="#fff" stroke-opacity=".75" stroke-width=".4" stroke-linecap="round"/>`;
  const kt = lf(Math.max(0, lSnaga(kosa) - 0.3) / 0.7); // šiške preko trake
  const preko = kt > 0 && ima(1) && !ima(5) ? `<path d="M3.2 -56.8 Q4.4 ${lf(-56.2 + 1.4 * kt)} 5.6 ${lf(-56.3 + 1.7 * kt)} Q6.4 ${lf(-55.9 + 0.8 * kt)} 7 -56.3 Q5 -57.2 3.2 -56.8 Z" fill="${L_KOSA}"/>` : '';
  const glava = `<path d="M0.1 -48.8 C-0.3 -47 ${lf(-0.8 - 0.9 * mL)} -45.4 ${lf(-1 - 0.9 * mL)} -44.2 L${lf(3.1 + 0.3 * mL)} -44 C2.9 -45.3 3 -46.6 3.4 -47.8 Z" fill="${L_KOZA}" ${obrisT}/>
    <path d="M3.1 -47.6 Q2.8 -46.4 3 -45.2" stroke="${L_SENKA}" stroke-width=".5" fill="none" stroke-linecap="round"/>
    <g transform="rotate(${lf(10 * u)} 1.5 -47)">${glavaBocno(false, u, kosa, ima(5))}${ima(5) ? kacket : ima(1) ? traka : ''}${preko}${ima(6) ? naocare : ''}</g>`;

  const blizaRuka = `<g transform="translate(-1 -40)"><g class="reket">
      ${reketBocno(B[0], '#2b2f38')}
      ${udM([['M0 0.4 L-2.7 5.9', 3.7 + 1.9 * mU], ['M-2.7 5.9 L-4.1 8.8', 3.3 + 1.1 * mU], ['M-4.1 8.8 L-5.4 11.6', 2.8 + 0.6 * mU]], L_KOZA,
        [misic([0, 0.4], [-2.7, 5.9], 0.5, 0.8 + 0.7 * mU, 0.9 + mU, 2.3 + 0.5 * mU), misic([0, 0.4], [-2.7, 5.9], 0.55, -(0.7 + 0.5 * mU), 0.8 + 0.9 * mU, 2.1 + 0.4 * mU)], 1)}
      ${mU > 0.6 ? `<path d="M-3.3 7.4 Q-4.3 9.3 -4.8 10.6" stroke="#a8714f" stroke-width=".3" fill="none" stroke-linecap="round" opacity="${lf((mU - 0.6) * 2.2)}"/>` : ''}
      ${rukav(24.8, 5.2 + 1.9 * mU, 3.9 + 0.4 * mU, L_KREDA, ima(3) ? B[3] : '')}
      ${ima(2) ? znojnica('M-4.65 10.15 L-5.2 11.35', 2.8 + 0.6 * mU) : ''}
      <circle cx="-5.85" cy="12.55" r="${lf(1.65 + 0.2 * mU)}" fill="${L_KOZA}" ${obrisT}/>
      <path d="M-6.9 12.2 Q-6.2 13.2 -5 13.4" stroke="${L_SENKA}" stroke-width=".35" fill="none" stroke-linecap="round"/>
    </g></g>`;

  // Glava pre dalje ruke: podignuta ruka za izbačaj se vidi ispred glave, a spuštena ostaje iza trupa.
  return `<g class="telo lik-bocno">${noge}${sorc}<g class="lik-dah"><g transform="rotate(${lf(7 * u)} 0 -25)">${torba}${glava}${daljaRuka}${majica}${blizaRuka}</g></g></g>${ima(9) ? trofejBocno(B[9]) : ''}`;
}

// Stari ja na terenu: ti od pre, pogrbljen, u dukserici, sa telefonom u džepu.
// stanje (raspolozenjeStarog u logika.js): miran; nervozan kad ti vodiš (grize nokte, znoji se, telefon ugašen);
// zavaljen kad on vodi (sedi na stolici sa telefonom). Za poen uvek stane miran, jer servis igra na kosturu .telo/.reket/.baca.
function stariJaBocno(stanje = 'miran') {
  if (stanje === 'zavaljen') return stariJaZavaljen();
  const nervozan = stanje === 'nervozan';
  const SIVA = '#80868f', TAMNA = '#6a7079', REB = '#646a73';
  const noge = nogeBocno(0, { bliza: '#30374a', dalja: '#282e3e', butina: 6.2, list: 5.4, dno: '#1f2433', patike: ['#bdb7aa', '#77716a', '#9a958b'] });

  const daljaRuka = nervozan // šaka na ustima: grize nokte
    ? `<g transform="translate(2 -41)"><g class="baca">
      ${udM([['M0.2 0.6 L4.4 4.4', 4.5], ['M4.4 4.4 L5.4 -4.6', 3.9]], '#727881', [], 1)}
      <path d="M5.3 -3.6 L5.4 -4.8" stroke="#5c626b" stroke-width="3.3"/>
      <circle cx="5.5" cy="-6" r="1.6" fill="${L_KOZA_DALJE}" ${obrisT}/>
    </g></g>`
    : `<g transform="translate(2 -41)"><g class="baca">
      ${udM([['M0.2 0.6 L1.4 6.2', 4.5], ['M1.4 6.2 L5.6 9.9', 3.9]], '#727881', [], 1)}
      <path d="M5.1 9.5 L6.05 10.3" stroke="#5c626b" stroke-width="3.3"/>
      <circle cx="6.95" cy="11.05" r="1.6" fill="${L_KOZA_DALJE}" ${obrisT}/>
    </g></g>`;

  const dukser = `<path d="M2.4 -44.6 C4.3 -43.6 4.9 -41.4 4.9 -38.8 C4.9 -36 5.7 -33.6 6 -30.4 C6.2 -27.6 5.6 -24.2 5.2 -21.6 Q-0.2 -20.4 -5.7 -21.8 C-5.3 -25.2 -5 -28.4 -5.1 -31.4 C-5.2 -35.2 -5.6 -39.6 -4 -42.6 C-3 -44.4 -1.4 -45.2 0.2 -45.2 C1 -45.2 1.8 -45 2.4 -44.6 Z" fill="${SIVA}" ${obrisT}/>
    <path d="M-4.4 -40.6 C-4.8 -36 -4.2 -29 -4.8 -24.4" stroke="${TAMNA}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M-2 -33.4 Q0 -32.6 1.8 -33.6 M-3.4 -27.6 Q-1.6 -26.8 0 -27.4" stroke="${TAMNA}" stroke-width=".5" fill="none" stroke-linecap="round"/>
    <path d="M-5.65 -23.4 Q-0.2 -22.2 5.45 -23.3 L5.2 -21.6 Q-0.2 -20.4 -5.7 -21.8 Z" fill="${REB}"/>
    ${nervozan ? '' : '<circle class="stari-sjaj" cx="3.6" cy="-34.4" r="2.8" fill="#8fc8ff" opacity=".2"/>'}
    <g transform="rotate(-12 3.4 -32.6)"><rect x="2.35" y="-35.2" width="2.1" height="3.9" rx=".45" fill="#14171d"/>${nervozan ? '' : '<rect class="stari-ekran" x="2.6" y="-34.9" width="1.6" height="3.1" rx=".3" fill="#8fc8ff"/>'}</g>
    <path d="M0.3 -31.6 Q3.4 -32.3 5.95 -31.2 L5.7 -24.6 Q2.8 -24 0.1 -24.6 Z" fill="#787e87" ${obrisT}/>
    <path d="M0.3 -31.6 Q3.4 -32.3 5.95 -31.2" stroke="${TAMNA}" stroke-width=".6" fill="none"/>
    <path d="M2.5 -44.3 L3 -39.8 M3.3 -44.1 L3.9 -40.1" stroke="#d9d6cf" stroke-width=".42" stroke-linecap="round"/>
    <path d="M2.95 -40.2 L3.05 -39.2 M3.85 -40.5 L3.95 -39.5" stroke="#b9b5ad" stroke-width=".6" stroke-linecap="round"/>`;

  // kapuljača leži iza vrata; glava je pognuta napred, kao nad telefonom
  const glava = `<path d="M-3.4 -42.4 C-6.4 -43 -6.8 -47.4 -3.9 -48.7 C-1.9 -49.5 0.3 -48.3 0.7 -45.7 C-0.5 -44.1 -1.9 -42.9 -3.4 -42.4 Z" fill="#757b84" ${obrisT}/>
    <path d="M-4.8 -46.9 Q-3.1 -45.3 -1 -46.3" stroke="#5d636c" stroke-width=".5" fill="none" stroke-linecap="round"/>
    <path d="M0.6 -48.6 C0.2 -47 -0.3 -45.6 -0.5 -44.6 L2.6 -44.4 C3 -45.3 3.5 -46.1 4 -46.9 Z" fill="${L_KOZA}" ${obrisT}/>
    <g class="${nervozan ? 'stari-osvrce' : 'stari-glava'}"><g transform="translate(0.8 1) rotate(8 1.6 -46.5)">${glavaBocno(true)}
      ${nervozan ? '<g class="stari-znoj"><path d="M0.4 -55.6 q.55 .95 0 1.4 q-.55 -.45 0 -1.4z M-1.2 -52.6 q.45 .8 0 1.15 q-.45 -.35 0 -1.15z" fill="#a9dcff"/></g>' : ''}</g></g>`;

  const blizaRuka = `<g transform="translate(-1 -40)"><g class="reket">
      ${reketBocno('#8d939b', '#3a3f48', 0.45)}
      ${udM([['M0 0.4 L-2.7 5.9', 4.7], ['M-2.7 5.9 L-4.9 10.6', 4.1]], SIVA, [], 1)}
      <path d="M-0.4 1.6 Q-1.6 4.6 -3.4 7.6 M-2.2 5.6 Q-2.9 6.6 -3.9 6.6" stroke="${TAMNA}" stroke-width=".55" fill="none" stroke-linecap="round"/>
      <path d="M-4.6 10 L-5.15 11.25" stroke="${REB}" stroke-width="3.5"/>
      <circle cx="-5.85" cy="12.55" r="1.65" fill="${L_KOZA}" ${obrisT}/>
      <path d="M-6.9 12.2 Q-6.2 13.2 -5 13.4" stroke="${L_SENKA}" stroke-width=".35" fill="none" stroke-linecap="round"/>
    </g></g>`;

  return `<g class="telo lik-bocno"><g class="${nervozan ? 'stari-trese' : ''}">${noge}<g class="lik-dah">${glava}${daljaRuka}${dukser}${blizaRuka}</g></g></g>`;
}

// On vodi: zavalio se na stolici pored terena, noge ispružene, telefon pred licem, reket na zemlji.
function stariJaZavaljen() {
  const SIVA = '#80868f', TAMNA = '#6a7079';
  const linije = (d, boja, w) => `<path d="${d}" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="${w + 0.9}" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${boja}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const stolica = linije('M-12.8 -12.6 H2.6 M-12 -12.6 L-16.4 -31 M-11.2 -12.6 L-3.6 0 M1.6 -12.6 L-6.4 0', '#c4c9cf', 1.3);
  const patika = (x, y, ugao) => `<g transform="translate(0 ${y}) rotate(${ugao} ${x} 0)">${patikaBocno(x, '#bdb7aa', '#77716a', '#9a958b')}</g>`;
  const noge = udM([['M-5.6 -14.4 L4.2 -17.2', 6], ['M4.2 -17.2 L14.6 -6.2', 5]], '#282e3e', [], 1) + patika(14.6, -4.2, -38)
    + udM([['M-6.4 -13.6 L5 -15.4', 6.2], ['M5 -15.4 L13.2 -3.6', 5.2]], '#30374a', [], 1) + patika(13.2, -1.6, -32);
  const reket = `<g transform="translate(-19.6 -4.6) rotate(-78)"><path d="${ZICE_MALE}" stroke="${L_KREDA}" stroke-opacity=".4" stroke-width=".32"/>
      <ellipse rx="4.6" ry="7" fill="none" stroke="${L_OBRIS}" stroke-opacity=".55" stroke-width="2.3"/><ellipse rx="4.6" ry="7" fill="none" stroke="#8d939b" stroke-width="1.45"/>
      ${linije('M0 7 V13', '#3a3f48', 1.6)}</g>`;
  const daljaRuka = udM([['M-9.4 -29.6 L-3.6 -23.4', 4.5], ['M-3.6 -23.4 L0.4 -31', 3.9]], '#727881', [], 1);
  const trup = `<path d="M-10 -10.8 C-4.6 -10.2 -1.6 -11.4 -0.8 -14.2 C-1.6 -20 -3.4 -26.2 -5.4 -30.8 C-7.8 -33.6 -12.6 -33.8 -14.6 -31.2 C-15.8 -26 -13.6 -18 -10 -10.8 Z" fill="${SIVA}" ${obrisT}/>
    <path d="M-12.4 -27.4 C-11.6 -22 -10.4 -16.6 -8.6 -12.4" stroke="${TAMNA}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    <path d="M-13.6 -31.6 C-16.4 -33 -16 -37 -13 -37.4 C-11.2 -37.6 -10 -36 -10.4 -33.8 Z" fill="#757b84" ${obrisT}/>`;
  const glava = `<path d="M-10.4 -36.2 C-10.6 -34.6 -10.8 -33.4 -11.2 -32.4 L-8 -32.2 C-7.8 -33.4 -7.6 -34.4 -7.2 -35.4 Z" fill="${L_KOZA}" ${obrisT}/>
    <g class="stari-glava"><g transform="translate(-11.4 11.6) rotate(-4 1.6 -46.5)">${glavaBocno(true)}</g></g>`;
  const blizaRuka = `${udM([['M-10.6 -29.2 L-5.2 -21.8', 4.7], ['M-5.2 -21.8 L-0.6 -29.8', 4.1]], SIVA, [], 1)}
    <circle class="stari-sjaj" cx="-2.6" cy="-33.6" r="3.4" fill="#8fc8ff" opacity=".2"/>
    <g transform="rotate(-75 0.2 -31.6)"><rect x="-0.85" y="-33.55" width="2.1" height="3.9" rx=".45" fill="#14171d"/><rect class="stari-ekran" x="-0.6" y="-33.25" width="1.6" height="3.1" rx=".3" fill="#8fc8ff"/></g>
    <circle cx="0" cy="-30.4" r="1.65" fill="${L_KOZA}" ${obrisT}/>`;
  return `<g class="telo lik-bocno">${stolica}${reket}${noge}<g class="lik-dah">${daljaRuka}${trup}${glava}${blizaRuka}</g></g>`;
}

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

if (typeof module !== 'undefined') module.exports = { lik, predmet, BOJE_OPREME, teniserBocno, stariJaBocno, LIK_TEREN_STIL, lDelovi };
