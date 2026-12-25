'use strict';
// Ljudi: rođendani i „javi se“. Imena ostaju samo u podacima na telefonu: u plan dana (pa i u film i vidžet) ulazi
// samo rečenica bez imena.
// S.ljudi = [{ id: 'l-…', ime, od, rodj?: 'MM-DD', na?: broj dana, j: ['GGGG-MM-DD', …] }]; j su dani kad si se javio.
const LJUDI = (() => {
  const CESTO = [0, 7, 14, 30, 90]; // 0 = bez podsećanja
  const NAJVISE = 100;
  const dan = (k) => { const [g, m, d] = k.split('-').map(Number); return Date.UTC(g, m - 1, d) / 864e5; };
  // koliko dana do sledećeg rođendana; 29. februar se van prestupne godine slavi 28.
  function doRodjendana(rodj, danas) {
    const [m, d] = rodj.split('-').map(Number);
    const god = +danas.slice(0, 4);
    for (const g of [god, god + 1]) {
      const zadnji = new Date(Date.UTC(g, m, 0)).getUTCDate();
      const za = Date.UTC(g, m - 1, Math.min(d, zadnji)) / 864e5 - dan(danas);
      if (za >= 0) return za;
    }
    return 366;
  }
  // koliko dana kasniš sa javljanjem; negativno = još ima vremena; null = bez podsećanja
  const kasni = (o, danas) => (o.na ? dan(danas) - dan(o.j.at(-1) || o.od) - o.na : null);
  const javljen = (o, danas) => o.j.includes(danas);
  // kvačica za dan `d`: upiše ili skine taj dan; ostaje poslednjih pet, po redu
  const oznaci = (j, d, da) => (da ? [...new Set([...j, d])].sort() : j.filter((k) => k !== d)).slice(-5);
  // ko danas stoji na strani Danas: rođendan je, vreme je da se javiš, ili si to danas već uradio
  const zaDanas = (lista = [], danas) => lista.filter((o) => javljen(o, danas) || (o.rodj && doRodjendana(o.rodj, danas) === 0) || kasni(o, danas) >= 0);
  const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const datum = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const ispravni = (l) => Array.isArray(l) && l.length <= NAJVISE && l.every((o) => obj(o) && /^l-[a-z0-9]+$/.test(o.id) &&
    typeof o.ime === 'string' && o.ime.length > 0 && o.ime.length <= 40 && datum(o.od) && (o.rodj === undefined || /^\d{2}-\d{2}$/.test(o.rodj)) &&
    (o.na === undefined || (CESTO.includes(o.na) && o.na > 0)) && Array.isArray(o.j) && o.j.every(datum));
  return { CESTO, NAJVISE, doRodjendana, kasni, javljen, oznaci, zaDanas, ispravni };
})();
if (typeof module !== 'undefined') module.exports = LJUDI;

// ---------- ekran (samo u pregledaču) ----------
const danaRecju = (n) => `${n} ${mnozina(n, 'dan', 'dana', 'dana')}`;
const datumRodj = (r) => `${+r.slice(3)}. ${MESECI[+r.slice(0, 2) - 1]}`;

const opisLjudi = () => {
  const l = S.ljudi || [];
  if (!l.length) return 'rođendani i „javi se“';
  const danas = danasKljuc();
  const ceka = LJUDI.zaDanas(l, danas).filter((o) => !LJUDI.javljen(o, danas)).length;
  if (ceka) return `${ceka} za danas`;
  const [za, o] = l.filter((x) => x.rodj).map((x) => [LJUDI.doRodjendana(x.rodj, danas), x]).sort((a, b) => a[0] - b[0])[0] || [];
  return o && za <= 7 ? `${za ? `za ${danaRecju(za)}` : 'danas'} slavi ${esc(o.ime)}` : `${l.length} ${mnozina(l.length, 'osoba', 'osobe', 'osoba')}`;
};

const redOsobe = (o) => {
  const danas = danasKljuc();
  const rodjendan = o.rodj && LJUDI.doRodjendana(o.rodj, danas) === 0;
  const k = LJUDI.kasni(o, danas);
  const uz = rodjendan ? 'danas slavi rođendan' : k > 0 ? `kasniš ${danaRecju(k)}` : 'vreme je da se javiš';
  return `<li class="stavka"><label><input type="checkbox" id="c-${o.id}" data-osoba="${o.id}"${LJUDI.javljen(o, danas) ? ' checked' : ''}>
    <span><span class="tekst">${rodjendan ? 'Čestitaj: ' : 'Javi se: '}${esc(o.ime)}</span><span class="sivo sez-uz">${LJUDI.javljen(o, danas) ? 'javio si se danas' : uz}</span></span></label></li>`;
};

// Na strani Danas: samo oni kojima je danas red.
function kartaLjudi() {
  const red = LJUDI.zaDanas(S.ljudi, danasKljuc());
  return red.length ? `<section class="karta"><header><h2>Tvoji ljudi</h2><button class="akcija slaba" data-akcija="tab" data-v="ljudi">Svi</button></header><ul>${red.map(redOsobe).join('')}</ul></section>` : '';
}

const poljaOsobe = (o) => `
  <input name="ime" placeholder="Ime" aria-label="Ime" maxlength="40" autocomplete="off" autocapitalize="words" enterkeyhint="done" required value="${esc(o?.ime || '')}">
  <label class="polje"><span class="sivo">Rođendan (ako hoćeš; godina nije bitna)</span><span class="datum-polje"><button type="button" tabindex="-1" aria-hidden="true" class="siroko">${o?.rodj ? datumRodj(o.rodj) : 'Izaberi datum'}</button><input type="date" name="rodj" value="${o?.rodj ? `2000-${o.rodj}` : ''}" aria-label="Rođendan"></span></label>
  <fieldset><legend class="sivo">Podseti me da se javim</legend><div class="segmenti">${LJUDI.CESTO.map((n) =>
    `<label><input type="radio" name="na" value="${n}"${n === (o?.na || 0) ? ' checked' : ''}>${n ? `${n} d.` : 'ne'}</label>`).join('')}</div></fieldset>`;

