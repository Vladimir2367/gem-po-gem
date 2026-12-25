'use strict';
// Sezona (od 2027): tvoji ciljevi razbijeni na korake i četiri velika turnira među mesečnim kupovima.
// S.ciljevi = [{ id: 'c-…', ime, koraci: [{ id: 'k-…', text }] }]. Korak je urađen ako je njegov id štikliran bilo kog dana
// (S.done), pa nema drugog stanja koje bi moglo da se raziđe: skineš kvačicu i korak je opet otvoren.
const GODINA = (() => {
  const PRVA = 2027;
  const NAJVISE_CILJEVA = 5;
  const NAJVISE_KORAKA = 40;
  const VELIKI = {
    '01': { ime: 'Zimski vrh', mesec: 'januar', stadion: 'dvorana', gde: 'u dvorani' },
    '05': { ime: 'Beogradska šljaka', mesec: 'maj', stadion: 'sljaka', gde: 'na šljaci' },
    '07': { ime: 'Travnata kruna', mesec: 'jul', stadion: 'trava', gde: 'na travi' },
    '09': { ime: 'Noćno finale', mesec: 'septembar', stadion: 'noc', gde: 'pod reflektorima' },
  };
  const POENI = { zlato: 1000, srebro: 600, bronza: 360 };
  const LISTA = [[12000, 'Broj 1'], [9000, 'Top 5'], [6000, 'Top 10'], [3000, 'Top 50'], [1, 'Top 100'], [0, 'Van liste']];
  // veliki turnir meseca 'GGGG-MM', ili null
  const veliki = (mesec) => (+mesec.slice(0, 4) >= PRVA && VELIKI[mesec.slice(5, 7)]) || null;
  const godinaZa = (danas) => Math.max(PRVA, +danas.slice(0, 4));
  // veliki turnir nosi duplo
  const poeni = (sezone = {}, godina) => Object.entries(sezone).filter(([m]) => m.startsWith(`${godina}-`))
    .reduce((n, [m, z]) => n + (POENI[z.medalja] || 0) * (veliki(m) ? 2 : 1), 0);
  const naListi = (p) => LISTA.find(([od]) => p >= od)[1];
  const uradjeni = (done) => new Set(Object.values(done).flatMap((d) => Object.keys(d)).filter((id) => id.startsWith('k-')));
  const sledeci = (cilj, ura) => cilj.koraci.find((k) => !ura.has(k.id));
  const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const ime = (t) => typeof t === 'string' && t.length > 0 && t.length <= 120;
  const ispravni = (c) => Array.isArray(c) && c.length <= NAJVISE_CILJEVA && c.every((x) => obj(x) && /^c-[a-z0-9]+$/.test(x.id) && ime(x.ime) &&
    Array.isArray(x.koraci) && x.koraci.length <= NAJVISE_KORAKA && x.koraci.every((k) => obj(k) && /^k-[a-z0-9]+$/.test(k.id) && ime(k.text)));
  return { PRVA, NAJVISE_CILJEVA, NAJVISE_KORAKA, VELIKI, veliki, godinaZa, poeni, naListi, uradjeni, sledeci, ispravni };
})();
if (typeof module !== 'undefined') module.exports = GODINA;

// ---------- ekran (samo u pregledaču) ----------
// Pehari velikih turnira, kredom: svaki ima svoj oblik. Osvojen je pun.
const PEHARI = {
  '01': '<path d="M14 8h20v10c0 8-4 13-10 13s-10-5-10-13zM14 12H7c0 7 3 11 8 11M34 12h7c0 7-3 11-8 11M24 31v11M15 52h18l-3-10H18z"/>',
  '05': '<path d="M6 16h36c0 12-8 18-18 18S6 28 6 16zM6 16l-3 8 8 2M42 16l3 8-8 2M24 34v8M13 52h22l-4-10H17z"/>',
  '07': '<path d="M12 22L9 6l9 8 6-11 6 11 9-8-3 16c-1 7-6 11-12 11s-11-4-12-11zM24 33v9M15 52h18l-3-10H18z"/>',
  '09': '<path d="M17 14h14l-2 16c-1 4-3 6-5 6s-4-2-5-6zM24 36v6M16 52h16l-3-10H19zM24 2l1.8 4 4.2.4-3.2 2.8 1 4.1L24 11l-3.8 2.3 1-4.1L18 6.4l4.2-.4z"/>',
};
const pehar2 = (m, osvojen) => `<svg class="veliki-pehar${osvojen ? ' osvojen' : ''}" viewBox="0 0 48 56" aria-hidden="true">${PEHARI[m]}</svg>`;

