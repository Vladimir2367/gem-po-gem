'use strict';
// Moja teretana: koji tegovi stvarno postoje. Trener (trener.js) bira samo sa ove lestvice, a teg koji si zaista upisao uvek je na njoj.
// S.sala = { bucice: { do, nema: [kg] }, ploce: [kg], sprave: { ime: { vrsta: 'klin' | 'ploce', od, do, korak, mali, nema: [kg], opis } } }; svaki deo može da fali.
// Gore je čista logika (SALA, i za testove), dole ekran: stalak sa bučicama, ploče, sprave sa tvojim slikama i „Koja je ovo sprava?“.
const SALA = (() => {
  const NAP = typeof module !== 'undefined' ? require('./napredak.js') : null; // u pregledaču je SIPKA iz napredak.js, koji se učitava kasnije
  const naSipci = (ime) => (NAP ? NAP.SIPKA : SIPKA).has(ime);
  // Bučice: upisuje se jedna.
  const BUCICE = /bučic|^(Lateralno podizanje( sedeći)?|Razvlačenje u pretklonu|Arnold potisak|Čekić pregib|Goblet čučanj|Hodajući iskorak|Biceps pregib na kosoj klupi|Iskorak unazad|Penjanje na klupu|Bugarski čučanj)$/i;
  // Gde se teg stvarno kači o pojas; ostale vežbe sa telom napreduju samo ponavljanjima.
  const POJAS = new Set(['Zgib', 'Zgib sa tegom', 'Zgib širokim hvatom', 'Propadanja', 'Propadanja sa tegom']);
  const MALA_SIPKA = new Set(['Biceps pregib', 'Skull crusher', 'Skotova klupa']); // kriva ili kratka šipka: upisuje se ukupna kilaža
  // Sprave na koje se kače ploče; ostale imaju stubić sa klinom. U „Moja teretana“ svaka može da se promeni.
  const NA_PLOCE = new Set(['T-veslanje', 'Visoko veslanje na mašini', 'Potisak na spravi sa pločama', 'Potisak za ramena na spravi sa pločama', 'Guranje saonica', 'Hack čučanj', 'Potisak nogama']);
  const PLOCE = [1.25, 2.5, 5, 10, 15, 20, 25];
  const BUCICE_DO = 50;
  const KORACI = [1, 2, 2.5, 4, 5, 7, 10];
  const vrsta = (ime, sala) => (BUCICE.test(ime) ? 'bucica' : naSipci(ime) ? 'sipka' : /Smit/.test(ime) ? 'smit' : POJAS.has(ime) ? 'pojas' : MALA_SIPKA.has(ime) ? 'mala' : sala?.sprave?.[ime]?.vrsta || (NA_PLOCE.has(ime) ? 'ploce' : 'klin'));
  const isto = (a, b) => Math.abs(a - b) < 0.01;
  const niz = (od, do_, korak) => Array.from({ length: Math.floor((do_ - od) / korak + 1e-6) + 1 }, (_, i) => Math.round((od + i * korak) * 100) / 100);
  // Sve što se od datih ploča može složiti (svake ima dovoljno), do `do_` kg.
  const zbirovi = (ploce, do_) => {
    const n = Math.round(do_ * 4);
    const moze = new Uint8Array(n + 1);
    moze[0] = 1;
    for (const p of ploce) for (let i = Math.round(p * 4); i <= n; i++) if (moze[i - Math.round(p * 4)]) moze[i] = 1;
    return [...moze].flatMap((x, i) => (x ? [i / 4] : []));
  };
  // Svi tegovi za vežbu, od najlakšeg. `zapisi` su upisi te vežbe: polovine na spravi znače da sprava ide po 2,5.
  function lestvica(ime, sala, zapisi = []) {
    const v = vrsta(ime, sala);
    const o = sala?.sprave?.[ime] || {};
    const ploce = sala?.ploce?.length ? sala.ploce : PLOCE;
    const upisano = [...new Set(zapisi.slice(-8).flatMap((z) => z.sets.map(([kg]) => kg)).filter((kg) => kg > 0 && kg < 500))];
    let L;
    if (v === 'bucica') L = niz(2.5, sala?.bucice?.do || BUCICE_DO, 2.5);
    else if (v === 'sipka') L = zbirovi(ploce, 140).map((x) => 20 + 2 * x);
    else if (v === 'smit') L = zbirovi(ploce, 140).map((x) => 2 * x).slice(1);
    else if (v === 'pojas') L = zbirovi(ploce.filter((p) => p >= 2.5), 90);
    else if (v === 'mala') L = niz(5, 90, ploce.includes(1.25) ? 2.5 : 5);
    else if (v === 'ploce') L = zbirovi(ploce, 200).map((x) => 2 * x).slice(1);
    else {
      const korak = o.korak || (upisano.some((kg) => kg % 5) ? 2.5 : 5);
      L = niz(o.od || korak, o.do || 200, korak);
      if (o.mali && o.mali < korak) L = L.flatMap((kg) => [kg, Math.round((kg + o.mali) * 100) / 100]);
    }
    const nema = v === 'bucica' ? sala?.bucice?.nema : o.nema;
    return [...new Set([...L, ...upisano])].filter((kg) => !nema?.some((x) => isto(x, kg))).sort((a, b) => a - b);
  }
  const dole = (L, kg) => { for (let i = L.length - 1; i >= 0; i--) if (L[i] <= kg + 1e-6) return L[i]; return L[0] ?? 0; };
  const gore = (L, kg) => L.find((x) => x > kg + 1e-6) ?? L.at(-1) ?? kg;
  const ispod = (L, kg) => { for (let i = L.length - 1; i >= 0; i--) if (L[i] < kg - 1e-6) return L[i]; return L[0] ?? 0; };
  // „Nema ovog tega“: pamti se za sve bučice, odnosno za tu spravu. Šipka se slaže od ploča, pa se tamo menjaju ploče (null).
  function bezTega(sala, ime, kg) {
    if (!(kg > 0)) return null; // vežba bez tega: nema šta da se zapamti
    const v = vrsta(ime, sala);
    if (v === 'bucica') return { ...sala, bucice: { ...sala?.bucice, nema: [...new Set([...(sala?.bucice?.nema || []), kg])].sort((a, b) => a - b) } };
    if (v !== 'klin' && v !== 'ploce') return null;
    const o = sala?.sprave?.[ime] || {};
    return { ...sala, sprave: { ...sala?.sprave, [ime]: { ...o, nema: [...new Set([...(o.nema || []), kg])].sort((a, b) => a - b) } } };
  }
  const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const teg = (x) => Number.isFinite(x) && x > 0 && x < 500;
  const tegovi_ = (a) => a === undefined || (Array.isArray(a) && a.length <= 200 && a.every((x) => x === 0 || teg(x))); // nula: starije verzije su je upisivale za vežbu bez tega, i takvi podaci moraju da se otvore
  const ispravna = (s) => obj(s) && (s.bucice === undefined || (obj(s.bucice) && (s.bucice.do === undefined || teg(s.bucice.do)) && tegovi_(s.bucice.nema))) &&
    tegovi_(s.ploce) && (s.sprave === undefined || (obj(s.sprave) && Object.values(s.sprave).every((o) => obj(o) && (o.vrsta === undefined || ['klin', 'ploce'].includes(o.vrsta)) &&
      [o.od, o.do, o.korak, o.mali].every((x) => x === undefined || teg(x)) && tegovi_(o.nema) && (o.opis === undefined || (typeof o.opis === 'string' && o.opis.length <= 60)))));
  const zarez = (n) => String(n).replace('.', ',');
  // Kratko: „5 do 100 kg, po 5“
  function opis(ime, sala) {
    const v = vrsta(ime, sala);
    const o = sala?.sprave?.[ime];
    if (v === 'ploce') return 'na ploče';
    if (v !== 'klin' || !o || !(o.korak || o.do)) return '';
    return `${zarez(o.od || o.korak || 5)} do ${zarez(o.do || 200)} kg, po ${zarez(o.korak || 5)}${o.mali ? ` i mali teg od ${zarez(o.mali)}` : ''}`;
  }
  return { BUCICE, POJAS, PLOCE, BUCICE_DO, KORACI, vrsta, lestvica, dole, gore, ispod, bezTega, ispravna, opis };
})();
if (typeof module !== 'undefined') module.exports = SALA;

