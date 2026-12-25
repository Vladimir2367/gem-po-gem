'use strict';
// Pare: trošak u dva dodira (iznos pa vrsta), mesečni limit i štednja za jednu stvar. Iznosi su u dinarima, bez poena.
// S.pare = { limit?, troskovi: { 'GGGG-MM-DD': [{ id, iznos, kat, opis? }] }, cilj?: { ime, iznos, uplate: { 'GGGG-MM-DD': iznos } } }
const PARE = (() => {
  const VRSTE = ['Hrana', 'Izlazak', 'Odeća', 'Teretana', 'Prevoz', 'Računi', 'Ostalo'];
  const NAJVISE = 100000000;
  // „1.200“, „1 200“ i „1200,50“ sa telefona; vraća ceo broj dinara ili null
  const iznos = (tekst) => {
    const t = String(tekst).replace(/[\s.]/g, '').replace(',', '.');
    const n = /^\d+(\.\d+)?$/.test(t) ? Math.round(+t) : 0;
    return n > 0 && n <= NAJVISE ? n : null;
  };
  // mesec 'GGGG-MM': zbir i po vrstama, najveća prva
  function mesec(troskovi = {}, m) {
    const po = {};
    for (const [dan, lista] of Object.entries(troskovi)) if (dan.startsWith(m)) for (const t of lista) po[t.kat] = (po[t.kat] || 0) + t.iznos;
    return { ukupno: Object.values(po).reduce((a, b) => a + b, 0), po: Object.entries(po).sort((a, b) => b[1] - a[1]) };
  }
  // koliko sme dnevno od danas do kraja meseca (danas se računa)
  const dnevno = (limit, potroseno, danas) => {
    const [g, m, d] = danas.split('-').map(Number);
    return Math.max(0, Math.floor((limit - potroseno) / (new Date(g, m, 0).getDate() - d + 1)));
  };
  const ustedjeno = (cilj) => Object.values(cilj?.uplate || {}).reduce((a, b) => a + b, 0);
  const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const datum = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const suma = (n) => Number.isInteger(n) && n > 0 && n <= NAJVISE;
  const ispravne = (p) => obj(p) && (p.limit === undefined || suma(p.limit)) && obj(p.troskovi) &&
    Object.entries(p.troskovi).every(([k, l]) => datum(k) && Array.isArray(l) && l.every((t) => obj(t) && typeof t.id === 'string' && suma(t.iznos) && VRSTE.includes(t.kat) && (t.opis === undefined || (typeof t.opis === 'string' && t.opis.length <= 60)))) &&
    (p.cilj === undefined || (obj(p.cilj) && typeof p.cilj.ime === 'string' && p.cilj.ime.length <= 60 && suma(p.cilj.iznos) && obj(p.cilj.uplate) && Object.entries(p.cilj.uplate).every(([k, n]) => datum(k) && Number.isInteger(n) && n > 0))); // zbir dana ume da pređe NAJVISE
  return { VRSTE, iznos, mesec, dnevno, ustedjeno, ispravne };
})();
if (typeof module !== 'undefined') module.exports = PARE;

// ---------- ekran (samo u pregledaču) ----------
const din = (n) => `${Math.round(n).toLocaleString('sr-Latn-RS')} din`;
const pareSada = () => S.pare || { troskovi: {} };

const opisPara = () => {
  const p = pareSada();
  const { ukupno } = PARE.mesec(p.troskovi, danasKljuc().slice(0, 7));
  if (p.limit) return ukupno > p.limit ? `${din(ukupno - p.limit)} preko` : `ostalo ${din(p.limit - ukupno)}`;
  return ukupno ? `${din(ukupno)} ovog meseca` : 'upiši trošak';
};

const poljeIznosa = (ime, natpis, uz = '') => `<input name="${ime}" inputmode="numeric" placeholder="${natpis}" aria-label="${natpis}" maxlength="12" autocomplete="off"${uz}>`;

