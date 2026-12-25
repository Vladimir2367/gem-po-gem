'use strict';
// Sezona: svaki mesec je kup, a svaka nedelja jedno kolo protiv Starog ja. Kolo dobija ko uzme više gemova dana.
// Izgubljeno kolo ne izbacuje: bez poraza se igra za zlato, sa jednim za srebro, sa dva za bronzu.
// Sve se računa iz S.gemovi i S.tajmaut; u S.sezone stoji samo šta je već javljeno i koja je medalja podeljena.
const SEZONA = (() => {
  const IMENA = ['Januarski', 'Februarski', 'Martovski', 'Aprilski', 'Majski', 'Junski', 'Julski', 'Avgustovski', 'Septembarski', 'Oktobarski', 'Novembarski', 'Decembarski'];
  // od kraja ka početku: [ime, „u čemu“, „u šta“, „do čega“]
  const KOLA = [['Finale', 'u finalu', 'u finale', 'finala'], ['Polufinale', 'u polufinalu', 'u polufinale', 'polufinala'], ['Četvrtfinale', 'u četvrtfinalu', 'u četvrtfinale', 'četvrtfinala'], ['Osmina finala', 'u osmini finala', 'u osminu finala', 'osmine finala'], ['Prvo kolo', 'u prvom kolu', 'u prvo kolo', 'prvog kola']];
  const MEDALJE = ['zlato', 'srebro', 'bronza'];
  const ponedeljak = (k) => pomeri(k, -danUNedelji(k));
  const mesecZa = (k) => pomeri(ponedeljak(k), 3).slice(0, 7); // nedelja pripada mesecu svog četvrtka
  const pocni = (danas) => (danUNedelji(danas) <= 3 ? ponedeljak(danas) : pomeri(ponedeljak(danas), 7)); // načeta nedelja se računa ako su ostala bar četiri dana
  function nedelje(mesec, od) {
    const r = [];
    for (let p = pomeri(ponedeljak(`${mesec}-01`), -7); r.length < 6 && p < `${mesec}-31`; p = pomeri(p, 7)) if (mesecZa(p) === mesec && p >= od) r.push(p);
    return r;
  }
  // Jedno kolo: igra se onoliko dana koliko nema tajm-auta. Odlučeno je čim jednom više ne može da pobegne.
  function kolo(s, pon, danas) {
    let ti = 0;
    let pro = 0;
    let igra = 0;
    const dani = [];
    for (let i = 0; i < 7; i++) {
      const k = pomeri(pon, i);
      const pauza = Boolean(s.tajmaut?.includes(k)) && !s.gemovi?.[k];
      const ishod = s.gemovi?.[k] ? 'ti' : pauza ? 'pauza' : k < danas ? 'pro' : k === danas ? 'danas' : 'ceka';
      if (!pauza) igra++;
      if (ishod === 'ti') ti++;
      if (ishod === 'pro') pro++;
      dani.push([k, ishod]);
    }
    const treba = Math.floor(igra / 2) + 1;
    const stanje = !igra ? 'preskoceno' : ti >= treba ? 'dobijeno' : pro > igra - treba ? 'izgubljeno' : pon > danas ? 'ceka' : 'traje';
    return { pon, kraj: pomeri(pon, 6), ti, pro, dani, treba, jos: Math.max(0, treba - ti), stanje };
  }
  function kup(s, mesec, danas) {
    const n = nedelje(mesec, s.sezonaOd || ponedeljak(danas));
    const kola = n.map((p, i) => { const [ime, uKolu, uKolo, doKola] = KOLA[Math.min(n.length - 1 - i, 4)]; return { ...kolo(s, p, danas), ime, uKolu, uKolo, doKola }; });
    const broj = (st) => kola.filter((k) => k.stanje === st).length;
    const izgubljeno = broj('izgubljeno');
    const gotov = kola.length > 0 && kola.every((k) => !['ceka', 'traje'].includes(k.stanje));
    const m = +mesec.slice(5);
    const veliki = (typeof module !== 'undefined' ? require('./godina.js') : GODINA).veliki(mesec);
    return { mesec, m, ime: veliki?.ime || `${IMENA[m - 1]} kup`, kola, izgubljeno, dobijeno: broj('dobijeno'), gotov, borba: MEDALJE[izgubljeno] || null,
      medalja: gotov ? (broj('dobijeno') && MEDALJE[izgubljeno]) || 'nista' : null, sad: kola.findIndex((k) => k.pon <= danas && k.kraj >= danas) };
  }
  // Upiše u S.sezone sve što je u međuvremenu odlučeno i vrati šta treba javiti, redom: { vrsta: 'kolo' | 'medalja', kup, kolo }.
  // Naknadni tajm-aut ili dopunjen dan može da preokrene izgubljeno kolo; tada se javlja ponovo. Podeljena medalja se ne oduzima,
  // ali može da postane bolja.
  const bolja = (a, b) => [...MEDALJE, 'nista'].indexOf(a) < [...MEDALJE, 'nista'].indexOf(b);
  function zakljuci(s, danas) {
    const dog = [];
    if (!s.sezonaOd || danas < s.sezonaOd) return dog;
    for (let p = s.sezonaOd, pre = ''; p <= danas; p = pomeri(p, 7)) {
      const mesec = mesecZa(p);
      if (mesec === pre) continue;
      pre = mesec;
      const z = ((s.sezone ??= {})[mesec] ??= { kola: {} });
      const k = kup(s, mesec, danas);
      if (z.medalja && !(k.medalja && bolja(k.medalja, z.medalja))) continue;
      for (const o of k.kola) if (['dobijeno', 'izgubljeno', 'preskoceno'].includes(o.stanje) && z.kola[o.pon] !== o.stanje) { z.kola[o.pon] = o.stanje; if (o.stanje !== 'preskoceno') dog.push({ vrsta: 'kolo', kup: k, kolo: o }); }
      if (k.gotov) { z.medalja = k.medalja; z.datum = danas; dog.push({ vrsta: 'medalja', kup: k }); }
    }
    return dog;
  }
  const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const ispravne = (z) => obj(z) && Object.entries(z).every(([m, x]) => /^\d{4}-\d{2}$/.test(m) && obj(x) && obj(x.kola) && Object.entries(x.kola).every(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && ['dobijeno', 'izgubljeno', 'preskoceno'].includes(v)) &&
    (x.medalja === undefined || [...MEDALJE, 'nista'].includes(x.medalja)) && (x.datum === undefined || /^\d{4}-\d{2}-\d{2}$/.test(x.datum)));
  return { IMENA, MEDALJE, mesecZa, pocni, nedelje, kolo, kup, zakljuci, ispravne };
})();