// ---------- ekran ----------
const SLIKE_SPRAVA = 'gem-sprave'; // tvoje slike sprava ostaju na telefonu (IndexedDB), kao i slike napretka
const adreseSprava = new Map();
const adresaSprave = async (ime) => {
  if (!adreseSprava.has(ime)) { const b = await slikaIz(SLIKE_SPRAVA, ime).catch(() => null); if (b) adreseSprava.set(ime, URL.createObjectURL(b)); }
  return adreseSprava.get(ime);
};
// Svaki <img data-sprava="ime"> dobije tvoju sliku ako postoji; bez nje ostaje sakriven, a uz njega se vidi ikonica.
function pokaziSprave(koren = document) {
  koren.querySelectorAll('img[data-sprava]:not(.moja)').forEach(async (el) => { const a = await adresaSprave(el.dataset.sprava); if (a) { el.src = a; el.hidden = false; el.classList.add('moja'); } });
}
const imaTeg = (ime) => ['klin', 'ploce'].includes(SALA.vrsta(ime, S.sala)) && (POCETNE[ime] > 0 || (!(ime in POCETNE) && Object.values(S.log || {}).some((d) => Object.values(d).some((z) => z.ime === ime && z.sets.some(([kg]) => kg > 0)))));
// Sprave koje stvarno koristiš: iz plana i iz upisa.
const mojeSprave = () => {
  const danas = danasKljuc();
  const izPlana = S.training.filter((t) => !t.to || t.to > danas).map((t) => imeVezbe(tekstZa(t, danas)));
  return [...new Set([...izPlana, ...imenaIzUpisa()])].filter((ime) => ime && imaTeg(ime));
};
const stalakBucica = () => {
  const { do: najteza = SALA.BUCICE_DO, nema = [] } = S.sala?.bucice || {};
  const sve = Array.from({ length: Math.round(najteza / 2.5) }, (_, i) => (i + 1) * 2.5);
  const police = Array.from({ length: Math.ceil(sve.length / 5) }, (_, i) => sve.slice(i * 5, i * 5 + 5));
  return `<div class="stalak">${police.map((p) => `<div class="polica">${p.map((kg) => `<button class="bucica" style="--r:${(27 + Math.sqrt(kg) * 4).toFixed(0)}px" data-akcija="bucica" data-kg="${kg}" aria-pressed="${!nema.includes(kg)}" aria-label="Bučica od ${broj(kg)} kg${nema.includes(kg) ? ', nema je' : ''}"><span>${broj(kg)}</span></button>`).join('')}</div>`).join('')}</div>
    <div class="red stalak-dno"><button class="ikona" data-akcija="najtezaBucica" data-v="-5" aria-label="Najteža bučica manje">${ik('minus')}</button><p>Najteža je <b>${broj(najteza)} kg</b></p><button class="ikona" data-akcija="najtezaBucica" data-v="5" aria-label="Najteža bučica više">${ik('plus')}</button></div>`;
};
const redPloca = () => {
  const ima = S.sala?.ploce?.length ? S.sala.ploce : SALA.PLOCE;
  return `<div class="ploce-red">${SALA.PLOCE.map((kg) => `<button class="ploca-teg" style="--r:${(34 + Math.sqrt(kg) * 5.6).toFixed(0)}px" data-akcija="plocaTeg" data-kg="${kg}" aria-pressed="${ima.includes(kg)}" aria-label="Ploča od ${broj(kg)} kg${ima.includes(kg) ? '' : ', nema je'}"><i></i><span>${broj(kg)}</span></button>`).join('')}</div>`;
};
function deoSale() {
  const sprave = mojeSprave();
  return `<section class="deo"><h2>Bučice</h2><p class="sivo">Dodirni onu koje nema na stalku. Trener je više neće predlagati.</p>${stalakBucica()}</section>
    <section class="deo"><h2>Ploče za šipku</h2><p class="sivo">Ugasi one kojih nema. Najmanja ploča određuje za koliko šipka može da poraste.</p>${redPloca()}</section>
    <section class="deo"><h2>Sprave ${sprave.length ? `<small>${sprave.length}</small>` : ''}</h2><p class="sivo">Slikaj svoju spravu i upiši tegove na njoj. Slika ti iskoči na treningu, pa ne moraš da znaš kako se sprava zove.</p>
      ${sprave.length ? `<nav class="redovi sprave">${sprave.map((ime) => `<button class="veza" data-akcija="sprava" data-ime="${esc(ime)}"><span class="sprava-slicica">${ik('trening')}<img data-sprava="${esc(ime)}" alt="" hidden></span><span class="raste">${esc(ime)}<small>${esc(S.sala?.sprave?.[ime]?.opis || '') || SALA.opis(ime, S.sala) || 'po 5 kg, nije podešeno'}</small></span>${ik('desno')}</button>`).join('')}</nav>` : '<p class="sivo prazno">Kad učitaš plan ili upišeš prvu vežbu na spravi, pojaviće se ovde.</p>'}
      ${poziv('katalog', 'info', 'Koja je ovo sprava?', 'po mišićima')}</section>`;
}

