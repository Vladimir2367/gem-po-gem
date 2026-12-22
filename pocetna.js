'use strict';
// Početna strana i ormar: lik na stadionu sa TV semaforom, klizač za sledeću stavku, kartice četiri dela dana,
// prevlačenje treninga na drugi dan, brojčanik za san, presvlačenje i paketi. Skripta iz index.html dolazi posle ovog fajla,
// pa se S, ik, esc, crtaj… koriste tek u pozivu.

// ---------- scena: stadion, živ lik i rezultat dana ----------
// #scena je stalan element (van #prikaz), da se 3D platno ne premešta pri svakom crtanju.
const SLIKA_LIKA = 'gem-lik'; // baza sa mirnom slikom lika i sličicama za teren, u odeći koju sad nosi
const bazaLika = () => new Promise((da, ne) => { const r = indexedDB.open(SLIKA_LIKA, 1); r.onupgradeneeded = () => r.result.createObjectStore('slike'); r.onsuccess = () => da(r.result); r.onerror = () => ne(r.error); });
const slikaLika = async (sta, vrednost) => {
  const b = await bazaLika();
  return new Promise((da, ne) => { const t = b.transaction('slike', vrednost ? 'readwrite' : 'readonly').objectStore('slike'); const r = vrednost ? t.put(vrednost, sta) : t.get(sta); r.onsuccess = () => da(r.result); r.onerror = () => ne(r.error); });
};
const auraSada = () => ORMAR.AURE.find(([id]) => id === S.ormar.aura)[2];
const stadionSada = () => (S.ormar.stadion === 'noc' ? 'noc' : teren);
const izgledLika = () => ({ odelo: ORMAR.odelo(S.ormar), misici: snagaSada(), umor: umorLika(S, danasKljuc()), kosa: kosaSada() });
const kljucIzgleda = (i) => JSON.stringify([i.odelo, Object.values(i.misici).map((x) => Math.round(x * 20)), Math.round(i.kosa * 10)]);

let kljucScene = '';
let presvuceno = null; // vrsta komada koji je upravo obučen, da zasija
function osveziScenu() {
  const el = $('scena');
  const danas = danasKljuc();
  const vidi = (tab === 'danas' && izabran === danas) || tab === 'ormar' || tab === 'nivo';
  el.hidden = !vidi;
  if (!vidi) { kljucScene = ''; return; }
  el.dataset.gde = tab;
  const slika = `lik3d/stadioni/${stadionSada()}-kartica.webp`;
  const st = el.querySelector('.stadion');
  if (st.getAttribute('src') !== slika) st.src = slika;
  $('scena-vrh').innerHTML = tab === 'danas' ? vrhScene(danas) : tab === 'ormar' ? `<button class="okruglo" data-akcija="tab" data-v="danas" aria-label="Nazad na Danas">${ik('levo')}</button><span class="niz"><b>${Object.keys(S.ormar.ima).length}</b> od ${ORMAR.KOMADI.length}</span>` : '';
  $('scena-dno').innerHTML = tab === 'danas' ? tvSemafor(danas) : '';
  if (!$('prozor').open || !$('prozor').querySelector('.avatar')) oziviScenu();
}
async function oziviScenu() {
  const el = $('scena-lik');
  const izgled = izgledLika();
  const st = { ...izgled, stav: S.ormar.potez === 'ponos' ? 'ponos' : 'stoji', potez: S.ormar.potez, aura: auraSada(), sija: S.ormar.aura !== 'zuta', x: tab === 'danas' ? 0.34 : 0, ugao: tab === 'danas' ? -0.16 : 0.3 };
  const kljuc = JSON.stringify([st, tab]);
  if (kljuc === kljucScene && el.classList.contains('zivo')) return;
  kljucScene = kljuc;
  const novo = presvuceno;
  presvuceno = null;
  if (!('DecompressionStream' in window) || navigator.connection?.saveData) return; // ostaje mirna slika
  try {
    await new Promise((r) => { requestAnimationFrame(() => { setTimeout(r, 60); }); }); // prvo da se strana prikaže, pa 3D
    if (kljucScene !== kljuc) return;
    const m = await import('./lik3d/scena.js');
    while (igraSe && el.isConnected) await new Promise((r) => { setTimeout(r, 200); });
    if (kljucScene !== kljuc || el.closest('[hidden]')) return;
    await m.ozivi(el, st, novo, () => { if (tab === 'danas') setTimeout(() => zapamtiLika(m, izgled), 900); });
  } catch (g) { console.warn('3D lik nije učitan', g); }
}
// Mirna slika za sledeće otvaranje: dok se 3D učitava, vidi se lik u odeći koju stvarno nosi.
async function zapamtiLika(m, izgled) {
  const k = kljucIzgleda(izgled);
  try {
    if ((await slikaLika('kljuc')) === k || tab !== 'danas' || document.hidden) return;
    const b = await m.snimak();
    if (b) { await slikaLika('lik', b); await slikaLika('kljuc', k); }
  } catch { /* bez baze ostaje početna slika */ }
}
async function pokaziMirnuSliku() {
  try { const b = await slikaLika('lik'); if (b) $('scena-lik').querySelector('.lik').src = URL.createObjectURL(b); } catch { /* početna slika */ }
}
const potezLika = (sta) => { if (!$('scena').hidden && scrollY < 420) import('./lik3d/scena.js').then((m) => m.dodir(sta), () => {}); };

