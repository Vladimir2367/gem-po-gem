'use strict';
// Fokus meč: blok bez telefona. Lik igra poene na terenu, a minuti odu u Vreme. Otvorena skrol-aplikacija (zamka) kvari blok.
// S.fokus = { sad?: { od, plan, kat, prekid? }, dani: { 'GGGG-MM-DD': [[od, min, prekid 0/1]] } }; blok pripada danu u kom je počeo.
const FOKUS = (() => {
  const TRAJANJA = [25, 50, 90];
  const BLOK = 25;
  const NAJVISE = 4;
  // tebi +1 za svakih 25 min neprekinutog fokusa (najviše 4 dnevno), Starom ja +1 za svaki prekinut blok
  const poeni = (lista = []) => ({
    ti: Math.min(NAJVISE, lista.reduce((n, [, min, prekid]) => n + (prekid ? 0 : Math.floor(min / BLOK)), 0)),
    pro: lista.filter((b) => b[2]).length,
  });
  const krajU = (sad) => sad.od + sad.plan * 60000;
  // Aplikacija za skrol otvorena u trenutku `t`: označi blok koji je tada trajao. Vraća true ako je takav bio.
  function uhvati(f, t) {
    if (!f) return false;
    if (f.sad && t >= f.sad.od && t < krajU(f.sad)) { f.sad.prekid = 1; return true; }
    const b = Object.values(f.dani).flat().find(([od, min]) => t >= od && t < od + min * 60000);
    if (b) b[2] = 1;
    return Boolean(b);
  }
  // Kraj bloka (istekao ili prekinut dugmetom). Vraća { dan, kat, min, prekid } ili null ako nije trajao ni minut.
  function zavrsi(f, t, kljucDana) {
    const { od, plan, kat, prekid = 0 } = f.sad;
    delete f.sad;
    const min = Math.min(plan, Math.floor((t - od) / 60000));
    if (min < 1) return null;
    const dan = kljucDana(new Date(od));
    (f.dani[dan] ??= []).push([od, min, prekid]);
    return { dan, kat, min, prekid };
  }
  const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const ispravan = (f) => obj(f) && obj(f.dani) &&
    Object.entries(f.dani).every(([k, l]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(l) && l.every((b) => Array.isArray(b) && b.length === 3 && b.every(Number.isFinite))) &&
    (f.sad === undefined || (obj(f.sad) && Number.isFinite(f.sad.od) && TRAJANJA.includes(f.sad.plan) && typeof f.sad.kat === 'string'));
  return { TRAJANJA, BLOK, NAJVISE, poeni, krajU, uhvati, zavrsi, ispravan };
})();
if (typeof module !== 'undefined') module.exports = FOKUS;

// ---------- ekran (samo u pregledaču) ----------
let fokusSat = 0;
let fokusScena = null; // { prikaz, tajmeri } dok je ceo ekran otvoren

const fokusKategorije = () => [...KATEGORIJE.filter((k) => ['ucenje', 'posao'].includes(k.id)), ...(S.aktivnosti || [])];
const imeKategorije = (id) => [...KATEGORIJE, ...(S.aktivnosti || [])].find((k) => k.id === id)?.ime || 'Fokus';
const satFokusa = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const opisFokusa = () => (S.fokus?.sad ? `traje još ${Math.ceil(Math.max(0, FOKUS.krajU(S.fokus.sad) - Date.now()) / 60000)} min` : `+1 poen na ${FOKUS.BLOK} min`);

function prozorFokusa() {
  if (S.fokus?.sad) return otvoriFokus();
  const prosli = Object.values(S.fokus?.dani || {}).flat().sort((a, b) => b[0] - a[0])[0];
  const kat = localStorage.getItem('gem-fokus-kat');
  const izabrana = fokusKategorije().some((k) => k.id === kat) ? kat : 'ucenje';
  const plan = FOKUS.TRAJANJA.includes(prosli?.[1]) ? prosli[1] : 25;
  const segmenti = (ime, sta, lista, sad) => `<fieldset class="segmenti fokus-izbor" aria-label="${sta}">${lista.map(([v, t]) =>
    `<label><input type="radio" name="${ime}" value="${v}"${v === sad ? ' checked' : ''}>${t}</label>`).join('')}</fieldset>`;
  prozor(`<h1 tabindex="-1" autofocus>Fokus meč</h1>
    <p class="sivo">Spusti telefon dok traje. Svakih ${FOKUS.BLOK} minuta je poen za tebe.</p>
    <form data-forma="fokus">
      ${segmenti('kat', 'Šta radiš', fokusKategorije().map((k) => [k.id, esc(k.ime)]), izabrana)}
      ${segmenti('plan', 'Koliko dugo', FOKUS.TRAJANJA.map((m) => [m, `${m} min`]), plan)}
      <p class="sivo">${kljucZamke() ? 'Ako za to vreme otvoriš Instagram ili TikTok, blok je prekinut i poen ide Starom ja.' : 'Zamka za skrol nije podešena, pa aplikacija ne vidi šta otvaraš. Fokus tada samo meri vreme.'}</p>
      <button class="glavno siroko">${ik('start')}Kreni</button>
    </form>
    <button class="akcija slaba" data-akcija="zatvori">Zatvori</button>`);
}

function kreniFokus(forma) {
  const kat = forma.kat.value;
  if (S.timer) zaustaviStopericu(); // isto vreme ne sme da se broji dva puta
  S.fokus ??= { dani: {} };
  S.fokus.sad = { od: Date.now(), plan: +forma.plan.value, kat };
  localStorage.setItem('gem-fokus-kat', kat);
  $('prozor').close();
  osvezi();
  otvoriFokus();
}

function otvoriFokus() {
  const d = $('fokus');
  const { sad } = S.fokus;
  d.innerHTML = `<div class="t-vrh"><button class="x" data-akcija="sakrijFokus" aria-label="Sakrij, fokus teče dalje">${ik('x')}</button><span class="sivo">${esc(imeKategorije(sad.kat))} · ${sad.plan} min</span><span></span></div>
    <div class="f-teren" data-akcija="dodirFokusa"><img alt="" decoding="async" draggable="false" src="lik3d/stadioni/${stadionSada()}-duel.webp"><img class="mec-drugi" alt="" hidden></div>
    <div class="t-telo f-telo">
      <b class="f-sat" role="timer"></b>
      <div class="t-pad"><i></i></div>
      <p class="f-rec" aria-live="polite"></p>
    </div>
    <div class="t-dno"><button class="akcija slaba" data-akcija="prekiniFokus">Završi ranije</button></div>`;
  if (!d.open) d.showModal();
  d.focus();
  clearInterval(fokusSat);
  fokusSat = setInterval(crtajFokus, 500);
  crtajFokus();
  terenFokusa(d.querySelector('.f-teren'));
}

function crtajFokus() {
  const sad = S.fokus?.sad;
  if (!sad) return;
  const ostalo = FOKUS.krajU(sad) - Date.now();
  if (ostalo <= 0) return zavrsiFokus();
  const d = $('fokus');
  if (!d.open) return;
  d.querySelector('.f-sat').textContent = satFokusa(ostalo);
  d.querySelector('.t-pad i').style.width = `${(ostalo / (sad.plan * 60000)) * 100}%`;
  d.querySelector('.f-rec').textContent = sad.prekid ? 'Otvorio si aplikaciju za skrol. Ovaj blok je poen za Starog ja.' : 'Spusti telefon. Stari ja čeka da ga uzmeš.';
}

// Živ teren: poen na 20 sekundi prva dva minuta, a posle slika stane (baterija); dodir je opet oživi na pola minuta.
async function terenFokusa(el) {
  ugasiTerenFokusa();
  const ovaj = (fokusScena = { prikaz: null, tajmeri: [] });
  if (mirno || !('DecompressionStream' in window) || navigator.connection?.saveData) return;
  try {
    const { mec3d } = await import('./lik3d/mec3d.js');
    if (fokusScena !== ovaj) return;
    const platno = document.createElement('canvas');
    el.append(platno);
    const slikaZa = async (kamera) => { const i = el.querySelector('.mec-drugi'); i.src = `lik3d/stadioni/${stadionSada()}-${kamera}.webp`; await i.decode(); return i; };
    const prikaz = await mec3d(platno, { ...izgledLika(), aura: auraSada(), stadion: { ...stadionZaScenu(), puno: Math.max(0.12, publikaPuna(S, danasKljuc())) },
      protiv: protivnik().odelo, slika: el.querySelector('img'), slikaZa, zvuk: () => {}, raspolozenje: 'miran', dpr: Math.min(2, devicePixelRatio || 1) });
    if (fokusScena !== ovaj) return prikaz?.ugasi();
    ovaj.prikaz = prikaz;
    el.classList.add('gotov');
    ozivi(120000);
  } catch (g) { console.warn('teren za fokus nije napravljen', g); } // ostaje slika stadiona
}
function ozivi(koliko) {
  const s = fokusScena;
  if (!s?.prikaz) return;
  s.tajmeri.forEach(clearTimeout);
  s.prikaz.vidi(true);
  const kraj = Date.now() + koliko;
  const poenPa = (za) => s.tajmeri.push(setTimeout(async () => {
    if (fokusScena !== s) return;
    if (!document.hidden) await s.prikaz.poen(Math.random() < 0.6 ? 'ti' : 'pro');
    if (fokusScena === s && Date.now() + 20000 < kraj) poenPa(14000);
  }, za));
  poenPa(2500);
  s.tajmeri.push(setTimeout(() => s.prikaz.vidi(false), koliko));
}
function ugasiTerenFokusa() {
  if (!fokusScena) return;
  fokusScena.tajmeri.forEach(clearTimeout);
  fokusScena.prikaz?.ugasi();
  fokusScena = null;
}

function zatvoriFokus() {
  clearInterval(fokusSat);
  ugasiTerenFokusa();
  const d = $('fokus');
  if (d.open) d.close();
  d.innerHTML = '';
}

function zavrsiFokus() {
  if (!S.fokus?.sad) return;
  const r = FOKUS.zavrsi(S.fokus, Date.now(), kljuc);
  zatvoriFokus();
  if (!r) return void osvezi();
  dodajVreme(r.kat, r.min, r.dan);
  const gem = osvezi();
  const blokovi = S.fokus.dani[r.dan];
  const dobio = FOKUS.poeni(blokovi).ti - FOKUS.poeni(blokovi.slice(0, -1)).ti;
  pusti('poen');
  haptika();
  if (gem) return; // prozor za gem ima prednost
  prozor(`<div class="velika">${ik(r.prekid ? 'telefon' : 'kvacica', 'xl')}</div>
    <h1 tabindex="-1" autofocus>${r.prekid ? 'Stari ja te je uhvatio' : dobio ? 'Fokus je tvoj' : 'Upisano'}</h1>
    <p>${trajanje(r.min)}, ${esc(imeKategorije(r.kat))}.</p>
    <p class="sivo">${r.prekid ? 'Otvorio si aplikaciju za skrol. Minuti su upisani u Vreme, a poen je njegov.'
      : dobio ? `+${dobio} ${mnozina(dobio, 'poen', 'poena', 'poena')} za tebe.` : r.min < FOKUS.BLOK ? `Minuti su u Vremenu. Poen je od ${FOKUS.BLOK} minuta.` : `Danas si već uzeo sva ${FOKUS.NAJVISE} poena za fokus.`}</p>
    <div class="red"><button class="glavno" data-akcija="zatvori">Važi</button></div>`);
}

// Istekao dok je aplikacija bila zatvorena ili u pozadini: upiši ga sada.
const proveriFokus = () => { if (S.fokus?.sad && Date.now() >= FOKUS.krajU(S.fokus.sad)) zavrsiFokus(); };