// Jedna sprava: slika, kako je zoveš, i tegovi na njoj.
let nacrtSprave = null; // { ime, vrsta, od, do, korak, mali }
function prozorSprave(ime) {
  const o = S.sala?.sprave?.[ime] || {};
  nacrtSprave = { ime, vrsta: o.vrsta || 'klin', od: o.od || o.korak || 5, do: o.do || 100, korak: o.korak || 5, mali: o.mali || 0 };
  prozor(`<h1 tabindex="-1" autofocus>${esc(ime)}</h1>
    <button class="sprava-slika" data-akcija="slikajSpravu" aria-label="Slikaj svoju spravu"><img data-sprava="${esc(ime)}" alt="Tvoja sprava" hidden><span>${ik('kamera')}Slikaj svoju spravu</span></button>
    <input type="file" id="sprava-slika" accept="image/*" capture="environment" hidden>
    <form data-forma="sprava" class="levo">
      <label class="polje"><span class="sivo">Kako je ti zoveš (nije obavezno)</span><input name="opis" maxlength="60" value="${esc(o.opis || '')}" placeholder="npr. crna do ogledala" autocomplete="off"></label>
      <fieldset><legend class="sivo">Kako se menja teg?</legend><div class="segmenti">${[['klin', 'Klin'], ['ploce', 'Kače se ploče']].map(([v, t]) => `<label><input type="radio" name="vrsta" value="${v}"${v === nacrtSprave.vrsta ? ' checked' : ''}>${t}</label>`).join('')}</div></fieldset>
      <div id="sprava-tegovi">${tegoviSprave()}</div>
      <button class="glavno siroko">Sačuvaj</button></form>
    <div class="red"><button class="akcija slaba" data-akcija="zatvori">Zatvori</button></div>`);
  $('prozor').scrollTop = 0;
  pokaziSprave($('prozor'));
}
const tegoviSprave = () => {
  const n = nacrtSprave;
  if (n.vrsta === 'ploce') return '<p class="sivo">Upisuj samo ploče koje okačiš, zbir sa obe strane. Trener slaže od ploča koje imaš.</p>';
  const stepen = (k, ime) => `<div class="stepenik"><span>${ime}</span><button type="button" class="ikona" data-akcija="spravaTeg" data-v="${k}" data-smer="-1" aria-label="${ime}: manje">${ik('minus')}</button><b>${broj(n[k])}<small> kg</small></b><button type="button" class="ikona" data-akcija="spravaTeg" data-v="${k}" data-smer="1" aria-label="${ime}: više">${ik('plus')}</button></div>`;
  const L = SALA.lestvica(n.ime, { sprave: { [n.ime]: { od: n.od, do: n.do, korak: n.korak, mali: n.mali || undefined } } });
  return `<fieldset><legend class="sivo">Razmak između tegova</legend><div class="segmenti cipovi-kg">${SALA.KORACI.map((k) => `<label><input type="radio" name="korak" value="${k}"${k === n.korak ? ' checked' : ''}>${broj(k)}</label>`).join('')}</div></fieldset>
    ${stepen('od', 'Najlakši')}${stepen('do', 'Najteži')}
    <fieldset><legend class="sivo">Mali teg koji se dodaje na vrh</legend><div class="segmenti">${[[0, 'Nema'], [1.25, '1,25'], [2.5, '2,5']].map(([v, t]) => `<label><input type="radio" name="mali" value="${v}"${v === n.mali ? ' checked' : ''}>${t}</label>`).join('')}</div></fieldset>
    <p class="sivo">Trener bira između: ${L.slice(0, 4).map(broj).join(', ')} … ${broj(L.at(-1))} kg.</p>`;
};
const osveziTegoveSprave = () => { $('sprava-tegovi').innerHTML = tegoviSprave(); };
function pomeriTegSprave(k, smer) {
  const n = nacrtSprave;
  n[k] = Math.round(Math.max(k === 'od' ? 1 : n.od + n.korak, Math.min(400, n[k] + smer * n.korak)) * 100) / 100;
  if (n.do <= n.od) n.do = n.od + n.korak;
  haptika();
  osveziTegoveSprave();
}
function sacuvajSpravu(f) {
  const { ime, vrsta, od, do: do_, korak, mali } = nacrtSprave;
  const opis = f.opis.value.trim().slice(0, 60);
  const nema = S.sala?.sprave?.[ime]?.nema;
  S.sala = { ...S.sala, sprave: { ...S.sala?.sprave, [ime]: { vrsta, ...(vrsta === 'klin' ? { od, do: do_, korak, ...(mali && { mali }) } : {}), ...(nema && { nema }), ...(opis && { opis }) } } };
  $('prozor').close();
  osvezi();
  poruka(`${ime}: zapamćeno.`);
}
async function sacuvajSlikuSprave(fajl) {
  const { ime } = nacrtSprave;
  try {
    await slikaIz(SLIKE_SPRAVA, ime, await smanji(fajl));
    adreseSprava.delete(ime);
    const el = $('prozor').querySelector('img[data-sprava]');
    el?.classList.remove('moja');
    pokaziSprave($('prozor'));
    haptika();
  } catch { poruka('Slika nije mogla da se sačuva. Probaj još jednom.'); }
}
// „Nema ovog tega“ usred treninga: pamti se jednim dodirom, a trener odmah izabere drugi.
function zapamtiDaNema() {
  const ime = imeVezbe(T.tekst);
  const kg = T.kg;
  const nova = SALA.bezTega(S.sala, ime, kg);
  if (!nova) return prozor(`<h1 tabindex="-1" autofocus>Ploče u teretani</h1><p class="sivo">Šipka se slaže od ploča. Ugasi one kojih nema.</p>${redPloca()}<button class="glavno siroko" data-akcija="zatvori">Gotovo</button>`);
  const pre = S.sala;
  const postavi = () => {
    sacuvaj();
    const p = predlogZa(S.training.find((x) => x.id === T.id), T.tekst, meraZa(T.tekst), T.dan, T.sets);
    Object.assign(T, { kg: p.serija[0].kg, pon: p.serija[0].pon, rucno: false });
    sacuvajT();
    crtajTeretanu();
  };
  S.sala = nova;
  haptika();
  postavi();
  vratiPotez = () => { if (pre) S.sala = pre; else delete S.sala; postavi(); poruka('Vraćeno.'); };
  poruka(`Zapamćeno: ${SALA.vrsta(ime, S.sala) === 'bucica' ? 'bučice' : 'tega'} od ${broj(kg)} kg nema. <button class="akcija jaka" data-akcija="vratiPotez">Vrati</button>`, true);
}

