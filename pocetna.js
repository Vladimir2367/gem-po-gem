'use strict';
// Početna strana i ormar: lik na stadionu sa TV semaforom, klizač za sledeću stavku, kartice četiri dela dana,
// prevlačenje treninga na drugi dan, brojčanik za san, presvlačenje i paketi. Skripta iz index.html dolazi posle ovog fajla,
// pa se S, ik, esc, crtaj… koriste tek u pozivu.

// ---------- scena: stadion, živ lik i rezultat dana ----------
// #scena je stalan element (van #prikaz), da se 3D platno ne premešta pri svakom crtanju.
const SLIKA_LIKA = 'gem-lik'; // baza sa mirnom slikom lika i sličicama za teren, u odeći koju sad nosi
const bazaSlika_ = (ime) => new Promise((da, ne) => { const r = indexedDB.open(ime, 1); r.onupgradeneeded = () => r.result.createObjectStore('slike'); r.onsuccess = () => da(r.result); r.onerror = () => ne(r.error); });
const slikaIz = async (baza, sta, vrednost) => {
  const b = await bazaSlika_(baza);
  return new Promise((da, ne) => { const t = b.transaction('slike', vrednost ? 'readwrite' : 'readonly').objectStore('slike'); const r = vrednost ? t.put(vrednost, sta) : t.get(sta); r.onsuccess = () => da(r.result); r.onerror = () => ne(r.error); });
};
const slikaLika = (sta, vrednost) => slikaIz(SLIKA_LIKA, sta, vrednost);
const auraSada = () => ORMAR.AURE.find(([id]) => id === S.ormar.aura)[2];
const izgledLika = () => ({ odelo: ORMAR.odelo(S.ormar), misici: snagaSada(), umor: umorLika(S, danasKljuc()), kosa: kosaSada() });
const kljucIzgleda = (i) => JSON.stringify(['stav-3', i.odelo, Object.values(i.misici).map((x) => Math.round(x * 20)), Math.round(i.kosa * 10)]);