function stranaLjudi() {
  const danas = danasKljuc();
  const hitno = (o) => Math.min(o.rodj ? LJUDI.doRodjendana(o.rodj, danas) : 999, o.na ? Math.max(0, -LJUDI.kasni(o, danas)) : 999);
  const lista = [...(S.ljudi || [])].sort((a, b) => hitno(a) - hitno(b) || a.ime.localeCompare(b.ime, 'sr'));
  // uz ime samo ono što je sada važno: red mora da stane na telefon
  const opis = (o) => {
    const za = o.rodj ? LJUDI.doRodjendana(o.rodj, danas) : 999;
    const k = LJUDI.kasni(o, danas);
    if (za === 0) return 'danas rođendan';
    if (za <= 30) return `rođendan za ${danaRecju(za)}`;
    if (LJUDI.javljen(o, danas)) return 'javio si se danas';
    if (k !== null) return k >= 0 ? 'javi se' : `javi se za ${danaRecju(-k)}`;
    return o.rodj ? `rođendan ${datumRodj(o.rodj)}` : '';
  };
  return `${nazad('danas', 'Danas', 'Ljudi')}
    ${lista.length ? `<nav class="redovi">${lista.map((o) => poziv('osoba', 'ljudi', esc(o.ime), opis(o), `veza-osoba${LJUDI.zaDanas([o], danas).length && !LJUDI.javljen(o, danas) ? ' na-redu' : ''}`, `data-v="${o.id}"`)).join('')}</nav>`
      : '<p class="sivo">Upiši par ljudi do kojih ti je stalo. Kad im je rođendan ili se dugo niste čuli, pojave se na strani Danas.</p>'}
    <section class="deo"><h2>Nova osoba</h2><form class="pare-unos" data-forma="osoba">${poljaOsobe()}<button class="glavno siroko">${ik('plus')}Dodaj</button></form>
      <p class="sivo">Imena ne ulaze u film, izveštaj ni vidžet.</p></section>`;
}

function prozorOsobe(id) {
  const o = S.ljudi.find((x) => x.id === id);
  prozor(`<h1 tabindex="-1" autofocus>${esc(o.ime)}</h1>
    <form class="pare-unos" data-forma="osoba" data-id="${o.id}">${poljaOsobe(o)}<button class="glavno siroko">Sačuvaj</button></form>
    <button class="siroko" data-akcija="javioSe" data-v="${o.id}"${LJUDI.javljen(o, danasKljuc()) ? ' disabled' : ''}>${ik('kvacica')}${LJUDI.javljen(o, danasKljuc()) ? 'Javio si se danas' : 'Javio sam se'}</button>
    <div class="red"><button class="akcija slaba" data-akcija="obrisiOsobu" data-v="${o.id}">Obriši</button><button class="akcija slaba" data-akcija="zatvori">Zatvori</button></div>`);
}

function sacuvajOsobu(forma) {
  const ime = forma.ime.value.trim();
  if (!ime) return;
  const rodj = forma.rodj.value.slice(-5) || undefined;
  const na = +forma.na.value || undefined;
  S.ljudi ??= [];
  let o = S.ljudi.find((x) => x.id === forma.dataset.id);
  if (!o) {
    if (S.ljudi.length >= LJUDI.NAJVISE) return poruka('Lista je puna.');
    S.ljudi.push(o = { id: `l-${noviId()}`, ime, od: danasKljuc(), j: [] });
    forma.reset();
  } else $('prozor').close();
  Object.assign(o, { ime, rodj, na });
  if (!rodj) delete o.rodj;
  if (!na) delete o.na;
  document.activeElement?.blur();
  osvezi();
  poruka(`${ime} je na listi.`);
}

// Kvačica: javio si se (poen kao za svaku stavku), skidanje to vraća.
function javljanje(id, da, od) {
  const o = S.ljudi?.find((x) => x.id === id);
  if (!o) return;
  const danas = danasKljuc();
  const stavka = `${o.id}-${danas}`;
  if (da && !LJUDI.javljen(o, danas)) {
    const nivoPre = nivoZa(ukupnoXp(S)).i;
    o.j = LJUDI.oznaci(o.j, danas, true);
    const text = o.rodj && LJUDI.doRodjendana(o.rodj, danas) === 0 ? 'Čestitao sam rođendan' : 'Javio sam se nekome svom';
    (S.tasks[danas] ??= []).push({ id: stavka, text, time: '', tezina: 1 });
    uradi(danas, [{ id: stavka, text }]);
    pusti('pok');
    haptika();
    if (od) letiLoptica(od);
    const gem = osvezi();
    nagradi(nivoPre);
    if (!gem) poruka('Lepo od tebe. +1 poen.');
    return;
  }
  if (!da) {
    o.j = LJUDI.oznaci(o.j, danas, false);
    delete S.done[danas]?.[stavka];
    delete S.tez?.[danas]?.[stavka];
    if (S.tasks[danas]) S.tasks[danas] = S.tasks[danas].filter((t) => t.id !== stavka);
    osvezi();
  }
}

function obrisiOsobu(id) {
  const o = S.ljudi.find((x) => x.id === id);
  if (!confirm(`Obrisati: ${o.ime}?`)) return;
  S.ljudi = S.ljudi.filter((x) => x.id !== id);
  $('prozor').close();
  osvezi();
}
