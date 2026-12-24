'use strict';
// San: ujutru jednom iskoči pitanje, a posle se upis (noć ili dremka) otvara iz reda „San“ na strani Danas. Ovde je i koliko si spreman za trening.
// Zbir noći i dremke je S.time[dan].san (logika.js), pa poeni, gem, duel i trener gledaju isti broj.

// Pita se od 4 do 15 h, dok san za danas nije upisan (i dok ne meri „Idem na spavanje“).
const trebaSan = (danas, sat) => !(S.time[danas]?.san > 0) && !S.tajmaut?.includes(danas) && sat >= 4 && sat < 15 && !S.spava;
const SAN_PITAN = 'gem-san-pitan'; // van S: dan kad je pitanje poslednji put iskočilo
function pitajSan() {
  const danas = danasKljuc();
  if (!trebaSan(danas, new Date().getHours()) || localStorage.getItem(SAN_PITAN) === danas || tab !== 'danas' || izabran !== danas || document.hidden || document.querySelector('dialog[open]')) return;
  localStorage.setItem(SAN_PITAN, danas);
  prozorSna(danas, 'noc', true);
}

// Lenjir ide tačno za prstom i staje čim prst stane: podeok je 5 minuta. Ništa se ne upisuje dok se ne dodirne „Upiši“.
const SNA = { noc: { od: 120, do: 780, ime: 'Noć' }, dremka: { od: 10, do: 180, ime: 'Dremka' } };
const SNA_KORAK = 5;
const SNA_PX = 13;
let nacrtSna = null; // { k, sta, min, uvod }
const pocetnoSna = (k, sta) => (sta === 'noc' ? nocDana(S, k) || obicnaNoc(S, k) || 450 : dremkaDana(S, k) || 90);
function prozorSna(k = izabran, sta = 'noc', uvod = false) {
  nacrtSna = { k, sta, min: pocetnoSna(k, sta), uvod };
  crtajSan();
  $('prozor').classList.add('list');
}
const opisSna = () => {
  const { k, sta, min } = nacrtSna;
  const ukupno = min + (sta === 'noc' ? dremkaDana(S, k) : nocDana(S, k));
  const sa = sta === 'noc' ? (dremkaDana(S, k) ? 'Sa dremkom ' : '') : 'Sa noći ';
  return ukupno >= SAN_CILJ ? `${sa ? `${sa}${trajanje(ukupno)}. ` : ''}Odmoran, +2 poena.` : `${sa ? `${sa}${trajanje(ukupno)}, do` : 'Do'} 7 sati fali ${trajanje(SAN_CILJ - ukupno)}.`;
};
// Sedam poslednjih noći kao stubići; današnji raste dok pomeraš lenjir.
function stubiciSna() {
  const { k, sta, min } = nacrtSna;
  const v = (m) => `${Math.min(100, m / 6).toFixed(1)}%`; // vrh je 10 sati, a crta na 7 je u stilu
  return `<div class="san-stubici" aria-hidden="true"><i class="san-cilj"></i>${Array.from({ length: 7 }, (_, i) => {
    const d = pomeri(k, i - 6);
    const sad = d === k;
    const n = sad && sta === 'noc' ? min : nocDana(S, d);
    const dr = sad && sta === 'dremka' ? min : dremkaDana(S, d);
    return `<div class="${sad ? 'sad' : ''}${n + dr >= SAN_CILJ ? ' dosta' : ''}"><span><b style="height:${v(n)}"></b><em style="height:${v(dr)}"></em></span><small>${DANI[danUNedelji(d)].slice(0, 2)}</small></div>`;
  }).join('')}</div>`;
}
function crtajSan() {
  const { k, sta, uvod } = nacrtSna;
  const danas = k === danasKljuc();
  const ima = sta === 'dremka' && dremkaDana(S, k);
  const n = (SNA[sta].do - SNA[sta].od) / SNA_KORAK + 1;
  const sat = new Date().getHours();
  prozor(`<h1 tabindex="-1" autofocus>${uvod ? (sat < 11 ? 'Dobro jutro. Koliko si spavao?' : 'Koliko si spavao noćas?') : danas ? 'San' : `San, ${kratko(k)}`}</h1>
    ${uvod || !(S.time[k]?.san > 0) ? '' : `<div class="prekidac" role="group" aria-label="Šta upisuješ">${Object.entries(SNA).map(([id, o]) => `<button data-akcija="sanSta" data-v="${id}" aria-pressed="${id === sta}">${o.ime}</button>`).join('')}</div>`}
    <div class="san-red"><button class="okruglo" data-san="-1" aria-label="Pet minuta manje">${ik('minus')}</button><p class="san-broj" aria-live="polite"></p><button class="okruglo" data-san="1" aria-label="Pet minuta više">${ik('plus')}</button></div>
    <div class="san-lenjir" role="slider" tabindex="0" aria-label="${sta === 'noc' ? 'San noću' : 'Dremka'}" aria-valuemin="${SNA[sta].od}" aria-valuemax="${SNA[sta].do}"><div class="san-traka" style="width:${(n - 1) * SNA_PX}px">${Array.from({ length: Math.floor((SNA[sta].do - Math.ceil(SNA[sta].od / 60) * 60) / 60) + 1 }, (_, i) => { const m = (Math.ceil(SNA[sta].od / 60) + i) * 60; return `<b style="left:${((m - SNA[sta].od) / SNA_KORAK) * SNA_PX}px">${m / 60}</b>`; }).join('')}</div></div>
    <p class="sivo san-opis"></p>
    <div class="san-nedelja"></div>
    <button class="glavno siroko" data-akcija="upisiSan"></button>
    ${sta === 'dremka' && danas && !S.drema ? `<button class="siroko" data-akcija="dremam">${ik('start')}Meri od sada</button>` : sta === 'dremka' && danas ? '<button class="siroko" data-akcija="dremkaOtkazi">Otkaži merenje dremke</button>' : ''}
    <button class="akcija slaba san-kraj" data-akcija="${ima ? 'dremkaBrisi' : 'zatvori'}" data-v="${k}">${ima ? 'Obriši dremku' : uvod ? 'Kasnije' : 'Zatvori'}</button>`);
  $('prozor').querySelector('.san-traka').style.setProperty('--faza', `${(((SNA[sta].od % 60) / SNA_KORAK) * SNA_PX)}px`);
  osveziSan(true);
}
function osveziSan(prvi) {
  const p = $('prozor');
  const { sta, min } = nacrtSna;
  p.querySelector('.san-broj').innerHTML = `<b>${trajanje(min)}</b>`;
  p.querySelector('.san-opis').textContent = opisSna();
  p.querySelector('[data-akcija=upisiSan]').textContent = `${sta === 'noc' ? 'Upiši' : 'Upiši dremku'} ${trajanje(min)}`;
  const l = p.querySelector('.san-lenjir');
  l.setAttribute('aria-valuenow', min);
  l.setAttribute('aria-valuetext', trajanje(min));
  l.firstElementChild.style.transform = `translate3d(${-((min - SNA[sta].od) / SNA_KORAK) * SNA_PX}px, 0, 0)`;
  if (prvi) { p.querySelector('.san-nedelja').innerHTML = stubiciSna(); return; }
  const v = (m) => `${Math.min(100, m / 6).toFixed(1)}%`;
  const sad = p.querySelector('.san-stubici .sad');
  sad.querySelector(sta === 'noc' ? 'b' : 'em').style.height = v(min);
  sad.classList.toggle('dosta', min + (sta === 'noc' ? dremkaDana(S, nacrtSna.k) : nocDana(S, nacrtSna.k)) >= SAN_CILJ);
}
function pomeriSan(min) {
  const { od, do: do_ } = SNA[nacrtSna.sta];
  const m = Math.max(od, Math.min(do_, Math.round(min / SNA_KORAK) * SNA_KORAK));
  if (m === nacrtSna.min) return;
  nacrtSna.min = m;
  haptika();
  osveziSan();
}
function upisiSan() {
  const { k, sta, min } = nacrtSna;
  $('prozor').close();
  if (sta === 'noc') upisiNoc(k, min); else upisiDremku(k, min);
}
// Šta piše u redu „San“ na strani Danas.
const stanjeSna = (k) => { const noc = nocDana(S, k); const dr = dremkaDana(S, k); return noc + dr ? `${trajanje(noc)}${dr ? ` + dremka ${trajanje(dr)}` : ''}` : 'upiši'; };
// Dan odmora: san je ceo poen, pa kartica pokazuje koliko fali; dodir otvara upis.
function odmorSna(k) {
  const san = S.time[k]?.san || 0;
  return `<button class="odmor-san" data-akcija="san" data-v="${k}"${k > danasKljuc() ? ' disabled' : ''}><b>${san ? trajanje(san) : 'Upiši san'}</b><span class="sivo">${san >= SAN_CILJ ? 'odmoran' : san ? `do 7 sati fali ${trajanje(SAN_CILJ - san)}` : 'od 7 sati je poen tvoj'}</span><i style="--p:${Math.min(1, san / SAN_CILJ)}"></i></button>`;
}
const redDremke = () => (S.drema ? poziv('dremkaKraj', 'sunce', 'Budan sam', `dremaš od ${new Date(S.drema).toTimeString().slice(0, 5)}`, 'na-redu') : '');