// ---------- prikaz ----------
const rivalZa = (pon) => jednom(`rival-${pon}`, () => RIVAL.ko(S, pon, ikonaStavke));
const protivnik = (k = danasKljuc()) => rivalZa(pomeri(k, -danUNedelji(k))); // Stari ja ove nedelje
const kupSada = () => (S.sezonaOd ? SEZONA.kup(S, SEZONA.mesecZa(danasKljuc()), danasKljuc()) : null);
const ZA_MEDALJU = { zlato: 'za zlato', srebro: 'za srebro', bronza: 'za bronzu' };
const datumiKola = (o) => `${kratko(o.pon)}–${kratko(o.kraj)}`;
const slikaPehara = (metal, alt = '') => `<img class="pehar-slika" src="lik3d/slike/pehar-${metal}.webp" alt="${alt}" width="168" height="236">`;

// Žreb kao put do pehara: prvo kolo je dole, svako dobijeno vodi stepenik više.
function zreb(k) {
  const danas = danasKljuc();
  return `<ol class="zreb" style="--n:${k.kola.length}">${k.kola.map((o, i) => {
    const sad = i === k.sad;
    const r = o.pon <= danas ? rivalZa(o.pon) : null;
    const dani = sad ? `<span class="zreb-dani" role="img" aria-label="Ove nedelje: ti ${o.ti}, Stari ja ${o.pro}">${o.dani.map(([d, ishod]) => `<i class="${ishod}">${DANI[danUNedelji(d)].slice(0, 1)}</i>`).join('')}</span>` : '';
    const stanje = !sad ? '' : o.stanje === 'dobijeno' ? 'Kolo je tvoje.' : o.stanje === 'izgubljeno' ? 'Ovo kolo je uzeo Stari ja.' : `Još ${o.jos} ${mnozina(o.jos, 'gem', 'gema', 'gemova')} i ${i === k.kola.length - 1 ? 'pehar je tvoj' : `ideš ${k.kola[i + 1].uKolo}`}.`;
    return `<li class="${o.stanje}${sad ? ' sad' : ''}" style="--i:${i}"${sad ? ' aria-current="step"' : ''}><i class="zreb-znak" aria-hidden="true"></i>
      <div class="zreb-red"><b>${o.ime}</b>${o.pon <= danas && o.stanje !== 'preskoceno' ? `<strong>${o.ti} : ${o.pro}</strong>` : `<span class="sivo">${o.stanje === 'preskoceno' ? 'tajm-aut' : datumiKola(o)}</span>`}</div>
      ${r ? `<span class="sivo">protiv ${r.protiv}</span>` : ''}${dani}${stanje ? `<span class="zreb-jos">${stanje}</span>` : ''}</li>`;
  }).reverse().join('')}</ol>`;
}
// Šta kup donosi: majica samo za zlato, reket i za srebro, patike i za bronzu. Ono što više ne može da se osvoji je zatamnjeno.
const nagradeKupa = (k) => `<div class="kup-nagrade">${ORMAR.komplet(k.m).map((x, i) => {
  const moze = k.medalja ? ORMAR.NAGRADE[k.medalja]?.includes(x.vrsta) : k.borba && ORMAR.NAGRADE[k.borba].includes(x.vrsta);
  return `<figure class="${moze ? '' : 'nema'}">${ORMAR.slika(x)}<figcaption>${['samo zlato', 'zlato i srebro', 'svaka medalja'][i]}</figcaption></figure>`;
}).join('')}</div>`;
function deoKupa() {
  const k = kupSada();
  if (!k) return '';
  if (!k.kola.length) return `<section class="deo kup"><h2>Kup kreće ${kratko(S.sezonaOd)}</h2><p class="sivo">Svaki mesec je jedan kup, a svaka nedelja jedno kolo protiv Starog ja.</p></section>`;
  const metal = k.medalja === 'nista' ? 'nema' : k.medalja || k.borba || 'nema';
  return `<section class="deo kup" style="--n:${k.kola.length}"><header>${slikaPehara(metal)}
      <div><h2>${k.ime}</h2><p>${k.medalja && k.medalja !== 'nista' ? `Osvojio si <b>${k.medalja === 'bronza' ? 'bronzu' : k.medalja}</b>.` : k.borba && !k.medalja ? `Igraš <b>${ZA_MEDALJU[k.borba]}</b>.` : 'Medalje su otišle. Novi kup kreće čim se ovaj završi.'}</p></div></header>
    ${zreb(k)}
    <p class="kup-komplet"><b>${ORMAR.komplet(k.m)[0].ime}</b><span class="sivo">komplet koji postoji samo u ovom kupu</span></p>${nagradeKupa(k)}</section>`;
}
// Red iznad TV semafora na početnoj.
const tvKup = () => { const k = kupSada(); const o = k?.kola[k.sad]; return o ? `<span class="tv-kup">${k.ime}<b>${o.ime.toLowerCase()}</b></span>` : ''; };
// Polica sa osvojenim peharima; prazna mesta čekaju naredne mesece.
function policaPehara() {
  const osv = Object.entries(S.sezone || {}).filter(([, z]) => z.medalja && z.medalja !== 'nista').sort(([a], [b]) => (a < b ? -1 : 1));
  if (!S.sezonaOd) return '';
  const k = kupSada();
  const mesta = [...osv.map(([m, z]) => ({ m, metal: z.medalja })), ...Array.from({ length: Math.max(1, 3 - osv.length) }, () => null)];
  return `<div class="pehari">${mesta.map((x, i) => (x ? `<figure>${slikaPehara(x.metal, `${x.metal}, ${SEZONA.IMENA[+x.m.slice(5) - 1]} kup ${x.m.slice(0, 4)}`)}<figcaption>${MESECI[+x.m.slice(5) - 1]}<small>${x.m.slice(0, 4)}</small></figcaption></figure>` : `<figure class="prazno">${slikaPehara('nema')}<figcaption>${i === osv.length && k && !k.medalja ? `${MESECI[k.m - 1]}<small>u toku</small>` : ''}</figcaption></figure>`)).join('')}</div>`;
}

