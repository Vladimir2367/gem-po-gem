'use strict';
// Tvoj teniser u Karijeri: crtež spreda, živ (diše, prebacuje težinu, žmirne, baca lopticu).
// Oprema stiže sa nivoima kao u NIVOI (logika.js) i svaka ima svoju boju, da se nov nivo vidi na prvi pogled.
// Ništa ne liči na stvarnu osobu. Pokreti: samo transform i opacity, a uz „smanji pokrete“ sve stoji.

// reket, traka, znojnica, pruga, patike, kačket, naočare, torba, loptica, pehar
const BOJE_OPREME = ['#ff6a3d', '#ef3b4f', '#2ec4b6', '#3d7bfd', '#ff74b8', '#8f6bff', '#22324d', '#12b76a', '#d9f04a', '#e8b23a'];

const L_KOZA = '#d29b74', L_SENKA = '#b07c58', L_KOSA = '#2a1d16', L_KREDA = '#f4f6f2', L_MAJICA_SENKA = '#d3d9d4', L_OBRIS = '#0b1220';

// Ud (ruka, noga) od debelih linija sa tamnom ivicom: prvo sve ivice, pa boja, da zglob nema šav.
const ud = (delovi, boja) =>
  delovi.map(([d, w]) => `<path d="${d}" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="${w + 1.3}" stroke-linecap="round"/>`).join('') +
  delovi.map(([d, w]) => `<path d="${d}" stroke="${boja}" stroke-width="${w}" stroke-linecap="round"/>`).join('');
const obris = `stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width=".65" stroke-linejoin="round"`;

// Glava reketa sa žicama (koordinate glave, pre okretanja): elipsa rx × ry, žice samo unutar nje.
function zice(rx, ry, korak) {
  let d = '';
  for (let x = -rx + korak; x < rx - 0.3; x += korak) { const h = ry * Math.sqrt(1 - (x * x) / (rx * rx)); d += `M${x.toFixed(2)} ${(-h).toFixed(2)}V${h.toFixed(2)}`; }
  for (let y = -ry + korak; y < ry - 0.3; y += korak) { const w = rx * Math.sqrt(1 - (y * y) / (ry * ry)); d += `M${(-w).toFixed(2)} ${y.toFixed(2)}H${w.toFixed(2)}`; }
  return d;
}
const ZICE = zice(6.6, 8.8, 1.6);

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