function javiSan(k, uvod) {
  osvezi();
  haptika();
  const san = S.time[k]?.san || 0;
  poruka(`${uvod} ${san >= SAN_CILJ ? 'Odmoran si, +2 poena.' : `Do 7 sati fali ${trajanje(SAN_CILJ - san)}.`}`);
  proveriGem();
}
function upisiNoc(k, min) {
  dodajVreme('san', min - nocDana(S, k), k);
  javiSan(k, `Noć: ${trajanje(min)}.`);
}
function upisiDremku(k, min) {
  const pre = dremkaDana(S, k);
  delete S.drema;
  S.dremka = { ...S.dremka, [k]: Math.max(pre, min) }; // prvo mesta za dremku, da je zbir ne odseče
  dodajVreme('san', min - pre, k);
  if (min > 0) S.dremka[k] = min; else delete S.dremka[k];
  if (min > pre) javiSan(k, `Dremka ${trajanje(min)}, ukupno ${trajanje(S.time[k].san)}.`); else osvezi();
}
function krajDremke() {
  const min = Math.round((Date.now() - S.drema) / 60000);
  if (min < 5) { delete S.drema; osvezi(); return poruka('Kraće od pet minuta se ne broji.'); }
  const k = danasKljuc();
  upisiDremku(k, dremkaDana(S, k) + Math.min(180, min));
}
// Zaboravljena štoperica dremke: posle četiri sata se gasi, bez upisa.
function proveriDremku() {
  if (!S.drema || Date.now() - S.drema < 4 * 36e5) return;
  delete S.drema;
  sacuvaj();
}

