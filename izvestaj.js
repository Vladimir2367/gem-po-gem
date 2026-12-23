'use strict';
// Izveštaj nedelje: statistika kao posle meča na TV-u i slika za deljenje.
// Koristi S, prozor, ik, kratko i boje terena iz index.html (zovu se tek posle učitavanja).

const ponedeljakZa = (k) => pomeri(k, -danUNedelji(k));
// „14–20.12.“, a preko kraja meseca „28.12.–3.1.“
const rasponNedelje = (pon) => {
  const kraj = pomeri(pon, 6);
  return pon.slice(5, 7) === kraj.slice(5, 7) ? `${+pon.slice(8)}–${kratko(kraj)}` : `${kratko(pon)}–${kratko(kraj)}`;
};

// Nedeljom se nudi izveštaj tekuće nedelje, ponedeljkom prošle, dok se jednom ne otvori.
const izvestajZaPregled = () => {
  const danas = danasKljuc();
  const dan = danUNedelji(danas);
  const pon = dan === 6 ? ponedeljakZa(danas) : dan === 0 ? pomeri(danas, -7) : '';
  return pon && pomeri(pon, 6) >= S.pocetak && S.izvestaj !== pon ? pon : '';
};

// [natpis, šta piše, broj za poređenje]
const STAVKE_IZVESTAJA = [
  ['Kvačice', (x) => x.kvacice, (x) => x.kvacice],
  ['Treninzi', (x) => (x.treningPlan ? `${x.trening}/${x.treningPlan}` : '–'), (x) => x.trening],
  ['San u proseku', (x) => (x.san ? trajanje(x.san) : '–'), (x) => x.san],
  ['Skrol ukupno', (x) => (x.skrol === null ? '–' : trajanje(x.skrol)), (x) => x.skrol],
  ['Novi rekordi', (x) => x.rekordi, (x) => x.rekordi],
];
const rezultatTekst = (n) => (n < 0 ? `−${-n}` : String(n));

const presudaNedelje = (st, traje) => {
  if (traje) return st.ti === st.pro ? 'Nedelja još traje, nerešeno.' : st.ti > st.pro ? 'Nedelja još traje, vodiš.' : 'Nedelja još traje, Stari ja vodi.';
  return st.ti === st.pro ? 'Nerešena nedelja.' : st.ti > st.pro ? 'Nedelja je tvoja.' : 'Ovu nedelju uzima Stari ja.';
};

// Snimak je o celoj nedelji: do petka se nudi prošla, posle toga tekuća; ako prošle nema, tekuća.
const nedeljaZaSnimak = () => { const danas = danasKljuc(); const pon = ponedeljakZa(danas); const pre = pomeri(pon, -7); return danUNedelji(danas) < 4 && pomeri(pre, 6) >= S.pocetak ? pre : pon; };

let slikaZaDeljenje = null;
let trazenaNedelja = '';

function prikaziIzvestaj(pon) {
  const danas = danasKljuc();
  const tekuca = ponedeljakZa(danas);
  const st = statistikaNedelje(S, pon, danas);
  if (!st) return poruka('Za tu nedelju još nema podataka.');
  const pre = statistikaNedelje(S, pomeri(pon, -7), danas);
  const traje = pon === tekuca && danUNedelji(danas) < 6;
  if (!traje) { S.izvestaj = pon; sacuvaj(); crtaj(); } // poziv na strani Danas više ne treba
  const presuda = presudaNedelje(st, traje);
  const odnos = (a, b) => (a > 0 || b > 0 ? `<span class="odnos" aria-hidden="true"><i style="flex:${a || 0}"></i><i style="flex:${b || 0}"></i></span>` : '');
  const igrac = (ko, ime, n) => `<div class="igrac ${ko}"><span class="ime">${ko === 'ti' ? ik('lopta', 'mala') : ''}${ime}</span><b class="broj"><span>${rezultatTekst(n)}</span></b></div>`;
  const tezina = st.tezina && `Težina: ${broj(st.tezina)} kg${pre?.tezina ? ` (${razlikaKg(st.tezina - pre.tezina)} od prošle nedelje)` : ''}`;
  prozor(`<h1 tabindex="-1">Nedelja ${rasponNedelje(pon)}</h1>
    <div class="rezultat">${igrac('ti', 'Ti', st.ti)}<i class="mreza"></i>${igrac('pro', 'Stari ja', st.pro)}</div>
    <p class="sivo">${presuda}</p>
    <table class="statistika">
      <thead><tr><th scope="col">${rasponNedelje(pon)}</th><th><span class="vh">Stavka</span></th><th scope="col">${pre ? rasponNedelje(pomeri(pon, -7)) : 'Ranije'}</th></tr></thead>
      <tbody>${STAVKE_IZVESTAJA.map(([natpis, pisi, vrednost]) => `<tr><td>${pisi(st)}</td><th scope="row">${natpis}${odnos(vrednost(st), pre && vrednost(pre))}</th><td>${pre ? pisi(pre) : '–'}</td></tr>`).join('')}</tbody>
    </table>
    ${tezina ? `<p class="sivo">${tezina}</p>` : ''}
    <div class="red">
      ${pon === tekuca && pre ? `<button data-akcija="izvestaj" data-v="${pomeri(pon, -7)}">Prošla nedelja</button>` : ''}
      ${pon < tekuca ? `<button data-akcija="izvestaj" data-v="${tekuca}">Ova nedelja</button>` : ''}
      <button id="podeli" data-akcija="podeliSliku" disabled>Podeli sliku</button>
    </div>
    <button class="glavno siroko" data-akcija="snimak" data-v="${pon}">${ik('video')}Napravi snimak nedelje</button>
    <div class="red"><button class="akcija slaba" data-akcija="zatvori">Zatvori</button></div>`);
  $('prozor').querySelector('h1').focus();
  $('prozor').scrollTop = 0;
  pripremiSliku(st, pre, presuda);
}