const danaDoStarta = () => Math.max(0, danaIzmedju(danasKljuc(), `${GODINA.PRVA}-01-01`));
const opisSezone = () => {
  const c = S.ciljevi?.length || 0;
  const ciljeva = c ? `${c} ${mnozina(c, 'cilj', 'cilja', 'ciljeva')}` : 'upiši ciljeve';
  return danaDoStarta() ? `${ciljeva} · za ${danaDoStarta()} ${mnozina(danaDoStarta(), 'dan', 'dana', 'dana')}` : ciljeva;
};

const redKoraka = (k, ura, uz = '') => `<li class="stavka"><label><input type="checkbox" id="c-${esc(k.id)}" data-korak="${esc(k.id)}"${ura.has(k.id) ? ' checked' : ''}>
  <span><span class="tekst">${esc(k.text)}</span>${uz ? `<span class="sivo sez-uz">${esc(uz)}</span>` : ''}</span></label></li>`;

// Na strani Danas: sledeći korak svakog cilja, od 1. januara. Štikliran danas ostaje tu do ponoći.
function kartaKoraka() {
  const danas = danasKljuc();
  if (danas < `${GODINA.PRVA}-01-01`) return '';
  const ura = GODINA.uradjeni(S.done);
  const redovi = (S.ciljevi || []).flatMap((c) => {
    const danasnji = c.koraci.filter((k) => k.id in (S.done[danas] || {}));
    const k = GODINA.sledeci(c, ura);
    return [...danasnji, ...(k && !danasnji.length ? [k] : [])].map((x) => redKoraka(x, ura, c.ime));
  });
  return redovi.length ? `<section class="karta"><header><h2>Koraci sezone</h2><button class="akcija slaba" data-akcija="tab" data-v="sezona">Ciljevi</button></header><ul>${redovi.join('')}</ul></section>` : '';
}

function stranaSezone() {
  const danas = danasKljuc();
  const god = GODINA.godinaZa(danas);
  const ciljevi = S.ciljevi || [];
  const ura = GODINA.uradjeni(S.done);
  const poeni = GODINA.poeni(S.sezone, god);
  const uredi = uredjuje === 'ciljevi';
  const x = (v, sta) => (uredi ? `<button class="x" data-akcija="obrisiCilj" data-v="${esc(v)}" aria-label="Obriši: ${esc(sta)}">${ik('x')}</button>` : '');
  const cilj = (c) => {
    const n = c.koraci.filter((k) => ura.has(k.id)).length;
    return `<div class="sez-cilj"><h3><span class="raste">${esc(c.ime)}</span>${c.koraci.length ? `<small>${n}/${c.koraci.length}</small>` : ''}${x(c.id, c.ime)}</h3>
      ${c.koraci.length ? `<div class="staza ti" style="--p:${(n / c.koraci.length) * 100}%"><i></i></div>
      <ul>${c.koraci.map((k) => (uredi ? `<li class="stavka"><label><span><span class="tekst">${esc(k.text)}</span></span></label>${x(k.id, k.text)}</li>` : redKoraka(k, ura))).join('')}</ul>` : ''}
      <form class="red" data-forma="korak" data-cilj="${esc(c.id)}"><input name="tekst" id="korak-${esc(c.id)}" enterkeyhint="done" placeholder="Sledeći mali korak…" aria-label="Novi korak za: ${esc(c.ime)}" maxlength="120" autocomplete="off" required><button class="ikona" aria-label="Dodaj korak">${ik('plus')}</button></form></div>`;
  };
  const turnir = ([m, v]) => {
    const z = S.sezone?.[`${god}-${m}`];
    const medalja = z?.medalja && z.medalja !== 'nista' ? z.medalja : null;
    return `<li>${pehar2(m, medalja)}<span class="raste"><b>${v.ime}</b><span class="sivo">${v.mesec}, ${v.gde}</span></span><span class="sivo">${medalja || (z?.medalja ? 'bez medalje' : 'čeka')}</span></li>`;
  };
  return `${nazad('nivo', 'Meč', `Sezona ${god}`)}
    <p class="sivo">${danaDoStarta() ? `Kreće 1. januara, za ${danaDoStarta()} ${mnozina(danaDoStarta(), 'dan', 'dana', 'dana')}. Ciljeve možeš da upišeš već sada.` : poeni ? `${poeni} poena na listi · ${GODINA.naListi(poeni)}` : 'Na rang listi si posle prve medalje.'}</p>
    <section class="deo">${glavaDela('Ciljevi', ciljevi.length ? `<small>${ciljevi.length} od ${GODINA.NAJVISE_CILJEVA}</small>` : '', ciljevi.length ? 'ciljevi' : '')}
      ${ciljevi.length ? ciljevi.map(cilj).join('') : '<p class="sivo">Upiši tri do pet stvari koje hoćeš do kraja godine. Svaku razbij na male korake: sledeći korak stoji na strani Danas.</p>'}
      ${ciljevi.length < GODINA.NAJVISE_CILJEVA ? `<form class="red sez-novi" data-forma="cilj"><input name="tekst" id="novi-cilj" enterkeyhint="done" placeholder="${ciljevi.length ? 'Još jedan cilj…' : 'Moj prvi cilj…'}" aria-label="Novi cilj" maxlength="60" autocomplete="off" required><button class="glavno ikona" aria-label="Dodaj cilj">${ik('plus')}</button></form>` : ''}</section>
    <section class="deo"><h2>Veliki turniri <small>nose duplo</small></h2><ul class="tabelica sez-veliki">${Object.entries(GODINA.VELIKI).map(turnir).join('')}</ul>
      <p class="sivo">Ostalih osam meseci su obični kupovi. Zlato nosi 1000 poena, srebro 600, bronza 360, a veliki turnir duplo.</p></section>`;
}