function vrhScene(danas) {
  const [, m, d] = danas.split('-').map(Number);
  const niz = nizGemova(S, danas);
  return `<div class="naslov-dana"><h1>${DANI[danUNedelji(danas)]}</h1><span>${d}. ${MESECI[m - 1]}</span>
      <input type="date" id="datum" value="${danas}" aria-label="Izaberi dan" data-akcija="kalendar"></div>
    <div class="scena-desno">${niz > 1 ? `<span class="niz"><b>${niz}</b> zaredom</span>` : ''}
      <button class="okruglo" data-akcija="tab" data-v="ormar" aria-label="Ormar">${ik('majica')}</button></div>`;
}
// TV semafor kao u prenosu: red po igraču, gemovi nedelje i poeni današnjeg gema.
function tvSemafor(danas) {
  const g = gemDana(S, danas);
  const set = setNedelje(S, danas);
  if (!g) return '<p class="tv-pauza">Tajm-aut: danas se ne igra.</p>';
  const osvojen = Boolean(S.gemovi?.[danas]);
  const red = (ko, ime) => `<tr class="${ko}"><th scope="row">${ko === 'ti' ? ik('lopta', 'mala') : ''}${ime}</th><td>${set[ko]}</td><td class="tv-poen"><b data-gem="${ko}">${osvojen && ko === 'ti' ? 'GEM' : POENI_GEMA[Math.min(3, g[ko])]}</b></td></tr>`;
  const paketi = neotvoreniPaketi().length;
  return `<button class="tv" data-akcija="oGemu" aria-label="Gem dana: ti ${osvojen ? 'gem' : POENI_GEMA[Math.min(3, g.ti)]}, Stari ja ${POENI_GEMA[Math.min(3, g.pro)]}. Kako se osvaja?">
      <table aria-hidden="true"><tbody>${red('ti', 'Ti')}${red('pro', 'Stari ja')}</tbody></table></button>
    ${paketi ? `<button class="paket-poziv" data-akcija="paket">${ik('paket')}Otvori paket${paketi > 1 ? ` (${paketi})` : ''}</button>` : ''}`;
}
function prozorGema() {
  const g = gemDana(S, danasKljuc());
  if (!g) return;
  const opis = { jutro: 'cela jutarnja lista', trening: 'bar dve trećine vežbi', oporavak: 'dan odmora: san od 7 sati', navike: 'bar pola liste „Umesto skrola“', plan: 'bar dve trećine plana dana' };
  prozor(`<h1 tabindex="-1" autofocus>Gem dana</h1><p class="sivo">Četiri dela dana su četiri poena. Kad ih skupiš, gem je tvoj i stiže paket za ormar.</p>
    <ul class="gem-delovi">${g.delovi.map((d) => `<li class="${d.ima ? 'ima' : ''}"><i></i><span class="raste"><b>${d.ime}</b><span class="sivo">${opis[d.id]}</span></span><b>${d.id === 'oporavak' ? trajanje(d.ura) : `${d.ura}/${d.od}`}</b></li>`).join('')}</ul>
    <p class="sivo">Stari ja uzima poen za svakih pola sata skrola. Ako stigne do 40 : 40, gem je tvoj samo ako uradiš baš sve.</p>
    <button class="siroko" data-akcija="zatvori">Jasno</button>`);
  $('prozor').classList.add('list');
}