// nivo: indeks u NIVOI; novo: indeks opreme koja je upravo stigla (dobija odsjaj).
function lik(nivo, { novo = -1 } = {}) {
  const ima = (i) => nivo >= i;
  const B = BOJE_OPREME;
  const deo = (i, html) => (ima(i) ? `<g${i === novo ? ' class="lik-novo"' : ''}>${html}</g>` : '');

  const torba = deo(7, `<g transform="rotate(-38 2 -80)">
      <rect x="-21" y="-85" width="46" height="10.4" rx="5.2" fill="${B[7]}" ${obris}/>
      <path d="M-18 -80 H22" stroke="${L_OBRIS}" stroke-opacity=".35" stroke-width=".7"/>
      <path d="M25 -83 h3.6 M25 -77.8 h3.2" stroke="${L_OBRIS}" stroke-width="2.4" stroke-linecap="round"/>
    </g>`);
  const kaisTorbe = deo(7, `<path d="M15.6 -87.6 L-11.4 -62.6" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="2.6"/><path d="M15.6 -87.6 L-11.4 -62.6" stroke="#0c8a50" stroke-width="1.8"/>`);

  const nogeIPatike = `
    <path d="M-11.8 -44 C-12 -38 -11 -33 -10.6 -29.4 C-10.4 -27 -11.9 -24 -11.7 -20.4 C-11.5 -16 -10.4 -12 -10.3 -7.6 L-6.9 -7.6 C-6.8 -11 -5.6 -15.6 -5.5 -20.4 C-5.4 -24 -5.9 -27 -5.7 -29.4 C-5.2 -33 -2.6 -38 -2 -44 Z" fill="${L_KOZA}" ${obris}/>
    <path d="M3 -44 C3.4 -38 5.2 -33 5.4 -29.4 C5.8 -27 5.6 -24 6.4 -20.4 C7.2 -16.4 8.6 -12 8.9 -7.6 L12.4 -7.6 C12.2 -11.4 12.6 -16 12.3 -20.4 C12.2 -24 11.2 -27 11 -29.4 C11.6 -33 13.8 -38 13.8 -44 Z" fill="${L_KOZA}" ${obris}/>
    <path d="M-6 -26.6 C-6.2 -22 -6.6 -17 -7 -13.4 L-7.4 -13.4 C-7 -18 -7.6 -23 -7.4 -26 Z M10.8 -26.6 C11.6 -22 11.8 -17 11.6 -13.4 L11.2 -13.4 C11 -18 10.2 -23 9.8 -26 Z" fill="${L_SENKA}"/>
    <path d="M-9.6 -30.6 Q-8.2 -29 -6.6 -30.4 M6.4 -30.6 Q8 -29 9.8 -30.4" stroke="${L_SENKA}" stroke-width=".7" fill="none" stroke-linecap="round"/>
    <path d="M-10.5 -13.6 H-6.6 L-6.8 -7.4 H-10.4 Z M8.6 -13.6 H12.5 L12.5 -7.4 H8.8 Z" fill="${L_KREDA}" ${obris}/>
    ${ima(4)
      ? deo(4, patika(-9.1, -1, B[4], L_KREDA, L_KREDA) + patika(11.6, 1, B[4], L_KREDA, L_KREDA))
      : patika(-9.1, -1, '#dfe3df', '#a9b0ab', '') + patika(11.6, 1, '#dfe3df', '#a9b0ab', '')}`;

  const sorc = `<path d="M-10.8 -60.4 Q1 -58.6 12.6 -60.4 L14.6 -43.6 Q9 -42.4 3.4 -42.6 L1.2 -51 L-0.6 -42.6 Q-6 -42.4 -12 -43.6 Z" fill="var(--okolina, #0d1b33)" ${obris}/>
    <path d="M-10.4 -57.8 Q1 -56.4 12.4 -57.8" stroke="${L_KREDA}" stroke-opacity=".25" stroke-width=".7" fill="none"/>
    <path d="M1.2 -51 L1.1 -56.6 M-9.6 -44.6 L-11 -53" stroke="#fff" stroke-opacity=".12" stroke-width=".8" fill="none"/>
    ${deo(8, `<circle cx="11.2" cy="-53" r="3.5" fill="${B[8]}" ${obris}/><path d="M8.8 -54.8 Q11.2 -52.8 9 -50.6" stroke="#fbfdf0" stroke-width=".7" fill="none"/><path d="M7.2 -51.4 L15.2 -51.4 L15.4 -46.8 L7.4 -46.8 Z" fill="var(--okolina, #0d1b33)"/><path d="M7.2 -51.4 L15.2 -51.4" stroke="${L_KREDA}" stroke-opacity=".35" stroke-width=".6"/>`)}`;

  const majica = `
    <path d="M-15 -88 Q-8.4 -91.2 -3 -90.6 Q1 -88.6 5 -90.6 Q10.4 -91.2 16.2 -88 L13.6 -72 L12.6 -59.4 Q1 -57.6 -10.8 -59.4 L-12.2 -72 Z" fill="${L_KREDA}" ${obris}/>
    <path d="M-2.8 -90.6 L1 -86.2 L4.8 -90.6 Z" fill="${L_KOZA}"/>
    <path d="M-3.2 -90.8 L1 -85.8 L5.2 -90.8" stroke="${L_MAJICA_SENKA}" stroke-width="1" fill="none" stroke-linejoin="round"/>
    <path d="M12.6 -72 Q7 -66 12.4 -60 L12.6 -59.4 Q8 -58.6 5 -58.8 Q9 -66 12.6 -72 Z" fill="${L_MAJICA_SENKA}"/>
    <path d="M-8.6 -70 Q-5.6 -66.6 -6.4 -61.6 M4.4 -76 Q6.2 -71 4.6 -66" stroke="${L_MAJICA_SENKA}" stroke-width=".9" fill="none" stroke-linecap="round"/>
    ${deo(3, `<path d="M-13.5 -80.6 Q1 -78.6 14.9 -80.6 L14.5 -76.6 Q1 -74.6 -13.1 -76.6 Z" fill="${B[3]}"/>`)}
    <path d="M-15 -88 Q-19.6 -86 -21.2 -79.4 L-15.2 -77.4 L-13.4 -84 Z" fill="${L_KREDA}" ${obris}/>
    <path d="M16.2 -88 Q20.8 -86 21.6 -79 L15.8 -77.4 L14.6 -84 Z" fill="${L_KREDA}" ${obris}/>
    ${deo(3, `<path d="M-21.2 -79.4 L-15.2 -77.4 M21.6 -79 L15.8 -77.4" stroke="${B[3]}" stroke-width="1.5" stroke-linecap="round"/>`)}`;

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

  const desnaRuka = `${ud([['M-18.2 -80.4 L-20.8 -70.4', 5.2], ['M-20.8 -70.4 L-12.4 -76.2', 4.4]], L_KOZA)}
    <path d="M-19.6 -78.6 Q-21 -75 -20.4 -72" stroke="${L_SENKA}" stroke-width=".8" fill="none" stroke-linecap="round"/>
    ${deo(2, `<path d="M-15.6 -73.8 L-13.7 -75.1" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="7"/><path d="M-15.6 -73.8 L-13.7 -75.1" stroke="${B[2]}" stroke-width="6"/><path d="M-16.4 -75.6 L-14.6 -72.8" stroke="${L_KREDA}" stroke-width=".8"/>`)}
    ${reket}
    <circle cx="-11.8" cy="-76.2" r="2.8" fill="${L_KOZA}" ${obris}/>
    <path d="M-13.8 -77.2 h3.6 M-14 -75.6 h3.8" stroke="${L_SENKA}" stroke-width=".6"/>`;

  const pehar = `<g>
      <path d="M18.4 -77 H27.6 Q27.8 -69 23 -67.6 Q18.2 -69 18.4 -77 Z" fill="${B[9]}" ${obris}/>
      <path d="M18.6 -75.4 Q15.2 -75.4 15.6 -72.6 Q16.2 -70.4 19 -70.2 M27.4 -75.4 Q30.8 -75.4 30.4 -72.6 Q29.8 -70.4 27 -70.2" stroke="${B[9]}" stroke-width="1.2" fill="none"/>
      <path d="M22.2 -67.8 V-64.6 H23.8 V-67.8 Z M20 -62.6 H26 L25.4 -64.6 H20.6 Z" fill="#c9922a"/>
      <path d="M20.4 -75.6 Q20.6 -71 22.4 -69.2" stroke="#fff" stroke-opacity=".6" stroke-width=".8" fill="none" stroke-linecap="round"/>
    </g>`;
  const loptaURuci = `<g class="lik-lopta"><circle cx="23" cy="-65" r="2.6" fill="${B[8]}" ${obris}/><path d="M21.2 -66.6 Q23 -65 21.3 -63.3" stroke="#fbfdf0" stroke-width=".6" fill="none"/></g>`;
  const levaRuka = `${ud([['M17.8 -80.4 L19.8 -70', 5.2], ['M19.8 -70 L22.6 -61.8', 4.4]], L_KOZA)}
    <path d="M20.4 -78.4 Q21.4 -75 20.8 -72" stroke="${L_SENKA}" stroke-width=".8" fill="none" stroke-linecap="round"/>
    ${deo(2, `<path d="M21.5 -65 L22.2 -63" stroke="${L_OBRIS}" stroke-opacity=".5" stroke-width="7"/><path d="M21.5 -65 L22.2 -63" stroke="${B[2]}" stroke-width="6"/><path d="M19.4 -63.4 L24.6 -65.2" stroke="${L_KREDA}" stroke-width=".8"/>`)}
    ${ima(9) ? deo(9, pehar) : loptaURuci}
    <ellipse cx="23" cy="-60.6" rx="2.9" ry="2.2" fill="${L_KOZA}" ${obris}/>`;

  const lice = `
    <path d="M-2.6 -94.4 h6 v6.4 h-6 Z" fill="${L_SENKA}"/>
    <ellipse cx="-5.3" cy="-99.4" rx="1.3" ry="2" fill="${L_SENKA}"/><ellipse cx="7.3" cy="-99.4" rx="1.3" ry="2" fill="${L_SENKA}"/>
    <path d="M1 -107.4 C5.6 -107.4 7.3 -104 7.1 -99.6 C6.9 -95.4 4.4 -92.6 1 -92.6 C-2.4 -92.6 -4.9 -95.4 -5.1 -99.6 C-5.3 -104 -3.6 -107.4 1 -107.4 Z" fill="${L_KOZA}" ${obris}/>
    <path d="M-6.3 -98.4 C-7.2 -104.4 -4 -108.8 1.2 -108.8 C6.6 -108.8 8.8 -105 7.8 -98.6 C7.2 -101.4 6 -102.8 4 -103.4 C1.6 -102 -2.2 -102.4 -4.4 -103.2 C-5.6 -101.8 -6 -100.2 -6.3 -98.4 Z" fill="${L_KOSA}"/>
    <path d="M-2.6 -106.6 Q0 -107.6 3 -106.8 M-4 -104.6 Q-2 -105.8 0.6 -105.4" stroke="#5a4335" stroke-width=".5" fill="none" stroke-linecap="round"/>
    <path d="M-2.6 -101.6 Q-1.4 -102.2 -0.2 -101.7 M2.4 -101.7 Q3.6 -102.2 4.8 -101.6" stroke="${L_KOSA}" stroke-width=".65" fill="none" stroke-linecap="round"/>
    <g class="lik-oci"><ellipse cx="-1.4" cy="-99.7" rx=".7" ry=".9" fill="#1b1410"/><ellipse cx="3.6" cy="-99.7" rx=".7" ry=".9" fill="#1b1410"/></g>
    <path d="M1.4 -99 Q2.2 -97.2 1.2 -96.7" stroke="${L_SENKA}" stroke-width=".6" fill="none" stroke-linecap="round"/>
    <path d="M0 -94.9 Q1.3 -94.4 2.6 -94.9" stroke="#8a4d3a" stroke-width=".55" fill="none" stroke-linecap="round"/>`;

  const glava = `${lice}
    ${ima(5) ? '' : deo(1, `<g class="lik-krajevi"><path d="M7.4 -101.8 q4 .4 6.6 3.2 l-1.1 1 q-2.6 -2.2 -5.5 -2.4 z M7.4 -100.8 q3.4 1.4 4.6 4.8 l-1.3 .4 q-1.2 -2.8 -3.6 -3.8 z" fill="#c22a3d"/></g>
      <path d="M-6.5 -102.6 Q1 -105 8 -102.8 L8 -100.2 Q1 -102.4 -6.5 -100.1 Z" fill="${B[1]}" ${obris}/>
      <path d="M-4 -102.6 Q1 -104 5.8 -102.8" stroke="#fff" stroke-opacity=".35" stroke-width=".5" fill="none"/>`)}
    ${deo(5, `<path d="M-6.8 -100.8 Q-7.6 -110.2 1 -110.4 Q9.4 -110.2 8.8 -100.6 Q1 -102.6 -6.8 -100.8 Z" fill="${B[5]}" ${obris}/>
      <path d="M1 -110.4 Q0 -105 1 -101.8 M-3.6 -108.8 Q-4.6 -105 -4.2 -101.6 M5.6 -108.8 Q6.4 -105 6 -101.4" stroke="#6447d6" stroke-width=".55" fill="none"/>
      <path d="M-6.6 -101.2 Q1.4 -103.4 9.2 -100.8 Q13 -99.6 12.4 -98 Q1.8 -99.8 -6.8 -99.6 Z" fill="#6447d6" ${obris}/>
      <circle cx="1" cy="-110.3" r=".9" fill="#6447d6"/>`)}
    ${deo(6, `<path d="M-4 -100.9 H6.2" stroke="#0d1117" stroke-width=".7"/>
      <path d="M-4.5 -101.2 H1 Q1.1 -97.4 -1.7 -97.3 Q-4.4 -97.4 -4.5 -101.2 Z M1.8 -101.2 H7.3 Q7.3 -97.4 4.5 -97.3 Q1.8 -97.4 1.8 -101.2 Z" fill="${B[6]}" stroke="#0d1117" stroke-width=".7" stroke-linejoin="round"/>
      <path d="M-3 -100.2 l1.4 -.6 M3 -100.2 l1.4 -.6" stroke="#fff" stroke-opacity=".75" stroke-width=".55" stroke-linecap="round"/>`)}`;

  return `<svg class="lik" viewBox="-60 -115 122 122" role="img" aria-label="Tvoj teniser, nivo ${nivo + 1}" fill="none">${LIK_STIL}
    <path d="M-60 0.6 H62" stroke="${L_KREDA}" stroke-opacity=".55" stroke-width="1.4"/>
    <ellipse cx="1" cy="0.4" rx="17" ry="2" fill="#000" fill-opacity=".22"/>
    <g class="lik-stav">
      ${nogeIPatike}${sorc}
      <g class="lik-dah">${torba}${majica}${kaisTorbe}${levaRuka}${desnaRuka}${glava}</g>
    </g>
    ${novo >= 0 && ima(novo) ? zvezda(ODSJAJ[novo]) : ''}
  </svg>`;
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

if (typeof module !== 'undefined') module.exports = { lik, predmet, BOJE_OPREME };