// Kvačica na koraku: korak uđe u današnji plan kao urađen (poen i sve ostalo važe kao za svaku stavku), a skidanje ga vraća.
function korakSezone(el) {
  const id = el.dataset.korak;
  const danas = danasKljuc();
  if (el.checked) {
    const tekst = (S.ciljevi || []).flatMap((c) => c.koraci).find((k) => k.id === id)?.text;
    if (!tekst) return;
    const nivoPre = nivoZa(ukupnoXp(S)).i;
    if (!(S.tasks[danas] ??= []).some((t) => t.id === id)) S.tasks[danas].push({ id, text: tekst, time: '', tezina: 1 });
    uradi(danas, [{ id, text: tekst }]);
    pusti('pok');
    haptika();
    letiLoptica(el.closest('li').getBoundingClientRect());
    const gem = osvezi();
    nagradi(nivoPre);
    if (!gem) poruka('Korak je tvoj. +1 poen.');
    return;
  }
  // skida se samo današnje: raniji dani su gotovi, njihov poen i rezultat ostaju
  if (!(id in (S.done[danas] || {}))) {
    const kad = Object.keys(S.done).find((k) => id in S.done[k]);
    osvezi();
    return kad && poruka(`Urađen je ${kratko(kad)}; ako je greška, skini ga na tom danu.`);
  }
  delete S.done[danas][id];
  delete S.tez?.[danas]?.[id];
  if (S.tasks[danas]) S.tasks[danas] = S.tasks[danas].filter((t) => t.id !== id);
  osvezi();
}

function dodajCilj(tekst) {
  S.ciljevi ??= [];
  if (S.ciljevi.length < GODINA.NAJVISE_CILJEVA) S.ciljevi.push({ id: `c-${noviId()}`, ime: tekst, koraci: [] });
  osvezi();
  $('novi-cilj')?.blur();
}
function dodajKorak(ciljId, tekst) {
  const c = S.ciljevi?.find((x) => x.id === ciljId);
  if (c && c.koraci.length < GODINA.NAJVISE_KORAKA) c.koraci.push({ id: `k-${noviId()}`, text: tekst });
  osvezi();
  const polje = $(`korak-${ciljId}`);
  if (polje) { polje.value = ''; polje.focus({ preventScroll: true }); }
}
// briše cilj ili korak; već osvojeni poeni i istorija ostaju
function obrisiCilj(id) {
  const c = S.ciljevi.find((x) => x.id === id);
  if (!confirm(c ? `Obrisati cilj „${c.ime}“ i njegove korake?` : 'Obrisati ovaj korak?')) return;
  S.ciljevi = S.ciljevi.filter((x) => x.id !== id).map((x) => ({ ...x, koraci: x.koraci.filter((k) => k.id !== id) }));
  if (!S.ciljevi.length) uredjuje = null;
  osvezi();
}