// ---------- „Koja je ovo sprava?“: slike po mišićima ----------
const GRUPE_KATALOGA = ['Grudi', 'Leđa', 'Ramena', 'Ruke', 'Noge', 'Stomak'];
const grupaVezbe = (ime) => GRUPE_TRENINGA[misiciVezbe(ime, S.misici)?.[0]];
let grupaKataloga = 'Grudi';
// Sprave prepoznate na slikama koje je teretana objavila (24. 12. 2026). Ostale su u katalogu u drugoj grupi.
const VIDJENE = new Set(['Lat mašina', 'Povlačenje V ručkom', 'Veslanje na sajli', 'Pulover na sajli', 'T-veslanje', 'Visoko veslanje na mašini', 'Ukrštanje sajli', 'Potisak na spravi sa pločama', 'Kosi benč na Smit mašini', 'Potisak za ramena na Smit mašini', 'Lateralno na sajli', 'Zadnje rame na sajli', 'Face pull', 'Biceps na sajli', 'Čekić na sajli', 'Skotova klupa', 'Triceps na sajli', 'Triceps iznad glave', 'Čučanj na Smit mašini', 'Guranje saonica', 'Mrtvo dizanje trap šipkom', 'GHD pregib', 'Hiperekstenzije', 'Trbušnjaci na sajli', 'Trbušnjaci na kosoj klupi']);
const BEZ_STUBICA = ['Skotova klupa', 'Hiperekstenzije', 'GHD pregib', 'Mrtvo dizanje trap šipkom', 'Trbušnjaci na kosoj klupi']; // sprave bez svog tega, a ipak u katalogu