function stranaPara() {
  const p = pareSada();
  const danas = danasKljuc();
  const m = danas.slice(0, 7);
  const { ukupno, po } = PARE.mesec(p.troskovi, m);
  const zapisi = Object.entries(p.troskovi).filter(([k]) => k.startsWith(m)).sort(([a], [b]) => (a < b ? 1 : -1)).flatMap(([k, l]) => [...l].reverse().map((t) => [k, t]));
  const prosli = [...new Set(Object.keys(p.troskovi).map((k) => k.slice(0, 7)))].filter((x) => x < m).sort().reverse().slice(0, 3);
  const c = p.cilj;
  const ima = PARE.ustedjeno(c);
  const preko = p.limit && ukupno > p.limit;
  return `${nazad('danas', 'Danas', 'Pare')}
    <div class="pare-zbir"><b>${din(p.limit ? Math.abs(p.limit - ukupno) : ukupno)}</b>
      <span class="sivo">${p.limit ? (preko ? 'preko limita ovog meseca' : `ostalo od ${din(p.limit)} · ${din(PARE.dnevno(p.limit, ukupno, danas))} na dan`) : 'potrošeno ovog meseca'}</span></div>
    ${p.limit ? `<div class="staza ti${preko ? ' preko' : ''}" style="--p:${Math.min(100, (ukupno / p.limit) * 100)}%"><i></i></div>` : ''}
    <form class="pare-unos" data-forma="trosak"><button disabled hidden></button>
      ${poljeIznosa('iznos', 'Koliko dinara?', ' id="trosak-iznos" required')}
      <input name="opis" placeholder="Za šta (ako hoćeš)" aria-label="Za šta" maxlength="60" autocomplete="off" enterkeyhint="done">
      <div class="pare-vrste">${PARE.VRSTE.map((v) => `<button name="kat" value="${v}">${v}</button>`).join('')}</div>
    </form>
    ${po.length ? `<section class="deo"><h2>Gde odu <small>${din(ukupno)}</small></h2><ul class="pare-vrste-lista">${po.map(([v, n]) =>
      `<li><span>${v}</span><i><b style="width:${(n / po[0][1]) * 100}%"></b></i><strong>${din(n)}</strong></li>`).join('')}</ul></section>` : ''}
    ${zapisi.length ? `<section class="deo"><h2>Ovog meseca</h2>${zapisi.map(([k, t]) => `<div class="pare-red"><span class="sivo">${kratko(k)}</span><span class="raste">${t.opis ? esc(t.opis) : t.kat}${t.opis ? ` <span class="sivo">${t.kat}</span>` : ''}</span><b>${din(t.iznos)}</b><button class="x" data-akcija="obrisiTrosak" data-v="${k}" data-id="${esc(t.id)}" aria-label="Obriši trošak ${din(t.iznos)}">${ik('x')}</button></div>`).join('')}</section>` : ''}
    <section class="deo"><h2>Štednja</h2>${c ? `
      <p><b>${esc(c.ime)}</b> <span class="sivo">${din(ima)} od ${din(c.iznos)}${ima >= c.iznos ? ' · skupljeno!' : ` · fali ${din(c.iznos - ima)}`}</span></p>
      <div class="staza ti" style="--p:${Math.min(100, (ima / c.iznos) * 100)}%"><i></i></div>
      <form class="red" data-forma="uplata">${poljeIznosa('iznos', 'Ostavljam na stranu…', ' id="uplata-iznos" required')}<button class="ikona" aria-label="Dodaj u štednju">${ik('plus')}</button></form>
      ${c.uplate[danas] ? `<button class="akcija slaba" data-akcija="ponistiUplatu">Poništi današnju uplatu (${din(c.uplate[danas])})</button>` : ''}
      <button class="akcija slaba" data-akcija="obrisiStednju">Obriši ovaj cilj</button>` : `
      <p class="sivo">Za šta štediš? Upiši ime i cenu, pa dodaji kad god nešto odvojiš.</p>
      <form class="pare-unos" data-forma="stednja"><input name="ime" placeholder="npr. Prvi duksevi" aria-label="Za šta štediš" maxlength="60" autocomplete="off" enterkeyhint="done" required>${poljeIznosa('iznos', 'Koliko treba (din)', ' required')}<button class="siroko">Kreni da štediš</button></form>`}</section>
    <section class="deo"><h2>Mesečni limit</h2>
      <form class="red" data-forma="limit">${poljeIznosa('iznos', 'npr. 30000', p.limit ? ` value="${p.limit}"` : '')}<button>Sačuvaj</button></form>
      <p class="sivo">Prazno polje skida limit.${prosli.length ? ` Ranije: ${prosli.map((x) => `${MESECI[+x.slice(5) - 1]} ${din(PARE.mesec(p.troskovi, x).ukupno)}`).join(', ')}.` : ''}</p></section>`;
}

// Sve četiri forme na strani Pare. `kat` je vrsta dodirnutog dugmeta.
function sacuvajPare(forma, vrsta, kat) {
  const p = (S.pare ??= { troskovi: {} });
  const n = PARE.iznos(forma.iznos.value);
  if (vrsta === 'limit') {
    if (n) p.limit = n; else if (!forma.iznos.value.trim()) delete p.limit; else return poruka('Upiši ceo broj dinara.');
    document.activeElement?.blur();
    osvezi();
    return poruka(n ? `Limit: ${din(n)} mesečno.` : 'Limit je skinut.');
  }
  if (!n) return poruka('Upiši ceo broj dinara.');
  const danas = danasKljuc();
  if (vrsta === 'stednja') p.cilj = { ime: forma.ime.value.trim() || 'Štednja', iznos: n, uplate: {} };
  if (vrsta === 'uplata' && p.cilj) p.cilj.uplate[danas] = (p.cilj.uplate[danas] || 0) + n;
  if (vrsta === 'trosak') {
    const opis = forma.opis.value.trim();
    (p.troskovi[danas] ??= []).push({ id: noviId(), iznos: n, kat: PARE.VRSTE.includes(kat) ? kat : 'Ostalo', ...(opis && { opis }) });
    forma.reset();
  }
  document.activeElement?.blur();
  haptika();
  osvezi();
  if (vrsta === 'uplata') { forma.reset(); if (PARE.ustedjeno(p.cilj) >= p.cilj.iznos) { konfete(); poruka(`Skupljeno: ${p.cilj.ime}.`); } else poruka(`Na stranu: ${din(n)}.`); }
  else if (vrsta === 'trosak') poruka(`Upisano: ${din(n)}.`);
}

function obrisiTrosak(dan, id) {
  const t = S.pare.troskovi[dan].find((x) => x.id === id);
  if (!t || !confirm(`Obrisati ${din(t.iznos)} · ${t.opis || t.kat}?`)) return;
  const l = S.pare.troskovi[dan].filter((t) => t.id !== id);
  if (l.length) S.pare.troskovi[dan] = l; else delete S.pare.troskovi[dan];
  osvezi();
}
function ponistiUplatu() {
  delete S.pare.cilj.uplate[danasKljuc()];
  osvezi();
}
function obrisiStednju() {
  if (!confirm(`Obrisati štednju za „${S.pare.cilj.ime}“?`)) return;
  delete S.pare.cilj;
  osvezi();
}
