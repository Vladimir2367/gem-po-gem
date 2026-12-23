'use strict';
// San: ujutru pitanje čim se aplikacija otvori, brojčanik koji se vuče prstom, popodnevna dremka i koliko si spreman za trening.
// Zbir noći i dremke je S.time[dan].san (logika.js), pa poeni, gem, duel i trener gledaju isti broj.

// Pita se od 4 do 15 h, dok san za danas nije upisan (i dok ne meri „Idem na spavanje“).
const trebaSan = (danas, sat) => !(S.time[danas]?.san > 0) && !S.tajmaut?.includes(danas) && sat >= 4 && sat < 15 && !S.spava;
function pitanjeZaSan(danas) {
  const obicna = obicnaNoc(S, danas);
  const sat = new Date().getHours();
  return `<section class="karta karta-san" data-deo="san-jutro"><header><h2>${sat < 11 ? 'Dobro jutro. Koliko si spavao?' : 'Koliko si spavao noćas?'}</h2></header>${brojcanikSna(danas)}
    ${obicna ? `<button class="siroko" data-akcija="obicnaNoc">Kao obično: ${trajanje(obicna)}</button>` : ''}</section>`;
}

const SAN_OD = 240;
const SAN_DO = 600;
const opisSna = (noc, dremka) => {
  const san = noc + dremka;
  return !san ? 'prevuci da upišeš san' : `${dremka ? `noć ${trajanje(noc)} i dremka ${trajanje(dremka)}` : san >= SAN_CILJ ? 'odmoran' : `do 7 sati fali ${trajanje(SAN_CILJ - san)}`}`;
};
// Luk od 4 do 10 sati: kredom je noć, bojom loptice ono što je dodala dremka.
function brojcanikSna(k) {
  const noc = nocDana(S, k);
  const dremka = dremkaDana(S, k);
  const deo = (min) => Math.min(1, Math.max(0, (min - SAN_OD) / (SAN_DO - SAN_OD)));
  const u = deo(noc);
  const crte = Array.from({ length: 49 }, (_, i) => {
    const a = Math.PI * (1 - i / 48);
    const dug = i % 8 === 0;
    const r = dug ? 96 : 102;
    const kl = noc && i / 48 <= u + 1e-6 ? 'puna' : dremka && i / 48 <= deo(noc + dremka) + 1e-6 ? 'dremka' : '';
    return `<path data-i="${i}" class="${kl}${dug ? ' duga' : ''}" d="M${(140 + r * Math.cos(a)).toFixed(1)} ${(128 - r * Math.sin(a)).toFixed(1)}L${(140 + 116 * Math.cos(a)).toFixed(1)} ${(128 - 116 * Math.sin(a)).toFixed(1)}"/>`;
  }).join('');
  const cilj = Math.PI * (1 - (SAN_CILJ - SAN_OD) / (SAN_DO - SAN_OD));
  return `<div class="brojcanik" data-san="${k}" role="slider" tabindex="0" aria-label="San noću" aria-valuemin="4" aria-valuemax="10" aria-valuenow="${(noc / 60).toFixed(2)}" aria-valuetext="${noc ? trajanje(noc) : 'nije upisano'}">
    <svg viewBox="0 0 280 150" aria-hidden="true"><g class="crte">${crte}</g><text x="${(140 + 128 * Math.cos(cilj)).toFixed(0)}" y="${(128 - 128 * Math.sin(cilj)).toFixed(0)}" class="cilj-sna">7</text>
      <g class="kazaljka" style="--a:${(-90 + u * 180).toFixed(1)}deg"${noc ? '' : ' hidden'}><circle cx="140" cy="30" r="8"/></g></svg>
    <p class="san-broj"><b>${noc + dremka ? trajanje(noc + dremka) : '–'}</b><span>${opisSna(noc, dremka)}</span></p></div>`;
}
// Brojčanik i, za danas, dremka ispod njega.
function teloSna(k) {
  const danas = danasKljuc();
  const dremka = dremkaDana(S, k);
  const red = k === danas && S.drema ? `<div class="dremka-red"><span>${ik('mesec')}Dremaš od ${new Date(S.drema).toTimeString().slice(0, 5)}</span><button data-akcija="dremkaOtkazi">Otkaži</button><button class="glavno" data-akcija="dremkaKraj">Budan sam</button></div>`
    : dremka ? `<div class="dremka-red"><span>${ik('mesec')}Dremka <b>${trajanje(dremka)}</b></span>${k === danas ? '<button data-akcija="dremka" data-v="15">+15 min</button>' : ''}<button class="x" data-akcija="dremkaBrisi" data-v="${k}" aria-label="Obriši dremku">${ik('x')}</button></div>`
      : k === danas && S.time[k]?.san > 0 ? `<div class="dremka-red"><span>${ik('mesec')}Dremka</span>${[25, 45, 90].map((m) => `<button data-akcija="dremka" data-v="${m}" aria-label="Upiši dremku od ${m} minuta">${m}</button>`).join('')}<button class="glavno" data-akcija="dremam">Meri</button></div>` : '';
  return `${brojcanikSna(k)}${red}`;
}
// Popodne, posle kratke noći: red koji nudi dremku koja još ima smisla.
function redDremke(danas, sada) {
  if (S.drema) return poziv('dremkaKraj', 'sunce', 'Budan sam', `dremaš od ${new Date(S.drema).toTimeString().slice(0, 5)}`, 'na-redu');
  const min = dremkaDana(S, danas) ? 0 : predlogDremke(S, danas, sada.getHours() + sada.getMinutes() / 60);
  return min ? poziv('dremam', 'mesec', `Dremni ${min} min`, `fali ${trajanje(SAN_CILJ - S.time[danas].san)}`) : '';
}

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
  let v = null; // { el, noc }
  const uMinute_ = (e) => {
    const r = v.el.querySelector('svg').getBoundingClientRect();
    const a = Math.atan2(r.top + (128 / 150) * r.height - e.clientY, e.clientX - (r.left + r.width / 2));
    const u = Math.min(1, Math.max(0, 1 - (a < -Math.PI / 2 ? Math.PI : Math.max(0, a)) / Math.PI));
    return Math.round((SAN_OD + u * (SAN_DO - SAN_OD)) / 15) * 15;
  };
  const crtaj_ = (noc) => {
    if (noc === v.noc) return;
    v.noc = noc;
    haptika();
    const dremka = dremkaDana(S, v.el.dataset.san);
    const deo = (min) => (min - SAN_OD) / (SAN_DO - SAN_OD) + 1e-6;
    v.el.querySelectorAll('.crte path').forEach((p) => { const i = p.dataset.i / 48; p.classList.toggle('puna', i <= deo(noc)); p.classList.toggle('dremka', i > deo(noc) && dremka > 0 && i <= deo(noc + dremka)); });
    const kz = v.el.querySelector('.kazaljka');
    kz.removeAttribute('hidden');
    kz.style.setProperty('--a', `${-90 + (deo(noc) - 1e-6) * 180}deg`);
    v.el.querySelector('.san-broj').innerHTML = `<b>${trajanje(noc + dremka)}</b><span>${opisSna(noc, dremka)}</span>`;
  };
  document.addEventListener('pointerdown', (e) => { const el = e.target.closest?.('.brojcanik'); if (!el || e.button || el.dataset.san > danasKljuc()) return; v = { el, noc: 0 }; el.setPointerCapture(e.pointerId); crtaj_(uMinute_(e)); });
  document.addEventListener('pointermove', (e) => { if (v) crtaj_(uMinute_(e)); });
  const kraj = (e) => { if (!v) return; const { el, noc } = v; v = null; if (e.type === 'pointerup') upisiNoc(el.dataset.san, noc); else crtaj(); };
  document.addEventListener('pointerup', kraj);
  document.addEventListener('pointercancel', kraj);
  document.addEventListener('keydown', (e) => { const el = e.target.closest?.('.brojcanik'); const d = { ArrowLeft: -15, ArrowDown: -15, ArrowRight: 15, ArrowUp: 15 }[e.key]; if (!el || !d) return; e.preventDefault(); const k = el.dataset.san; upisiNoc(k, Math.min(SAN_DO, Math.max(SAN_OD, (nocDana(S, k) || SAN_CILJ - d) + d))); document.querySelector('.brojcanik')?.focus(); });
})();