// Osvojen gem: jednom dnevno. Lik slavi, a paket čeka na semaforu dok ga ne otvoriš.
function proveriGem() {
  const danas = danasKljuc();
  if (S.gemovi?.[danas] || !gemDana(S, danas)?.tvoj) return false;
  (S.gemovi ??= {})[danas] = true;
  sacuvaj();
  crtaj();
  const niz = nizGemova(S, danas);
  setTimeout(() => {
    if ($('prozor').open || $('teretana').open) return;
    scrollTo({ top: 0, behavior: mirno ? 'auto' : 'smooth' });
    konfete(60);
    pusti('nivo');
    haptika();
    sudija('Game.');
    potezLika(S.ormar.potez);
    poruka(`Gem je tvoj${niz > 1 ? `, ${niz}. zaredom` : ''}! Paket te čeka na semaforu.`);
  }, mirno ? 0 : 900);
  return true;
}

// ---------- klizač: jedna po jedna stavka, prevlačenjem loptice preko terena ----------
const LOPTA_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="lg" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#f3ff8a"/><stop offset=".55" stop-color="#d9f04a"/><stop offset="1" stop-color="#a5bd1f"/></radialGradient></defs><circle cx="24" cy="24" r="23" fill="url(#lg)"/><path d="M7.500 9.500c8.500 7 8.500 22 0 29M40.500 9.500c-8.500 7-8.500 22 0 29" fill="none" stroke="#fbfdf0" stroke-width="3"/></svg>';
function klizac(s, u) {
  const st = sledecaStavka(s, u);
  const trening = s.training.some((t) => !(t.id in u));
  if (!st && !trening) return `<div class="klizac gotov"><span class="klizac-tekst">${ik('kvacica')}Sve je odrađeno</span></div>`;
  const tekst = st ? st.text : ucitajT() ? 'Nastavi trening' : 'Kreni trening';
  return `<div class="klizac" data-klizac="${st ? esc(st.id) : 'trening'}">
    <span class="klizac-tekst"><small>${st ? (st.time ? esc(st.time) : 'Sledeće') : 'Na redu'}</small><b>${esc(tekst)}</b></span>
    <span class="klizac-trag"></span>
    <button class="klizac-lopta" aria-label="${st ? 'Završi' : 'Otvori'}: ${esc(tekst)}">${LOPTA_SVG}</button></div>`;
}
function zavrsiKlizac(el) {
  const id = el.dataset.klizac;
  const od = el.querySelector('.klizac-lopta').getBoundingClientRect();
  if (id === 'trening') return AKCIJE.teretana();
  const c = $(`c-${id}`);
  if (!c || c.checked) return;
  c.checked = true;
  c.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { od } }));
}
(() => {
  let v = null; // { el, lopta, x0, dx, put, kvrc }
  document.addEventListener('pointerdown', (e) => {
    const lopta = e.target.closest?.('.klizac-lopta');
    if (!lopta || e.button) return;
    const el = lopta.parentElement;
    v = { el, lopta, x0: e.clientX, dx: 0, put: el.clientWidth - lopta.offsetWidth - 12, kvrc: 0 };
    lopta.setPointerCapture(e.pointerId);
    el.classList.add('vuce');
  });
  document.addEventListener('pointermove', (e) => {
    if (!v) return;
    v.dx = Math.max(0, Math.min(v.put, e.clientX - v.x0));
    v.el.style.setProperty('--dx', `${v.dx}px`);
    v.el.style.setProperty('--u', (v.dx / v.put).toFixed(3));
    const k = Math.floor((v.dx / v.put) * 6);
    if (k !== v.kvrc) { v.kvrc = k; haptika(); }
  });
  const pusti_ = () => {
    if (!v) return;
    const { el, dx, put } = v;
    v = null;
    el.classList.remove('vuce');
    if (dx > put * 0.82) { el.style.setProperty('--dx', `${put}px`); el.style.setProperty('--u', 1); return zavrsiKlizac(el); }
    el.style.setProperty('--dx', '0px');
    el.style.setProperty('--u', 0);
    if (dx < 6) el.animate?.([{ translate: '0 0' }, { translate: '9px 0' }, { translate: '0 0' }], { duration: 320, easing: 'ease-out' }); // dodir pokaže kuda se vuče
  };
  document.addEventListener('pointerup', pusti_);
  document.addEventListener('pointercancel', pusti_);
  document.addEventListener('keydown', (e) => { const l = e.target.closest?.('.klizac-lopta'); if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); zavrsiKlizac(l.parentElement); } });
})();