// Slika se pravi unapred: deljenje na iPhone-u mora da krene odmah na dodir.
function pripremiSliku(st, pre, presuda) {
  slikaZaDeljenje = null;
  const za = st.pon;
  trazenaNedelja = za;
  const slova = 'Nedelja TI STARI JA čćšžđČĆŠŽĐ 0123456789';
  Promise.all([600, 700, 800].map((t) => document.fonts.load(`${t} 60px "Sofia Sans Condensed"`, slova)))
    .then(() => new Promise((ok) => nacrtajIzvestaj(st, pre, presuda).toBlob(ok, 'image/png')))
    .then((b) => {
      if (!b || za !== trazenaNedelja) return;
      slikaZaDeljenje = new File([b], `gem-po-gem-${za}.png`, { type: 'image/png' });
      $('podeli')?.removeAttribute('disabled');
    });
}

function podeliSliku() {
  const f = slikaZaDeljenje;
  if (!f) return;
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {}); // otkazano deljenje nije greška
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f);
  a.download = f.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// 1080×1350, uspravno za Instagram. Težina se namerno ne crta: slika ide drugima.
function nacrtajIzvestaj(st, pre, presuda) {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  const g = c.getContext('2d');
  const KREDA = '#f4f6f2';
  g.fillStyle = OKOLINA[teren];
  g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = BOJA_TERENA[teren];
  g.fillRect(40, 40, 1000, 1270);
  g.strokeStyle = KREDA;
  g.lineWidth = 5;
  g.strokeRect(76, 76, 928, 1198);
  const pisi = (tekst, x, y, px, tezina = 800, poravnanje = 'center', prozirnost = 1) => {
    g.font = `${tezina} ${px}px "Sofia Sans Condensed", "Arial Narrow", sans-serif`;
    g.textAlign = poravnanje;
    g.fillStyle = KREDA;
    g.globalAlpha = prozirnost;
    g.fillText(tekst, x, y);
    g.globalAlpha = 1;
  };
  const crta = (y, prozirnost, debljina = 2) => {
    g.globalAlpha = prozirnost;
    g.fillStyle = KREDA;
    g.fillRect(116, y, 848, debljina);
    g.globalAlpha = 1;
  };
  pisi('Gem po gem', 540, 168, 62);
  pisi(`Nedelja ${rasponNedelje(st.pon)}`, 540, 228, 40, 600, 'center', 0.85);
  pisi('TI', 316, 330, 44, 700);
  g.fillStyle = '#d9f04a';
  g.beginPath();
  g.arc(262, 315, 14, 0, 2 * Math.PI);
  g.fill();
  pisi('STARI JA', 764, 330, 44, 700);
  pisi(rezultatTekst(st.ti), 300, 540, 220);
  pisi(rezultatTekst(st.pro), 780, 540, 220, 600);
  g.fillStyle = KREDA;
  g.fillRect(538, 290, 5, 272);
  pisi(presuda, 540, 640, 52);
  crta(690, 1, 4);
  pisi(rasponNedelje(st.pon), 116, 740, 34, 700, 'left', 0.8);
  if (pre) pisi(rasponNedelje(pre.pon), 964, 740, 34, 700, 'right', 0.8);
  STAVKE_IZVESTAJA.forEach(([natpis, tekst], i) => {
    const y = 812 + i * 82;
    pisi(String(tekst(st)), 116, y, 48, 800, 'left');
    pisi(natpis, 540, y, 40, 600, 'center', 0.85);
    if (pre) pisi(String(tekst(pre)), 964, y, 48, 600, 'right', 0.85);
    if (i < STAVKE_IZVESTAJA.length - 1) crta(y + 28, 0.3);
  });
  return c;
}