// Jedna rečenica uz dugme za trening: koliko si odmoran i šta trener sa tim radi.
function spremnost() {
  const san = S.time[danasKljuc()]?.san || 0;
  if (!san) return '<p class="sivo karta-savet">Upiši san, pa trener zna koliko si odmoran.</p>';
  if (san >= SAN_CILJ) return '<p class="sivo karta-savet">Odmoran si: trener kreće puno.</p>';
  const manje = Math.round(TRENER.kratakSan(san, {}) * 1000) / 10;
  return `<p class="sivo karta-savet">Spavao si ${trajanje(san)}: krećeš ${broj(manje)}% lakše${san < 300 ? ' i sa serijom manje na sporednim vežbama' : ''}, a prva serija pokaže pravo stanje.</p>`;
}

(() => {
  let v = null; // { x0, min0 } dok prst vuče lenjir
  let drzi = 0; // držanje dugmeta − ili + ponavlja korak
  const pusti_ = () => { v = null; clearTimeout(drzi); };
  document.addEventListener('pointerdown', (e) => {
    if (e.button || !nacrtSna) return;
    const l = e.target.closest?.('.san-lenjir');
    if (l) { v = { x0: e.clientX, min0: nacrtSna.min }; l.setPointerCapture(e.pointerId); return; }
    const d = e.target.closest?.('[data-san]');
    if (!d) return;
    const korak = () => pomeriSan(nacrtSna.min + SNA_KORAK * +d.dataset.san);
    korak();
    const jos = () => { korak(); drzi = setTimeout(jos, 110); };
    drzi = setTimeout(jos, 480);
  });
  document.addEventListener('pointermove', (e) => { if (v) pomeriSan(v.min0 - ((e.clientX - v.x0) / SNA_PX) * SNA_KORAK); });
  document.addEventListener('pointerup', pusti_);
  document.addEventListener('pointercancel', pusti_);
  document.addEventListener('keydown', (e) => {
    const dugme = e.target.closest?.('[data-san]');
    if (dugme && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return pomeriSan(nacrtSna.min + SNA_KORAK * +dugme.dataset.san); }
    const d = { ArrowLeft: -SNA_KORAK, ArrowDown: -SNA_KORAK, ArrowRight: SNA_KORAK, ArrowUp: SNA_KORAK, PageDown: -30, PageUp: 30 }[e.key];
    if (!d || !e.target.closest?.('.san-lenjir')) return;
    e.preventDefault();
    pomeriSan(nacrtSna.min + d);
  });
})();