// ---------- pločice: dodir ih napuni, voda se stvarno puni ----------
const IKONE_STAVKI = [
  [/vod[aeu]|čaš/i, 'voda'], [/umij|tuš|kupa|oper/i, 'kap'], [/čita|knjig|strana/i, 'knjiga'], [/šeta|peške|koraka/i, 'koraci'], [/suplement|vitamin|kreatin|tablet/i, 'pilula'],
  [/krevet|posteljin/i, 'krevet'], [/plan|napiši|zapiši|piši|dnevnik/i, 'olovka'], [/uči|jezik|englesk|gradiv|reči|stvar/i, 'sijalica'], [/zgib|sklek|čuč|plank|trbuš|isteg|istez|vežb/i, 'trening'],
  [/slatk|obrok|voć|protein|šećer|doruč|ruč/i, 'jabuka'], [/muzik|album|gitar|slušaj/i, 'nota'], [/pozovi|javi/i, 'slusalica'], [/sud|sob|pospre|usis|praš|veš|smeć|đubr/i, 'metla'],
  [/telefon|skrol|ekran/i, 'telefon'], [/diši|udah|medit|prozor|nebo|vazduh/i, 'vetar'],
];
const ikonaStavke = (t) => IKONE_STAVKI.find(([r]) => r.test(t))?.[1] || 'mec';
const plocice = (stavke, u, buducnost) => `<div class="plocice">${stavke.map((s) => {
  const tekst = u[s.id] ?? s.text;
  const ikona = ikonaStavke(tekst);
  return `<label class="plocica" data-ik="${ikona}"><input type="checkbox" id="c-${esc(s.id)}" data-id="${esc(s.id)}" data-text="${esc(tekst)}"${s.id in u ? ' checked' : ''}${buducnost ? ' disabled' : ''}>
    ${ik(ikona)}<span>${esc(tekst)}</span>${(s.tezina ?? 1) > 1 ? `<small>${s.tezina} poena</small>` : ''}</label>`;
}).join('')}</div>`;

// Kartica jednog dela dana: prsten postane loptica kad je poen osvojen, a cela kartica dobije boju terena.
const karta = (d, telo, { podnaslov = '', kljuc = '', klasa = '' } = {}) => `<section class="karta ${klasa}${d.ima ? ' osvojena' : ''}" data-deo="${d.id}">
  <header><i class="poen-znak" role="img" aria-label="${d.ima ? 'Poen je osvojen' : 'Poen čeka'}"></i><h2>${d.ime}${podnaslov ? `<small>${podnaslov}</small>` : ''}</h2>
    ${d.od && d.id !== 'oporavak' && d.id !== 'san' ? `<span class="karta-mera">${d.ura}<small>/${d.od}</small></span>` : ''}
    ${kljuc ? `<button class="akcija slaba" data-akcija="uredi" data-v="${kljuc}" aria-pressed="${uredjuje === kljuc}">${uredjuje === kljuc ? 'Gotovo' : 'Uredi'}</button>` : ''}</header>${telo}</section>`;