// Prvo otvaranje u danu: na teren izlazi kroz tunel (scena.js). Dok se 3D sprema vidi se tunel, a ne on; ako 3D ne može, ostaje mirna slika.
const ULAZ = 'gem-ulaz'; // van S: dan kad je poslednji put izašao kroz tunel
let tunel = null; // element dok čeka da krene; false kad je danas već prošlo. Početna ume da se nacrta više puta pre toga (zatvoren prozor, novo vreme), pa ga svako oživljavanje nosi sa sobom
function spremiTunel() {
  if (tunel !== null) return;
  tunel = false;
  let bio = '';
  try { bio = localStorage.getItem(ULAZ); } catch { /* bez pamćenja nema ni tunela */ return; }
  if (mirno || bio === danasKljuc() || tab !== 'danas' || !('DecompressionStream' in window) || navigator.connection?.saveData) return;
  tunel = document.createElement('div');
  tunel.className = 'tunel';
  tunel.innerHTML = `<div class="tunel-okvir"><img class="tunel-teren" src="lik3d/stadioni/${stadionSada()}-kartica.webp" alt=""><img src="lik3d/stadioni/tunel.webp" alt=""></div>`;
  tunel.addEventListener('krenuo', () => { tunel = false; try { localStorage.setItem(ULAZ, danasKljuc()); } catch { /* sutra opet */ } }); // odavde ga sklanja scena.js
  $('scena-lik').querySelector('.lik').after(tunel);
  const ovaj = tunel;
  setTimeout(() => { if (tunel === ovaj) skloniTunel(); }, 12000); // spor ili nedostupan 3D: ne čeka se u praznom tunelu
}
function skloniTunel() { if (tunel) tunel.remove(); tunel = false; }
let kljucScene = '';
let presvuceno = null; // vrsta komada koji je upravo obučen, da zasija
function osveziScenu() {
  const el = $('scena');
  const danas = danasKljuc();
  const vidi = (tab === 'danas' && izabran === danas) || tab === 'ormar' || (tab === 'nivo' && !zivMec()); // na Meču si već na živom terenu (mec.js)
  el.hidden = !vidi;
  if (!vidi) { kljucScene = ''; return; }
  el.dataset.gde = tab;
  const slika = `lik3d/stadioni/${stadionSada()}-kartica.webp`;
  const st = el.querySelector('.stadion');
  if (st.getAttribute('src') !== slika) st.src = slika;
  if (tab === 'danas') spremiTunel(); else skloniTunel();
  obnovi($('scena-vrh'), tab === 'danas' ? vrhScene(danas) : tab === 'ormar' ? `<button class="okruglo" data-akcija="tab" data-v="danas" aria-label="Nazad na Danas">${ik('levo')}</button><span class="niz"><b>${Object.keys(S.ormar.ima).length}</b> od ${ORMAR.ukupno(S.ormar)}</span>` : '');
  obnovi($('scena-dno'), tab === 'danas' ? tvSemafor(danas) : '');
  if (!likUProzoru()) oziviScenu();
}
const likUProzoru = () => $('prozor').open && Boolean($('prozor').querySelector('.avatar')); // platno je jedno: dok je u prozoru, početna ga ne dira
async function oziviScenu() {
  const el = $('scena-lik');
  const izgled = izgledLika();
  const st = { ...izgled, stav: S.ormar.potez === 'ponos' ? 'ponos' : 'stoji', potez: S.ormar.potez, aura: auraSada(), sija: S.ormar.aura !== 'zuta', x: tab === 'danas' ? 0.34 : 0, ugao: tab === 'danas' ? -0.16 : 0.3, stadion: stadionZaScenu() };
  const kljuc = JSON.stringify([st, tab]);
  if (kljuc === kljucScene && el.classList.contains('zivo')) return;
  kljucScene = kljuc;
  const novo = presvuceno;
  presvuceno = null;
  if (!('DecompressionStream' in window) || navigator.connection?.saveData) return; // ostaje mirna slika
  const ulazak = tunel || null;
  try {
    await new Promise((r) => { requestAnimationFrame(() => { setTimeout(r, 60); }); }); // prvo da se strana prikaže, pa 3D
    if (kljucScene !== kljuc) return;
    const m = await import('./lik3d/scena.js');
    while (igraSe && el.isConnected) await new Promise((r) => { setTimeout(r, 200); });
    if (kljucScene !== kljuc || el.closest('[hidden]') || likUProzoru()) return; // prozor se mogao otvoriti dok se ovo spremalo; kad se zatvori, početna kreće iznova
    await m.ozivi(el, ulazak?.isConnected ? { ...st, ulazak } : st, novo, () => { if (tab === 'danas') setTimeout(() => zapamtiLika(m, izgled), 3200); });
  } catch (g) { console.warn('3D lik nije učitan', g); skloniTunel(); }
}
// Mirne slike za sledeće otvaranje: dok se 3D učitava, vidi se lik u odeći koju stvarno nosi i publika kakva je bila.
const kljucPublike = () => { const { koji, doba, puno, zima } = stadionZaScenu(); return JSON.stringify([koji, doba, zima, Math.round(puno * 20)]); };
async function zapamtiLika(m, izgled) {
  const k = kljucIzgleda(izgled);
  const kp = kljucPublike();
  try {
    if (((await slikaLika('kljuc')) === k && (await slikaLika('kljucPublike')) === kp) || tab !== 'danas' || document.hidden) return;
    const s = await m.snimci();
    if (s?.lik) { await slikaLika('lik', s.lik); await slikaLika('kljuc', k); }
    if (s?.publika) { await slikaLika('publika', s.publika); await slikaLika('kljucPublike', kp); }
  } catch { /* bez baze ostaje početna slika */ }
}
async function pokaziMirnuSliku() {
  const u = $('scena-lik');
  try {
    const [b, p, kp] = await Promise.all([slikaLika('lik'), slikaLika('publika'), slikaLika('kljucPublike')]);
    if (b) u.querySelector('.lik').src = URL.createObjectURL(b);
    if (p && kp === kljucPublike()) { const el = u.querySelector('.publika'); el.src = URL.createObjectURL(p); el.hidden = false; }
  } catch { /* početna slika */ }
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
      ${tvKup()}<table aria-hidden="true"><tbody>${red('ti', 'Ti')}${red('pro', 'Stari ja')}</tbody></table></button>
    ${paketi ? `<button class="paket-poziv" data-akcija="paket">${ik('paket')}Otvori paket${paketi > 1 ? ` (${paketi})` : ''}</button>` : ''}`;
}
function prozorGema() {
  const g = gemDana(S, danasKljuc());
  if (!g) return;
  const opis = { jutro: 'cela jutarnja lista', trening: 'bar dve trećine vežbi', oporavak: 'dan odmora: san od 7 sati', navike: 'bar pola liste „Umesto skrola“', plan: 'bar dve trećine plana dana' };
  prozor(`<h1 tabindex="-1" autofocus>Gem dana</h1><p class="sivo">Četiri dela dana su četiri poena. Kad ih skupiš, gem je tvoj i stiže paket za ormar.</p>
    <ul class="gem-delovi">${g.delovi.map((d) => `<li class="${d.ima ? 'ima' : ''}"><i></i><span class="raste"><b>${d.ime}</b><span class="sivo">${opis[d.id]}</span></span><b>${d.id === 'oporavak' ? trajanje(d.ura) : `${d.ura}/${d.od}`}</b></li>`).join('')}</ul>
    <p class="sivo">Na tribinama je sada <b>${gledalaca().toLocaleString('sr')}</b> ljudi od ${KAPACITET[kojiStadion()].toLocaleString('sr')}. Svaki gem zaredom dovodi nove, a posle 30 stadion je pun.</p>
    <p class="sivo">Stari ja uzima poen za svakih pola sata skrola. Ako stigne do 40 : 40, gem je tvoj samo ako uradiš baš sve.</p>
    <button class="siroko" data-akcija="zatvori">Jasno</button>`);
  $('prozor').classList.add('list');
}

// Osvojen gem: jednom dnevno. Lik slavi, a paket čeka na semaforu dok ga ne otvoriš. Prošli dan koji si naknadno dopunio nosi svoj gem,
// samo bez slavlja na stadionu. Zove se posle svake promene (osvezi) i pri otvaranju; vraća true ako je gem upravo osvojen.
function proveriGem() {
  const danas = danasKljuc();
  const novi = noviGemovi(S, [izabran, ...Array.from({ length: DOPUNA_DANA + 1 }, (_, i) => pomeri(danas, -i))], danas);
  if (!novi.length) return false;
  for (const k of novi) (S.gemovi ??= {})[k] = true;
  sacuvaj();
  crtaj();
  setTimeout(() => slaviGem(novi), mirno ? 0 : 900);
  return true;
}
function slaviGem(novi) {
  if (document.querySelector('dialog[open]')) return setTimeout(() => slaviGem(novi), 1500); // iza otvorenog prozora bi prošlo neviđeno
  const danas = danasKljuc();
  if (!novi.includes(danas)) {
    konfete(30);
    pusti('nivo');
    haptika();
    setTimeout(proveriSezonu, mirno ? 0 : 3200); // dopunjen gem ume da preokrene kolo
    return poruka(novi.length > 1 ? `Dopunjeni dani su ti doneli ${novi.length} ${mnozina(novi.length, 'gem', 'gema', 'gemova')}. Paketi te čekaju na semaforu.` : `${novi[0] === pomeri(danas, -1) ? 'Jučerašnji gem' : `Gem za ${kratko(novi[0])}`} je ipak tvoj! Paket te čeka na semaforu.`);
  }
  const niz = nizGemova(S, danas);
  const kup = kupSada();
  const kolo_ = kup?.kola[kup.sad]?.stanje === 'dobijeno' && S.sezone?.[kup.mesec]?.kola[kup.kola[kup.sad].pon] !== 'dobijeno' ? kup.kola[kup.sad] : null; // ovaj gem je odlučio kolo
  scrollTo({ top: 0, behavior: mirno ? 'auto' : 'smooth' });
  konfete(60);
  pusti('nivo');
  haptika();
  sudija('Game.');
  potezLika(S.ormar.potez);
  import('./lik3d/scena.js').then((m) => m.publikaRadi(niz % 7 === 0 ? 'talas' : 'slavlje', niz % 7 === 0 ? 9 : 5, 0.95), () => {});
  const novih = gledalaca() - gledalaca(publikaPuna({ ...S, gemovi: { ...S.gemovi, [danas]: undefined } }, danas));
  setTimeout(proveriSezonu, mirno ? 0 : 3200);
  if (kolo_) return poruka(`Gem je tvoj, i to odlučujući: ${kolo_.ime.toLowerCase()} je ${/a$/.test(kolo_.ime) ? 'tvoja' : 'tvoje'}!`);
  poruka(`Gem je tvoj${niz > 1 ? `, ${niz}. zaredom` : ''}! Paket te čeka na semaforu${novih > 0 ? `, a na tribine je stiglo još ${novih} ljudi` : ''}.`);
}

// Poslednjih sedam dana na strani Danas: loptica je osvojen gem, inače piše koliko od četiri poena imaš. Dodir otvara taj dan da ga dopuniš.
const prazanDan = (k) => k < danasKljuc() && !Object.keys(S.done[k] || {}).length && !Object.keys(S.time[k] || {}).length;
function sedmica() {
  const danas = danasKljuc();
  const kraj = izabran > danas || izabran < pomeri(danas, -6) ? izabran : danas;
  return `<div class="nedelja">${Array.from({ length: 7 }, (_, i) => {
    const k = pomeri(kraj, i - 6);
    const g = gemDana(S, k);
    const [znak, opis] = S.gemovi?.[k] ? [ik('lopta'), 'gem je tvoj'] : k > danas || k < (S.pocetak || '') ? ['–', ''] : !g ? [ik('pauza'), 'tajm-aut']
      : prazanDan(k) ? ['<em>dopuni</em>', 'ništa nije upisano, dopuni'] : [`${g.ti}/4`, `${g.ti} od 4 poena`];
    return `<button class="${k === danas ? 'sad' : ''}" data-akcija="datum" data-v="${k}" aria-pressed="${k === izabran}" aria-label="${DANI[danUNedelji(k)]}, ${kratko(k)}${opis ? `: ${opis}` : ''}"><b>${DANI[danUNedelji(k)].slice(0, 3)}</b>${znak}</button>`;
  }).join('')}</div>`;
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
// Završena kartica se skupi u jedan red (ostane ono iz „ostaje“); „Prikaži“ ili kvačica u njoj je drži otvorenom.
const drzane = new Set();
let premesta = false; // otvorena traka za premeštanje treninga na drugi dan
const karta = (d, telo, { podnaslov = '', kljuc = '', dugme = 'uredi', klasa = '', gotova = false, ostaje = '' } = {}) => {
  const skupljena = gotova && !drzane.has(d.id) && !(kljuc && (uredjuje === kljuc || dodaje === kljuc));
  return `<section class="karta ${klasa}${d.ima ? ' osvojena' : ''}" data-deo="${d.id}">
  <header><i class="poen-znak" role="img" aria-label="${d.ima ? 'Poen je osvojen' : 'Poen čeka'}"></i><h2>${d.ime}${podnaslov ? `<small>${podnaslov}</small>` : ''}</h2>
    ${d.od && d.id !== 'oporavak' && d.id !== 'san' ? `<span class="karta-mera"><b>${d.ura}</b><small>/${d.od}</small></span>` : ''}
    ${skupljena ? `<button class="akcija slaba" data-akcija="rasiri" data-v="${d.id}" aria-expanded="false" aria-label="${d.ime}: prikaži">Prikaži</button>` : !kljuc || !dugme ? '' : dugme === 'uredi' ? `<button class="akcija slaba" data-akcija="uredi" data-v="${kljuc}" aria-pressed="${uredjuje === kljuc}">${uredjuje === kljuc ? 'Gotovo' : 'Uredi'}</button>`
    : d.ura < d.od ? `<button class="akcija slaba" data-akcija="${dugme}" data-v="${kljuc}" aria-label="${d.ime}: sve je urađeno">Sve</button>` : ''}</header>${skupljena ? ostaje : telo}</section>`;
};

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
const neuradjen = (k) => stavkeDana(k).training.some((t) => !(t.id in (S.done[k] || {})));
// Nedelja u kojoj je dan `od`; svaki trening je pločica koja se prevlači na bilo koji dan, i unazad.
function trakaDana(od) {
  const danas = danasKljuc();
  const pon = pomeri(od, -danUNedelji(od));
  return `<div class="traka-dana">${DANI.map((ime, i) => {
    const k = pomeri(pon, i);
    const gotov = !neuradjen(k);
    const cip = stavkeDana(k).training.length ? `<button class="cip${gotov ? ' uradjen' : ''}" data-cip="${k}" aria-label="${imeTreninga(k)}, ${ime}${gotov ? ', odrađen' : ''}. Prevuci na drugi dan ili dodirni da izabereš.">${gotov ? ik('kvacica', 'mala') : ''}<span>${imeTreninga(k).split(' i ').join('<br>')}</span></button>` : '';
    return `<div class="slot${k === danas ? ' sad' : ''}${k < danas ? ' prosao' : ''}" data-dan="${k}"><b>${k === danas ? 'Danas' : ime.slice(0, 3)}</b>${cip}</div>`;
  }).join('')}</div>`;
}
const opisDana = (k) => { const n = danaIzmedju(danasKljuc(), k); return { '-1': 'juče', 0: 'danas', 1: 'sutra' }[n] || `${DANI[danUNedelji(k)].toLowerCase()}${Math.abs(n) > 6 ? `, ${kratko(k)}` : ''}`; };
// Seli trening na bilo koji dan. Na prošli dan ide kao odrađen (zato se i seli unazad), a već odrađen nosi sa sobom kvačice, serije i poene.
function prebaciTrening(od, na) {
  const danas = danasKljuc();
  const gotov = !neuradjen(od);
  if (od === na) return;
  if (gotov && na > danas) return poruka('Odrađen trening ne može u dan koji tek dolazi.');
  if (na > pomeri(danas, 28) || na < (S.pocetak || '')) return poruka('Izaberi dan u naredne četiri nedelje.');
  const ime = imeTreninga(od);
  const vezbe = vezbeKaoTekst(od);
  const mesta = ['done', 'tez', 'log'].flatMap((sta) => [od, na].map((k) => [sta, k]));
  const pre = JSON.stringify({ pomereno: S.pomereno, upisano: mesta.map(([sta, k]) => S[sta]?.[k] || null) });
  S.pomereno = pomeriTrening(S, od, na);
  if (gotov) for (const sta of ['done', 'tez', 'log']) for (const { id } of vezbe) if (S[sta]?.[od]?.[id] !== undefined) { ((S[sta] ??= {})[na] ??= {})[id] = S[sta][od][id]; delete S[sta][od][id]; }
  uskladiBonus(od);
  uskladiBonus(na);
  if (!gotov && na < danas) uradi(na, vezbe.filter(({ id }) => !(id in (S.done[od] || {}))));
  if ([od, na].includes(danas) && ucitajT()) localStorage.removeItem(TERETANA);
  if (na <= danas) izabran = na;
  osvezi();
  haptika();
  pusti('pok');
  vratiPotez = () => {
    const p = JSON.parse(pre);
    if (p.pomereno) S.pomereno = p.pomereno; else delete S.pomereno;
    mesta.forEach(([sta, k], i) => { if (p.upisano[i]) (S[sta] ??= {})[k] = p.upisano[i]; else delete S[sta]?.[k]; });
    osvezi();
    poruka('Vraćeno kako je bilo.');
  };
  const dalje = na < danas ? (gotov ? ' Kvačice i serije su prešle s njim.' : ' Upisan je kao odrađen; što nisi radio, skini.') : od === danas ? ' Danas za to nema kazne.' : od < danas ? ' Za propušten dan više nema kazne.' : '';
  poruka(`${ime}: ${opisDana(na)}.${dalje} <button class="akcija jaka" data-akcija="vratiPotez">Vrati</button>`, true);
}
let vratiPotez = null;
function prozorPrebaci(od) {
  const danas = danasKljuc();
  const gotov = !neuradjen(od);
  const pon = pomeri(od, -danUNedelji(od));
  const dani = DANI.map((_, i) => pomeri(pon, i)).filter((k) => k !== od && !(gotov && k > danas) && k >= (S.pocetak || ''));
  prozor(`<h1 tabindex="-1" autofocus>${imeTreninga(od)}</h1><p class="sivo">${gotov ? 'Kog dana si ga stvarno radio? Kvačice i serije idu s njim.' : 'Kad ga radiš, ili kad si ga već odradio? Ako je dan zauzet, treninzi se sami razmaknu.'}</p>
    ${redovi(...dani.map((k) => { const ima = stavkeDana(k).training.length; const o = opisDana(k); return poziv('prebaci', ima ? 'trening' : 'dan', `${o[0].toUpperCase()}${o.slice(1)}`, ima ? imeTreninga(k) : 'slobodno', '', `data-od="${od}" data-na="${k}"`); }),
      `<label class="veza datum-polje">${ik('dan')}<span class="raste">Neka druga nedelja</span><span class="sivo">datum</span>${ik('desno')}<input type="date" id="prebaci-datum" data-od="${od}" value="${od}" min="${S.pocetak || ''}" max="${gotov ? danas : pomeri(danas, 28)}" aria-label="Izaberi datum" data-akcija="kalendar"></label>`)}
    <button class="siroko" data-akcija="zatvori">Otkaži</button>`);
  $('prozor').classList.add('list');
}
(() => {
  let v = null; // { cip, od, x0, y0, meta, pokrenut }
  const slotIspod = (e) => { v.cip.style.pointerEvents = 'none'; const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot'); v.cip.style.pointerEvents = ''; return s && v.cip.closest('.traka-dana').contains(s) && (s.dataset.dan <= danasKljuc() || neuradjen(v.od)) ? s : null; };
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
  return karta({ ...d, ime: imeTreninga(k) }, `
    ${gotovo ? '<p class="karta-red">Odrađeno. Mišići rastu dok spavaš.</p>' : k === danas ? `<button class="glavno siroko kreni" data-akcija="teretana">${ik('start')}${ucitajT() ? 'Nastavi trening' : 'Kreni trening'}</button>${spremnost()}`
      : k < danas ? `<div class="red karta-red"><button class="glavno raste" data-akcija="sve" data-v="training">${d.ura ? 'Sve je urađeno' : 'Odradio sam ga'}</button><button class="raste" data-akcija="uTrening">Upiši serije</button></div>` : ''}
    ${gotovo || (k < danas && d.ura) ? '' : `${premesta ? `<p class="sivo karta-savet">Prevuci ga na dan kad ga radiš (ili si ga već odradio).</p>${trakaDana(k)}` : ''}<button class="akcija slaba karta-premesti" data-akcija="premesti" aria-expanded="${premesta}">${premesta ? 'Zatvori' : 'Premesti na drugi dan'}</button>`}`, { podnaslov: `${vezbi} ${mnozina(vezbi, 'vežba', 'vežbe', 'vežbi')}`, klasa: 'karta-trening', gotova: gotovo });
}

// ---------- ormar ----------
let ormarVrsta = 'majica';
const neotvoreniPaketi = () => Object.keys(S.gemovi || {}).filter((k) => !S.ormar.paketi[k]).sort();
const gemovaUkupno = () => Object.keys(S.gemovi || {}).length;
const najduziNiz = () => { let naj = 0; let n = 0; let pre = null; for (const k of Object.keys(S.gemovi || {}).sort()) { n = pre && pomeri(pre, 1) === k ? n + 1 : 1; naj = Math.max(naj, n); pre = k; } return naj; };
function stranaOrmara() {
  const o = S.ormar;
  const ima = (id) => id in o.ima;
  const paketi = neotvoreniPaketi().length;
  const kupMeseca = +SEZONA.mesecZa(danasKljuc()).slice(5); // od nagrada iz kupa vidi se samo ovomesečna, ostale su iznenađenje
  const grupa = ORMAR.KOMADI.filter((k) => k.vrsta === ormarVrsta && (k.retkost < 4 || ima(k.id) || k.mesec === kupMeseca)).sort((a, b) => ima(b.id) - ima(a.id) || (b.retkost === 4) - (a.retkost === 4));
  const izbor = (lista, polje, broj, jedinica) => `<div class="izbor-redovi">${lista.map((x) => { const otk = ORMAR.otkljucano(lista, x[0], broj); return `<button data-akcija="ormarIzbor" data-polje="${polje}" data-v="${x[0]}" aria-pressed="${o[polje] === x[0]}"${otk ? '' : ' disabled'}>${polje === 'aura' ? `<i style="background:${x[2]}"></i>` : ''}<span class="raste">${x[1]}</span><small>${o[polje] === x[0] ? 'izabrano' : otk ? '' : `${x.at(-1)} ${jedinica}`}</small></button>`; }).join('')}</div>`;
  return `<h1 class="vh">Ormar</h1>
    ${paketi ? `<button class="glavno siroko" data-akcija="paket">${ik('paket')}Otvori paket${paketi > 1 ? ` (${paketi})` : ''}</button>` : ''}
    <div class="vrste" role="tablist">${ORMAR.VRSTE.map(([v, ime]) => `<button role="tab" data-akcija="ormarVrsta" data-v="${v}" aria-selected="${v === ormarVrsta}">${ime}<small>${ORMAR.KOMADI.filter((k) => k.vrsta === v && ima(k.id)).length}</small></button>`).join('')}</div>
    <div class="komadi">${grupa.map((k) => (ima(k.id)
      ? `<button class="komad r${k.retkost}" data-akcija="obuci" data-id="${k.id}" aria-pressed="${o.nosi[k.vrsta] === k.id}">${ORMAR.slika(k)}<b>${k.ime}</b>${k.retkost > 1 ? `<small>${ORMAR.RETKOST[k.retkost]}</small>` : ''}</button>`
      : `<div class="komad nema r${k.retkost}">${ORMAR.slika(k)}<b>${k.retkost === 4 ? k.ime : '?'}</b><small>${ORMAR.RETKOST[k.retkost]}</small></div>`)).join('')}</div>
    <p class="sivo">Svaki osvojen gem dana donosi nov komad, nivo ceo komplet, a mesečni kup komade kojih nema nigde drugde.</p>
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