// Zamene u planu za sprave koje teretana stvarno ima. Trener ih samo predloži; u plan ulaze tek kad ih prihvatiš.
const ZA_TERETANU = [
  ['Lateralno podizanje', 'Lateralno na sajli', 'Ramena su ti na prvom mestu. Sajla vuče od samog početka pokreta, gde bučica još ne radi ništa.'],
  ['Biceps pregib bučicama', 'Skotova klupa', 'Biceps takođe. Nadlaktice leže na jastuku, pa nema zamaha i radi samo on.'],
  ['Veslanje na mašini', 'T-veslanje', 'Grudi su na naslonu: vuku leđa, a krsta se odmaraju. Ploče dižu teg po 2,5 kg.'],
  ['Potisak na mašini za grudi', 'Potisak na spravi sa pločama', 'Svaka ruka gura svoju stranu, i nema skoka od 5 kg.'],
];
const VEZBE_KLJUC = 'gem-vezbe-teretana'; // van S: na predlog je odgovoreno
const zameneZaTeretanu = () => { const danas = danasKljuc(); const uPlanu = new Set(S.training.filter((t) => t.day !== undefined && (!t.to || t.to > danas)).map((t) => nadjiVezbu(t.text))); return ZA_TERETANU.filter(([staro, novo]) => uPlanu.has(staro) && !S.stalne?.[staro] && !uPlanu.has(novo)); };
const redTeretane = () => { const n = localStorage.getItem(VEZBE_KLJUC) ? 0 : zameneZaTeretanu().length; return n ? poziv('vezbeTeretane', 'trening', 'Vežbe za teretanu', `${n} ${mnozina(n, 'zamena', 'zamene', 'zamena')}`, 'na-redu') : ''; };
function prozorTeretane() {
  prozor(`<h1 tabindex="-1" autofocus>Vežbe za tvoju teretanu</h1><p class="sivo">Pogledao sam sprave koje imaš. Ovo bih zamenio; broj serija ostaje isti. Isključi ono što nećeš.</p>
    <ul class="plan-izmene">${zameneZaTeretanu().map(([staro, novo, zasto]) => `<li><label><img class="vezba-slicica" src="${slikaVezbe(novo)}" alt="" loading="lazy"><span class="raste"><b>${novo}</b><span class="sivo">umesto: ${staro.toLowerCase()}</span><span class="sivo">${zasto}</span></span><input type="checkbox" switch data-zamena="${staro}" checked aria-label="Prihvati: ${novo}"></label></li>`).join('')}</ul>
    <button class="glavno siroko" data-akcija="primiTeretanu">Stavi u plan</button><button class="akcija slaba san-kraj" data-akcija="odbijTeretanu">Ostavi kako jeste</button>`);
  $('prozor').classList.add('list');
}
function primiTeretanu() {
  const izabrane = [...$('prozor').querySelectorAll('[data-zamena]:checked')].map((x) => x.dataset.zamena);
  const pre = { ...S.stalne };
  for (const [staro, novo] of ZA_TERETANU) if (izabrane.includes(staro)) (S.stalne ??= {})[staro] = novo;
  localStorage.setItem(VEZBE_KLJUC, 'da');
  $('prozor').close();
  osvezi();
  if (!izabrane.length) return poruka('Plan ostaje isti.');
  vratiPotez = () => { S.stalne = pre; localStorage.removeItem(VEZBE_KLJUC); osvezi(); poruka('Vraćeno.'); };
  poruka(`U planu: ${izabrane.length} ${mnozina(izabrane.length, 'nova vežba', 'nove vežbe', 'novih vežbi')}. <button class="akcija jaka" data-akcija="vratiPotez">Vrati</button>`, true);
}
const kartaSprave = (ime) => `<button class="sprava-karta" data-akcija="onaSprava" data-ime="${esc(ime)}"><span class="slika"><img src="${slikaVezbe(ime)}" alt="" loading="lazy"></span><b>${esc(ime)}</b></button>`;
function prozorKataloga(mesto = 0) {
  const imena = Object.keys(VEZBE).filter((ime) => (['klin', 'ploce', 'smit'].includes(SALA.vrsta(ime)) && POCETNE[ime] > 0 || BEZ_STUBICA.includes(ime)) && grupaVezbe(ime) === grupaKataloga);
  const deo = (natpis, v) => (v.length ? `<h2 class="grupa">${natpis}</h2><div class="sprave-mreza">${v.map(kartaSprave).join('')}</div>` : '');
  prozor(`<h1 tabindex="-1" autofocus>Koja je ovo sprava?</h1><p class="sivo">Dodirni sliku da vidiš pokret i kako se radi.</p>
    <div class="vrste" role="tablist">${GRUPE_KATALOGA.map((g) => `<button role="tab" data-akcija="katalog" data-v="${g}" aria-selected="${g === grupaKataloga}">${g}</button>`).join('')}</div>
    ${deo('Ima u tvojoj teretani', imena.filter((ime) => VIDJENE.has(ime)))}${deo('Ostale sprave', imena.filter((ime) => !VIDJENE.has(ime)))}
    <p class="sivo">Nema je? Slikaj je i pošalji mi u razgovoru, pa je dodajem.</p>
    <button class="siroko" data-akcija="zatvori">Zatvori</button>`);
  const p = $('prozor');
  p.classList.add('vezba'); // ista puna podloga kao list vežbe: prelaz iz jednog u drugi ne bljesne
  p.querySelector('.vrste [aria-selected=true]').scrollIntoView({ block: 'nearest', inline: 'center' });
  p.scrollTop = mesto;
}
function prozorOneSprave(ime) {
  const mesto = $('prozor').querySelector('.sprave-mreza') ? $('prozor').scrollTop : 0; // „Nazad na slike“ vraća tamo gde si stao
  const [, kako] = VEZBE[ime];
  const [glavni] = misiciVezbe(ime, S.misici);
  const danas = danasKljuc();
  const dani = [...new Set(S.training.filter((t) => t.day !== undefined && t.from <= danas && (!t.to || t.to > danas)).map((t) => t.day))].sort();
  const vecIma = S.training.some((t) => (!t.to || t.to > danas) && imeVezbe(tekstZa(t, danas)) === ime);
  const umesto = [...new Set(S.training.filter((t) => t.from <= danas && (!t.to || t.to > danas)).map((t) => imeVezbe(tekstZa(t, danas))))].filter((v) => v !== ime && VEZBE[v] && misiciVezbe(v, S.misici)?.[0] === glavni);
  prozor(`<h1 tabindex="-1" autofocus>${esc(ime)}</h1>
    ${scenaVezbe(ime)}
    ${redMisica(ime)}
    <p>${kako}</p>
    ${vecIma ? '<p><b>Već je u tvom planu.</b></p>' : `${umesto.length ? `<p class="sivo">Stavi je u plan umesto:</p><div class="opcije">${umesto.map((v) => `<button class="malo" data-akcija="spravaUmesto" data-ime="${esc(ime)}" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>` : ''}
      ${dani.length ? `<p class="sivo">Ili je dodaj na dan:</p><div class="opcije">${dani.map((d) => `<button class="malo" data-akcija="spravaDodaj" data-ime="${esc(ime)}" data-v="${d}">${DANI[d]}</button>`).join('')}</div>` : ''}`}
    <div class="red"><button data-akcija="katalog" data-v="${grupaKataloga}" data-mesto="${mesto}">Nazad na slike</button><button data-akcija="zatvori">Zatvori</button></div>`);
  $('prozor').scrollTop = 0;
}