// Šta je odlučeno od poslednjeg otvaranja: prikaže najviše jedan prozor, medalja ima prednost. Vraća true ako je nešto prikazano.
let cekaSezonu = 0;
function proveriSezonu() {
  clearTimeout(cekaSezonu);
  if (document.querySelector('dialog[open]')) { cekaSezonu = setTimeout(proveriSezonu, 4000); return false; } // rezultat kola ne sme da prođe neviđen iza drugog prozora
  const dog = SEZONA.zakljuci(S, danasKljuc());
  if (!dog.length) return false;
  for (const d of dog) if (d.vrsta === 'medalja') for (const x of ORMAR.komplet(d.kup.m, d.kup.medalja)) S.ormar.ima[x.id] ??= danasKljuc();
  sacuvaj();
  crtaj();
  const med = dog.filter((d) => d.vrsta === 'medalja').at(-1);
  if (med && med.kup.medalja !== 'nista') prozorPehara(med.kup); else prozorKola(dog.filter((d) => d.vrsta === 'kolo').at(-1), med?.kup);
  return true;
}
function prozorKola(d, zavrsen) {
  if (!d) return;
  const { kup: k, kolo: o } = d;
  const i = k.kola.indexOf(o);
  const sledece = k.kola[i + 1];
  const dobio = o.stanje === 'dobijeno';
  const r = rivalZa(o.pon);
  const tvoj = `${o.ime} je ${/a$/.test(o.ime) ? 'tvoja' : 'tvoje'}`;
  const dalje = zavrsen ? `${k.ime} je gotov, bez medalje. Novi kup kreće odmah, od nule.`
    : dobio ? (sledece ? `Ideš ${sledece.uKolo}, ${datumiKola(sledece)}` : '') : k.borba ? `Nisi ispao: od sad igraš <b>${ZA_MEDALJU[k.borba]}</b>.` : 'Medalje su otišle, ali gemovi i paketi se računaju i dalje.';
  prozor(`<h1 tabindex="-1" autofocus>${dobio ? tvoj : `Stari ja je uzeo ${o.uKolo.replace(/^u /, '')}`}</h1>
    <p><b>${o.ti} : ${o.pro}</b> protiv ${r.protiv}. ${dalje}</p>${zreb(k)}
    <button class="glavno siroko" data-akcija="zatvori">${dobio ? 'Idemo dalje' : 'Vraćam se'}</button>`);
  $('prozor').classList.add('list', 'kolo');
  pusti(dobio ? 'pehar' : 'poraz');
  if (dobio) { konfete(70); sudija('Game, set and match.'); }
  haptika();
}
// Dodela: lik na stadionu diže pehar, tribine prave talas, pa se jednim dodirom presvlači u komplet kupa.
let kompletKupa = null;
function prozorPehara(k) {
  const komadi = ORMAR.komplet(k.m, k.medalja);
  const naziv = { zlato: 'Zlato je tvoje', srebro: 'Srebro je tvoje', bronza: 'Bronza je tvoja' }[k.medalja];
  kompletKupa = komadi.map((x) => x.id);
  prozor(`<div class="avatar" data-novo="slavlje" data-pehar="${k.medalja}" data-natpis="${MESECI[k.m - 1].toUpperCase()}|${k.mesec.slice(0, 4)}" role="img" aria-label="Tvoj teniser diže pehar"><img class="stadion" src="lik3d/stadioni/${stadionSada()}-kartica.webp" alt=""></div>
    <div class="dodela-vrh"><h1 tabindex="-1" autofocus>${naziv}</h1><p>${k.ime}, ${k.izgubljeno ? `kola ${k.dobijeno} : ${k.izgubljeno}` : 'bez izgubljenog kola'}</p></div>
    <div class="dodela-dno"><div class="nivo-komadi">${komadi.map((x) => ORMAR.slika(x)).join('')}</div>
      <p>${['U ormar stižu patike', 'U ormar stižu reket i patike', 'U ormar stiže ceo'][komadi.length - 1]} ${komadi.length === 3 ? 'komplet' : 'iz kompleta'} <b>${komadi[0].ime}</b>. Nema ga nigde drugde.</p>
      <button class="glavno siroko" data-akcija="obuciKup">Obuci odmah</button><button class="akcija" data-akcija="zatvori">Kasnije</button></div>`);
  $('prozor').classList.add('dodela');
  konfete(120);
  pusti('pehar');
  haptika();
  sudija('Game, set, match and championship.');
}

if (typeof module !== 'undefined') module.exports = SEZONA;