// ---------- trening dana i prevlačenje na drugi dan ----------
const GRUPE_TRENINGA = { Grudi: 'Grudi', Leđa: 'Leđa', 'Prednje rame': 'Ramena', 'Bočno rame': 'Ramena', 'Zadnje rame': 'Ramena', Biceps: 'Ruke', Triceps: 'Ruke', Podlaktice: 'Ruke', 'Prednja loža': 'Noge', 'Zadnja loža': 'Noge', Zadnjica: 'Noge', Listovi: 'Noge', 'Donja leđa': 'Leđa', Stomak: 'Stomak' };
function imeTreninga(k) {
  const z = {};
  for (const t of stavkeDana(k).training) {
    const m = meraZa(tekstZa(t, k));
    const g = m && GRUPE_TRENINGA[misiciVezbe(imeVezbe(tekstZa(t, k)), S.misici)?.[0]];
    if (g) z[g] = (z[g] || 0) + m.serije;
  }
  const [a, b] = Object.entries(z).sort((x, y) => y[1] - x[1]);
  return !a ? 'Trening' : b && b[1] > a[1] * 0.45 ? `${a[0]} i ${b[0].toLowerCase()}` : a[0];
}
const mozeDaSePomeri = (k) => k >= danasKljuc() && stavkeDana(k).training.some((t) => !(t.id in (S.done[k] || {})));
// Dani od `od` do nedelje; trening je pločica koja se prevlači na drugi dan.
function trakaDana(od) {
  const danas = danasKljuc();
  const kraj = pomeri(od, 6 - danUNedelji(od));
  const dani = [];
  for (let k = od; k <= kraj; k = pomeri(k, 1)) dani.push(k);
  return `<div class="traka-dana" style="--n:${dani.length}">${dani.map((k) => {
    const tr = stavkeDana(k).training;
    const n = tr.filter((t) => t.id in (S.done[k] || {})).length;
    const cip = !tr.length ? '' : `<${mozeDaSePomeri(k) ? `button class="cip" data-cip="${k}" aria-label="${imeTreninga(k)}, ${DANI[danUNedelji(k)]}. Prevuci na drugi dan ili dodirni da izabereš."` : `span class="cip stoji${n === tr.length ? ' uradjen' : ''}"`}>${n === tr.length ? ik('kvacica', 'mala') : ''}<span>${imeTreninga(k).split(' i ').join('<br>')}</span></${mozeDaSePomeri(k) ? 'button' : 'span'}>`;
    return `<div class="slot${k === danas ? ' sad' : ''}${k < danas ? ' prosao' : ''}" data-dan="${k}"><b>${k === danas ? 'Danas' : DANI[danUNedelji(k)].slice(0, 3)}</b>${cip}</div>`;
  }).join('')}</div>`;
}
function prebaciTrening(od, na) {
  if (od === na || na < danasKljuc()) return;
  const pre = S.pomereno;
  const ime = imeTreninga(od);
  S.pomereno = pomeriTrening(S, od, na);
  if (ucitajT()) localStorage.removeItem(TERETANA);
  osvezi();
  haptika();
  pusti('pok');
  vratiPotez = () => { if (pre) S.pomereno = pre; else delete S.pomereno; osvezi(); poruka('Vraćeno kako je bilo.'); };
  poruka(`${ime}: ${na === pomeri(danasKljuc(), 1) ? 'sutra' : na === danasKljuc() ? 'danas' : DANI[danUNedelji(na)].toLowerCase()}. Danas za to nema kazne. <button class="akcija jaka" data-akcija="vratiPotez">Vrati</button>`, true);
}
let vratiPotez = null;
function prozorPrebaci(od) {
  const danas = danasKljuc();
  const dani = [];
  for (let k = danas; k <= pomeri(od, 6 - danUNedelji(od)); k = pomeri(k, 1)) if (k !== od) dani.push(k);
  prozor(`<h1 tabindex="-1" autofocus>${imeTreninga(od)}</h1><p class="sivo">Kad ti odgovara? Ako je tog dana već trening, on ide dan kasnije.</p>
    ${dani.length ? redovi(...dani.map((k) => poziv('prebaci', stavkeDana(k).training.length ? 'trening' : 'dan', k === danas ? 'Danas' : k === pomeri(danas, 1) ? 'Sutra' : DANI[danUNedelji(k)], stavkeDana(k).training.length ? imeTreninga(k) : 'slobodno', '', `data-od="${od}" data-na="${k}"`))) : '<p>Nedelja je poslednji dan ove nedelje, pa nema kud dalje.</p>'}
    <button class="siroko" data-akcija="zatvori">Otkaži</button>`);
  $('prozor').classList.add('list');
}
(() => {
  let v = null; // { cip, od, x0, y0, meta, pokrenut }
  const slotIspod = (e) => { v.cip.style.pointerEvents = 'none'; const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot'); v.cip.style.pointerEvents = ''; return s && s.dataset.dan >= danasKljuc() && v.cip.closest('.traka-dana').contains(s) ? s : null; };
  document.addEventListener('pointerdown', (e) => {
    const cip = e.target.closest?.('button.cip');
    if (!cip || e.button) return;
    v = { cip, od: cip.dataset.cip, x0: e.clientX, y0: e.clientY, meta: null, pokrenut: false };
    cip.setPointerCapture(e.pointerId);
  });
  document.addEventListener('pointermove', (e) => {
    if (!v) return;
    const dx = e.clientX - v.x0;
    const dy = e.clientY - v.y0;
    if (!v.pokrenut) { if (Math.hypot(dx, dy) < 7) return; v.pokrenut = true; v.cip.classList.add('nosim'); haptika(); }
    v.cip.style.translate = `${dx}px ${dy}px`;
    const s = slotIspod(e);
    if (s !== v.meta) { v.meta?.classList.remove('meta'); s?.classList.add('meta'); v.meta = s; if (s) haptika(); }
  });
  const kraj = (e) => {
    if (!v) return;
    const { cip, od, meta, pokrenut } = v;
    v = null;
    meta?.classList.remove('meta');
    cip.classList.remove('nosim');
    if (!pokrenut) return e.type === 'pointerup' && prozorPrebaci(od);
    if (meta && meta.dataset.dan !== od && e.type === 'pointerup') return prebaciTrening(od, meta.dataset.dan);
    const od_ = cip.style.translate;
    cip.style.translate = '';
    if (!mirno) cip.animate([{ translate: od_ }, { translate: '0 0' }], { duration: 320, easing: 'cubic-bezier(.34, 1.4, .64, 1)' });
  };
  document.addEventListener('pointerup', kraj);
  document.addEventListener('pointercancel', kraj);
})();

function kartaTreninga(d, s, u) {
  const k = izabran;
  const danas = danasKljuc();
  const vezbi = s.training.filter((t) => meraZa(tekstZa(t, k))).length;
  const gotovo = s.training.every((t) => t.id in u);
  const jos = pomeri(k, 6 - danUNedelji(k)) > k && mozeDaSePomeri(k);
  return karta({ ...d, ime: imeTreninga(k) }, `
    ${gotovo ? '<p class="karta-red">Odrađeno. Mišići rastu dok spavaš.</p>' : k === danas ? `<button class="glavno siroko kreni" data-akcija="teretana">${ik('start')}${ucitajT() ? 'Nastavi trening' : 'Kreni trening'}</button>` : ''}
    ${jos ? `<p class="sivo karta-savet">Nemaš vremena? Prevuci trening na drugi dan.</p>${trakaDana(k)}` : ''}`, { podnaslov: `${vezbi} ${mnozina(vezbi, 'vežba', 'vežbe', 'vežbi')}`, klasa: 'karta-trening' });
}

// ---------- brojčanik za san: luk od 4 do 10 sati, kazaljka se vuče prstom ----------
const SAN_OD = 240;
const SAN_DO = 600;
function brojcanikSna(k) {
  const san = S.time[k]?.san || 0;
  const u = san ? Math.min(1, Math.max(0, (san - SAN_OD) / (SAN_DO - SAN_OD))) : 0;
  const crte = Array.from({ length: 49 }, (_, i) => {
    const a = Math.PI * (1 - i / 48);
    const dug = i % 8 === 0;
    const r = dug ? 96 : 102;
    return `<path data-i="${i}" class="${san && i / 48 <= u ? 'puna' : ''}${dug ? ' duga' : ''}" d="M${(140 + r * Math.cos(a)).toFixed(1)} ${(128 - r * Math.sin(a)).toFixed(1)}L${(140 + 116 * Math.cos(a)).toFixed(1)} ${(128 - 116 * Math.sin(a)).toFixed(1)}"/>`;
  }).join('');
  const cilj = Math.PI * (1 - (SAN_CILJ - SAN_OD) / (SAN_DO - SAN_OD));
  return `<div class="brojcanik" data-san="${k}" role="slider" tabindex="0" aria-label="San" aria-valuemin="4" aria-valuemax="10" aria-valuenow="${(san / 60).toFixed(2)}" aria-valuetext="${san ? trajanje(san) : 'nije upisano'}">
    <svg viewBox="0 0 280 150" aria-hidden="true"><g class="crte">${crte}</g><text x="${(140 + 128 * Math.cos(cilj)).toFixed(0)}" y="${(128 - 128 * Math.sin(cilj)).toFixed(0)}" class="cilj-sna">7</text>
      <g class="kazaljka" style="--a:${(-90 + u * 180).toFixed(1)}deg"${san ? '' : ' hidden'}><circle cx="140" cy="30" r="8"/></g></svg>
    <p class="san-broj"><b>${san ? trajanje(san) : '–'}</b><span>${san ? (san >= SAN_CILJ ? 'odmoran' : `do 7 sati fali ${trajanje(SAN_CILJ - san)}`) : 'prevuci da upišeš san'}</span></p></div>`;
}
(() => {
  let v = null; // { el, san }
  const uMinute_ = (e) => {
    const r = v.el.querySelector('svg').getBoundingClientRect();
    const a = Math.atan2(r.top + (128 / 150) * r.height - e.clientY, e.clientX - (r.left + r.width / 2));
    const u = Math.min(1, Math.max(0, 1 - (a < -Math.PI / 2 ? Math.PI : Math.max(0, a)) / Math.PI));
    return Math.round((SAN_OD + u * (SAN_DO - SAN_OD)) / 15) * 15;
  };
  const crtaj_ = (san) => {
    if (san === v.san) return;
    v.san = san;
    haptika();
    const u = (san - SAN_OD) / (SAN_DO - SAN_OD);
    v.el.querySelectorAll('.crte path').forEach((p) => p.classList.toggle('puna', p.dataset.i / 48 <= u + 1e-6));
    const kz = v.el.querySelector('.kazaljka');
    kz.removeAttribute('hidden');
    kz.style.setProperty('--a', `${-90 + u * 180}deg`);
    v.el.querySelector('.san-broj').innerHTML = `<b>${trajanje(san)}</b><span>${san >= SAN_CILJ ? 'odmoran' : `do 7 sati fali ${trajanje(SAN_CILJ - san)}`}</span>`;
  };
  const upisi_ = (k, san) => { dodajVreme('san', san - (S.time[k]?.san || 0), k); osvezi(); proveriGem(); };
  document.addEventListener('pointerdown', (e) => { const el = e.target.closest?.('.brojcanik'); if (!el || e.button || el.dataset.san > danasKljuc()) return; v = { el, san: 0 }; el.setPointerCapture(e.pointerId); crtaj_(uMinute_(e)); });
  document.addEventListener('pointermove', (e) => { if (v) crtaj_(uMinute_(e)); });
  const kraj = (e) => { if (!v) return; const { el, san } = v; v = null; if (e.type === 'pointerup') upisi_(el.dataset.san, san); else crtaj(); };
  document.addEventListener('pointerup', kraj);
  document.addEventListener('pointercancel', kraj);
  document.addEventListener('keydown', (e) => { const el = e.target.closest?.('.brojcanik'); const d = { ArrowLeft: -15, ArrowDown: -15, ArrowRight: 15, ArrowUp: 15 }[e.key]; if (!el || !d) return; e.preventDefault(); const k = el.dataset.san; upisi_(k, Math.min(SAN_DO, Math.max(SAN_OD, (S.time[k]?.san || SAN_CILJ - d) + d))); document.querySelector('.brojcanik')?.focus(); });
})();

// ---------- ormar ----------
let ormarVrsta = 'majica';
const neotvoreniPaketi = () => Object.keys(S.gemovi || {}).filter((k) => !S.ormar.paketi[k]).sort();
const gemovaUkupno = () => Object.keys(S.gemovi || {}).length;
const najduziNiz = () => { let naj = 0; let n = 0; let pre = null; for (const k of Object.keys(S.gemovi || {}).sort()) { n = pre && pomeri(pre, 1) === k ? n + 1 : 1; naj = Math.max(naj, n); pre = k; } return naj; };
function stranaOrmara() {
  const o = S.ormar;
  const ima = (id) => id in o.ima;
  const paketi = neotvoreniPaketi().length;
  const grupa = ORMAR.KOMADI.filter((k) => k.vrsta === ormarVrsta).sort((a, b) => ima(b.id) - ima(a.id));
  const izbor = (lista, polje, broj, jedinica) => `<div class="izbor-redovi">${lista.map((x) => { const otk = ORMAR.otkljucano(lista, x[0], broj); return `<button data-akcija="ormarIzbor" data-polje="${polje}" data-v="${x[0]}" aria-pressed="${o[polje] === x[0]}"${otk ? '' : ' disabled'}>${polje === 'aura' ? `<i style="background:${x[2]}"></i>` : ''}<span class="raste">${x[1]}</span><small>${o[polje] === x[0] ? 'izabrano' : otk ? '' : `${x.at(-1)} ${jedinica}`}</small></button>`; }).join('')}</div>`;
  return `<h1 class="vh">Ormar</h1>
    ${paketi ? `<button class="glavno siroko" data-akcija="paket">${ik('paket')}Otvori paket${paketi > 1 ? ` (${paketi})` : ''}</button>` : ''}
    <div class="vrste" role="tablist">${ORMAR.VRSTE.map(([v, ime]) => `<button role="tab" data-akcija="ormarVrsta" data-v="${v}" aria-selected="${v === ormarVrsta}">${ime}<small>${ORMAR.KOMADI.filter((k) => k.vrsta === v && ima(k.id)).length}</small></button>`).join('')}</div>
    <div class="komadi">${grupa.map((k) => (ima(k.id)
      ? `<button class="komad r${k.retkost}" data-akcija="obuci" data-id="${k.id}" aria-pressed="${o.nosi[k.vrsta] === k.id}">${ORMAR.slika(k)}<b>${k.ime}</b>${k.retkost > 1 ? `<small>${ORMAR.RETKOST[k.retkost]}</small>` : ''}</button>`
      : `<div class="komad nema r${k.retkost}">${ORMAR.slika(k)}<b>?</b><small>${ORMAR.RETKOST[k.retkost]}</small></div>`)).join('')}</div>
    <p class="sivo">Svaki osvojen gem dana donosi nov komad, a nivo ceo komplet.</p>
    <section class="deo"><h2>Stadion</h2><p class="sivo">Otključava se brojem osvojenih gemova: sada ${gemovaUkupno()}.</p>${izbor(ORMAR.STADIONI, 'stadion', gemovaUkupno(), 'gemova')}</section>
    <section class="deo"><h2>Potez posle gema</h2>${izbor(ORMAR.POTEZI, 'potez', gemovaUkupno(), 'gemova')}</section>
    <section class="deo"><h2>Aura <small>trag loptice i svetlo pod nogama</small></h2><p class="sivo">Otključava je najduži niz gemova: tvoj je ${najduziNiz()}.</p>${izbor(ORMAR.AURE, 'aura', najduziNiz(), 'zaredom')}</section>`;
}
function prozorPaketa() {
  const dan = neotvoreniPaketi()[0];
  if (!dan) return;
  const k = ORMAR.otvoriPaket(S.ormar, dan, nizGemova(S, dan));
  if (!k) { S.ormar.paketi[dan] = 'puno'; sacuvaj(); osvezi(); return poruka('Imaš baš sve iz ormara. Svaka čast.'); }
  const pre = { ...S.ormar.nosi };
  S.ormar.nosi[k.vrsta] = k.id;
  sacuvaj();
  $('scena').hidden || (kljucScene = '');
  prozor(`<div class="paket-scena r${k.retkost}"><div class="paket-kutija" aria-hidden="true">${ik('paket')}</div>
      <div class="avatar" data-novo="${k.vrsta}"><img class="stadion" src="lik3d/stadioni/${stadionSada()}-kartica.webp" alt=""></div></div>
    <p class="paket-retkost">${ORMAR.RETKOST[k.retkost]}</p><h1 tabindex="-1" autofocus>${k.ime}</h1><p class="sivo">${ORMAR.VRSTE.find(([v]) => v === k.vrsta)[1]} · gem dana, ${kratko(dan)}</p>
    <div class="red"><button data-akcija="paketOstavi">Ostavi u ormaru</button><button class="glavno" data-akcija="zatvori">Nosi danas</button></div>`);
  $('prozor').classList.add('paket');
  staroOdelo = pre;
  pusti(k.retkost === 3 ? 'pehar' : 'nivo');
  haptika();
  if (k.retkost > 1) konfete(k.retkost === 3 ? 90 : 40);
}
let staroOdelo = null;
