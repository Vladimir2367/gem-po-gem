'use strict';
// Duel dana: taktički meč protiv Starog ja. Karte zarađuješ stvarnim stvarima iz dana, a on se hrani tvojim skrolom.
// Dve odluke u svakoj razmeni: pročitaj kuda će da udari (kratko vreme), pa izaberi kartu i deo terena (bez žurbe).
// Ovde su pravila (DUEL, čista logika sa slučajem spolja, pa može da se testira) i ekran; 3D prikaz je u lik3d/duel3d.js.
const DUEL = (() => {
  // snaga udarca, dah koji troši, rizik da pogreši (%), koliko puta po meču; uslov: šta je dan doneo
  const KARTE = [
    { id: 'spin', ime: 'Spin', opis: 'Siguran udarac, vraća dah', snaga: 1.2, dah: -1, rizik: 1, puta: 99, ik: 'spin' },
    { id: 'forhend', ime: 'Forhend', opis: 'Čvrst i pouzdan', snaga: 2.6, dah: 1, rizik: 5, puta: 99, ik: 'forhend' },
    { id: 'bomba', ime: 'Bomba', opis: 'Najjači udarac koji imaš', snaga: 6.2, dah: 3, rizik: 12, puta: 3, ik: 'bomba', uslov: 'Odradi trening' },
    { id: 'kontra', ime: 'Kontra', opis: 'Iza njegovih leđa: jača kad stoji sa strane', snaga: 2.4, dah: 1, rizik: 6, puta: 3, ik: 'kontra', uslov: 'Završi plan dana' },
    { id: 'skracena', ime: 'Skraćena', opis: 'Padne odmah iza mreže: jača što je umorniji', snaga: 2, dah: 1, rizik: 9, puta: 3, ik: 'skracena', uslov: 'Pola liste umesto skrola' },
    { id: 'citam', ime: 'Čitam te', opis: 'Vidiš mu sledeći udarac, a ovaj ti je jači', snaga: 3.6, dah: 0, rizik: 3, puta: 3, ik: 'citam', uslov: 'Čitaj ili uči' },
    { id: 'dah', ime: 'Drugi dah', opis: 'Vraća pet daha', snaga: 1.4, dah: -5, rizik: 2, puta: 1, ik: 'dah', uslov: 'Spavaj 7 sati' },
    { id: 'mirna', ime: 'Mirna ruka', opis: 'Udarac bez ikakvog rizika', snaga: 4, dah: 1, rizik: 0, puta: 2, ik: 'mirna', uslov: 'Završi jutro' },
  ];
  const PO_ID = Object.fromEntries(KARTE.map((k) => [k.id, k]));
  // Navika Starog ja je drugačija svakog dana; ko je pročita, stiže na vreme. o = gde stoji, t = odakle si ti udario, pre = njegov prethodni udarac
  const NAVIKE = [
    { id: 'dijagonala', opis: 'Skoro uvek ide dijagonalno.', bira: ({ o }) => (o ? -o : 0) },
    { id: 'levo', opis: 'Gađa ti bekhend, levu stranu.', bira: () => -1 },
    { id: 'menja', opis: 'Menja stranu posle svakog udarca.', bira: ({ pre }) => (pre ? -pre : 1) },
    { id: 'iza', opis: 'Gađa mesto sa kog si otišao.', bira: ({ t }) => t },
  ];
  const seme = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  // Šta je dan doneo: karte za tebe i prednosti za njega.
  function ruka(s, k, { ucio = false } = {}) {
    const d = Object.fromEntries(deloviDana(s, k).map((x) => [x.id, x]));
    const san = s.time[k]?.san || 0;
    const ima = { bomba: Boolean(d.trening?.ima), kontra: d.plan.ima, skracena: d.navike.ima, citam: ucio, dah: san >= 420, mirna: d.jutro.ima };
    return { ima, skrol: Math.min(3, Math.floor((s.time[k]?.skrol || 0) / 45)), rekord: Object.values(s.log?.[k] || {}).some((z) => z.rekord), odmor: !d.trening };
  }
  // Nivo Starog ja prati tebe: raste posle pobede, spušta se posle poraza (0–10).
  const nivo = (s, k) => Object.keys(s.dueli || {}).filter((d) => d < k).sort().slice(-20).reduce((n, d) => Math.min(10, Math.max(0, n + (s.dueli[d].pobeda ? 1 : -1))), 2);

  // m = { ti, pro, dah, on, karte: { id: preostalo }, t (gde stojiš), o (gde on stoji), ... }; kolone su -1, 0, 1 gledano sa tvoje strane
  const novi = (r, k, niv, snaga = 0.3) => ({
    ti: 0, pro: 0, dah: 8 + (r.ima.dah ? 2 : 0), najvise: 8 + (r.ima.dah ? 2 : 0), on: 8 + Math.floor(niv / 3), nivo: niv, snaga, rekord: r.rekord, skrol: r.skrol, zakljucana: null,
    karte: Object.fromEntries(KARTE.filter((x) => !x.uslov || r.ima[x.id]).map((x) => [x.id, x.puta])), navika: NAVIKE[seme(`${k}-navika`) % NAVIKE.length],
    t: 0, o: 0, pre: 0, cilj: null, spreman: false, vidim: false, mete: [], citanja: 0, pogodaka: 0, razmena: 0, najduza: 0, servira: 'pro',
  });
  const izmedju = (a, x, b) => Math.min(b, Math.max(a, x));

  // Njegov udarac: 72% (pa sve više sa nivoom manje) po navici, inače bilo gde. Vraća kolonu.
  function njegovCilj(m, sl) {
    const po = m.navika.bira({ o: m.o, t: m.t, pre: m.pre });
    return sl() < 0.8 - m.nivo * 0.012 ? po : [-1, 0, 1][Math.floor(sl() * 3)];
  }
  // Ti se nagneš (kolona ili null) i on udari: cena je dah, a kad pogrešiš i kasniš, može i da te prođe.
  function primi(m, cilj, nagib, sl) {
    const daljina = Math.abs(cilj - m.t);
    const pogodio = nagib === cilj;
    const promasio = nagib !== null && !pogodio;
    if (nagib !== null) { m.citanja++; if (pogodio) m.pogodaka++; }
    m.dah -= pogodio ? 0 : daljina * (promasio ? 2 : 1);
    const prolaz = pogodio ? 0.02 : 0.07 + m.nivo * 0.018 + daljina * (promasio ? 0.13 : 0.05) + (m.dah < 0 ? 0.3 : 0);
    m.dah = Math.max(0, m.dah);
    m.pre = cilj;
    m.t = cilj;
    m.spreman = pogodio;
    m.kasni = promasio && daljina > 0;
    return sl() < prolaz ? 'prosao' : 'stigao';
  }
  // Izgledi za kartu i kolonu: { poen, rizik } u procentima, isto se vidi na terenu i računa posle.
  function izgledi(m, id, kolona) {
    const k = PO_ID[id];
    const daljina = Math.abs(kolona - m.o);
    let s = k.snaga + m.snaga * 1.2 + (m.spreman ? 0.9 : 0) + (m.rekord ? 0.4 : 0);
    if (id === 'kontra') s += m.o && kolona === -m.o ? 2.2 : m.o && kolona === m.o ? 3.4 : 0.6;
    if (id === 'skracena') s += (10 - m.on) * 0.55 + (kolona ? 0.4 : 0);
    if (id === 'bomba') s += m.snaga;
    const cekaTu = m.mete.filter((x) => x === kolona).length * 0.45; // tri puta u isto mesto: naučio je
    const odbrana = 4.2 + m.nivo * 0.32 + m.on * 0.2 - daljina * 1.35 + cekaTu;
    return { poen: Math.round(100 * izmedju(0.03, 0.2 + 0.075 * (s - odbrana), 0.92)), rizik: Math.round(izmedju(0, k.rizik + (m.kasni ? 7 : 0) + (m.dah < Math.max(0, k.dah) ? 16 : 0) - (m.spreman ? 2 : 0), 60) * (k.rizik ? 1 : 0)) };
  }
  const moze = (m, id) => (m.karte[id] || 0) > 0 && m.zakljucana !== id;
  // Tvoj udarac. Vraća 'poen', 'greska' ili 'vratio'.
  function udari(m, id, kolona, sl) {
    const { poen, rizik } = izgledi(m, id, kolona);
    const k = PO_ID[id];
    m.karte[id]--;
    m.dah = izmedju(0, m.dah - k.dah, m.najvise);
    m.vidim = id === 'citam';
    m.zakljucana = null;
    m.mete = [...m.mete, kolona].slice(-3);
    m.razmena++;
    m.najduza = Math.max(m.najduza, m.razmena);
    const daljina = Math.abs(kolona - m.o);
    if (sl() * 100 < rizik) return 'greska';
    if (sl() * 100 < poen) return 'poen';
    m.on = Math.max(0, m.on - daljina - (k.snaga > 3 ? 1 : 0) + 0.9);
    m.o = kolona;
    if (sl() < 0.02 + (m.on < 2 ? 0.14 : 0) + k.snaga * 0.005) return 'poen'; // vratio je, ali u mrežu
    if (m.skrol > 0 && m.razmena % 2 === 0) { // „Još jedan video“: skrol ti zaključa jednu kartu na jedan udarac
      const x = Object.keys(m.karte).filter((c) => PO_ID[c].uslov && m.karte[c] > 0);
      if (x.length && sl() < 0.25 * m.skrol) m.zakljucana = x[Math.floor(sl() * x.length)];
    }
    return 'vratio';
  }
  // Kraj poena; na 40:40 sledeći poen odlučuje. Vraća pobednika meča ili null.
  function poenZa(m, ko) {
    m[ko]++;
    m.razmena = 0;
    m.t = m.o = 0;
    m.pre = 0;
    m.mete = [];
    m.spreman = m.kasni = m.vidim = false;
    m.zakljucana = null;
    m.dah = Math.min(m.najvise, m.dah + 3);
    m.on = Math.min(8 + Math.floor(m.nivo / 3), m.on + 3);
    m.servira = m.servira === 'ti' ? 'pro' : 'ti';
    return m[ko] >= 4 ? ko : null;
  }
  const POENI = ['0', '15', '30', '40', 'GEM'];
  return { KARTE, PO_ID, NAVIKE, POENI, ruka, nivo, novi, njegovCilj, primi, izgledi, moze, udari, poenZa };
})();

// ---------- ekran ----------
const DUEL_ZNAK = { // crtež karte, 40×40
  spin: '<circle cx="20" cy="20" r="8"/><path d="M8 20a12 12 0 0 1 21-8M32 20a12 12 0 0 1-21 8M29 6v6h-6M11 34v-6h6"/>', forhend: '<ellipse cx="25" cy="13" rx="7" ry="9" transform="rotate(38 25 13)"/><path d="M19.500 20 9 33M5 14h7M4 20h9"/>',
  bomba: '<circle cx="28" cy="12" r="7"/><path d="M22 18 6 34M20 11 8 20M29 21 19 32"/>', kontra: '<path d="M8 10h13a8 8 0 0 1 0 16H9M15 19l-7 7 7 7"/><circle cx="31" cy="10" r="3.500"/>', skracena: '<path d="M4 24h32M8 24v9M16 24v9M24 24v9M32 24v9M7 19C12 4 22 4 25 16"/><circle cx="26" cy="19" r="3"/>',
  citam: '<path d="M4 20c5-8 10-11 16-11s11 3 16 11c-5 8-10 11-16 11S9 28 4 20z"/><circle cx="20" cy="20" r="5"/>', dah: '<path d="M20 34C10 27 5 21 5 14.500A7.500 7.500 0 0 1 20 12a7.500 7.500 0 0 1 15 2.500C35 21 30 27 20 34zM11 20h5l3-5 3 9 2-4h5"/>', mirna: '<circle cx="20" cy="20" r="14"/><circle cx="20" cy="20" r="7"/><path d="M20 2v7M20 31v7M2 20h7M31 20h7"/>',
};
const znakKarte = (id) => `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DUEL_ZNAK[id]}</svg>`;
const ucioDanas = () => (S.time[danasKljuc()]?.ucenje || 0) >= 15 || Object.values(S.done[danasKljuc()] || {}).some((t) => ['knjiga', 'sijalica'].includes(ikonaStavke(t)));
const rukaDanas = () => DUEL.ruka(S, danasKljuc(), { ucio: ucioDanas() });

// Kartica na početnoj: ruka koju skupljaš tokom dana; karta koja fali kaže čime se zarađuje.
function kartaDuela() {
  const k = danasKljuc();
  if (S.tajmaut?.includes(k)) return '';
  const r = rukaDanas();
  const posebne = DUEL.KARTE.filter((x) => x.uslov);
  const n = posebne.filter((x) => r.ima[x.id]).length;
  const d = S.dueli?.[k];
  return `<section class="karta karta-duela${d?.pobeda ? ' osvojena' : ''}" data-deo="duel"><header><i class="poen-znak" role="img" aria-label="${d ? (d.pobeda ? 'Duel je dobijen' : 'Duel je izgubljen') : 'Duel čeka'}"></i><h2>Duel dana<small>${d ? `${d.pobeda ? 'pobeda' : 'poraz'} ${DUEL.POENI[Math.min(4, d.ti)]} : ${DUEL.POENI[Math.min(4, d.pro)]}` : `${n} od ${posebne.length} karata`}</small></h2></header>
    <div class="ruka-dana">${posebne.map((x) => `<div class="mala-karta${r.ima[x.id] && !(x.id === 'bomba' && r.odmor) ? ' ima' : ''}">${znakKarte(x.id)}<b>${x.ime}</b>${r.ima[x.id] ? '' : `<small>${x.id === 'bomba' && r.odmor ? 'danas je odmor' : x.uslov}</small>`}</div>`).join('')}</div>
    <button class="${d ? '' : 'glavno '}siroko" data-akcija="duel">${ik('karte')}${d ? 'Igraj ponovo, za vežbu' : n ? 'Izađi na teren' : 'Igraj, ali bez karata je teško'}</button></section>`;
}

let duelRadi = null; // { prikaz, prekid } dok je duel otvoren
async function pokreniDuel() {
  const el = $('duel');
  if (el.open) return;
  const k = danasKljuc();
  const r = rukaDanas();
  const niv = DUEL.nivo(S, k);
  const sn = Object.values(snagaSada()).reduce((a, b) => a + b, 0) / 5;
  const m = DUEL.novi(r, k, niv, sn);
  const zaRezultat = !S.dueli?.[k];
  el.innerHTML = `<img class="duel-teren" src="lik3d/stadioni/${stadionSada()}-duel.webp" alt=""><canvas class="duel-platno"></canvas>
    <div class="duel-vrh"><button class="okruglo" data-akcija="duelIzadji" aria-label="Izađi iz duela">${ik('x')}</button><div class="tv duel-tv" id="duel-tv"></div><span class="duel-nivo">nivo ${niv}</span></div>
    <div class="duel-zone" id="duel-zone"></div><p class="duel-vest" id="duel-vest" role="status"></p>
    <div class="duel-dole" id="duel-dole"><p class="duel-ucitava">Izlazite na teren…</p></div>`;
  el.showModal();
  const radi = duelRadi = { prikaz: null, prekid: false };
  try {
    const { duel3d } = await import('./lik3d/duel3d.js');
    if (radi.prekid) return;
    radi.prikaz = await duel3d(el.querySelector('canvas'), { ...izgledLika(), aura: auraSada() });
    if (radi.prekid) return radi.prikaz.ugasi();
  } catch (g) {
    console.warn('duel nije učitan', g);
    el.close();
    return poruka('Duel nije mogao da se učita. Proveri internet, pa probaj ponovo.');
  }
  const tv = () => { $('duel-tv').innerHTML = `<table><tbody>${[['ti', 'Ti'], ['pro', 'Stari ja']].map(([ko, ime]) => `<tr class="${ko}"><th scope="row">${ko === m.servira ? ik('lopta', 'mala') : ''}${ime}</th><td class="tv-poen"><b>${DUEL.POENI[Math.min(4, m[ko])]}</b></td></tr>`).join('')}</tbody></table>`; };
  const vest_ = (t, kl = '') => { const v = $('duel-vest'); if (!v) return; v.textContent = t; v.className = `duel-vest ${kl}`; if (!mirno && t) v.animate([{ opacity: 0, transform: 'translateY(10px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.34, 1.4, .64, 1)' }); };
  const cekaj = (ms) => new Promise((g) => { setTimeout(g, ms); });
  const dah = () => `<div class="duel-dah" role="img" aria-label="Dah: ${Math.round(m.dah)} od ${m.najvise}">${Array.from({ length: m.najvise }, (_, i) => `<i class="${i < Math.round(m.dah) ? 'ima' : ''}"></i>`).join('')}<span>dah</span></div>`;
  const dodir = (koren, izbor, ms) => new Promise((gotovo) => { // čeka dodir na [data-izbor] ili istek vremena
    let t = null;
    const kraj = (v) => { clearTimeout(t); koren.removeEventListener('click', naKlik); radi.otkazi = null; gotovo(v); };
    const naKlik = (e) => { const b = e.target.closest(izbor); if (b && !b.disabled) kraj(b); };
    koren.addEventListener('click', naKlik);
    radi.otkazi = () => kraj(null);
    if (ms) t = setTimeout(() => kraj(null), ms);
  });
  const STRANE = [[-1, 'levo', 'Levo'], [0, 'gore', 'Sredina'], [1, 'desno', 'Desno']];
  tv();
  $('duel-dole').innerHTML = `<div class="duel-uvod"><h1>${r.odmor || r.ima.bomba ? 'Spreman si.' : 'Bez treninga je teže.'}</h1>
    <p>Kad Stari ja zamahne, <b>pogodi kuda udara</b>. Forhend mu češće ide desno, bekhend levo, a svaki dan ima i svoju naviku.</p>
    <p>Onda biraš <b>kartu i deo terena</b>. Procenat je šansa za poen.</p>
    ${r.skrol ? `<p class="sivo">Današnji skrol mu daje „Još jedan video“: ponekad ti zaključa kartu.</p>` : ''}
    <button class="glavno siroko" data-izbor="1">Servis</button></div>`;
  await dodir($('duel-dole'), '[data-izbor]');
  let pobednik = null;
  try { while (!radi.prekid && !pobednik) {
    let ko = null;
    const pocinjem = m.razmena === 0 && m.servira === 'ti';
    if (pocinjem) { m.spreman = true; vest_('Tvoj početni udarac.'); radi.prikaz.vrati(); await cekaj(350); }
    else {
      const cilj = DUEL.njegovCilj(m, Math.random);
      const iskreno = Math.random() < 0.78;
      const forhend = cilj === 0 ? Math.random() < 0.5 : (cilj > 0) === iskreno;
      await radi.prikaz.sprema(forhend);
      const vreme = Math.max(950, 1700 - niv * 55);
      vest_(m.vidim ? `Čitaš ga: ide ${cilj < 0 ? 'levo' : cilj > 0 ? 'desno' : 'u sredinu'}.` : `Sprema ${forhend ? 'forhend' : 'bekhend'}. Kuda ide?`);
      $('duel-dole').innerHTML = `${dah()}<div class="duel-nagib">${STRANE.map(([s, ikona, ime]) => `<button data-izbor="${s}" class="${m.vidim && s === cilj ? 'pravi' : ''}">${s ? ik(ikona) : ik('minus')}<span>${ime}</span></button>`).join('')}</div><div class="duel-vreme"><i style="animation-duration:${vreme}ms"></i></div>`;
      const pocetak = performance.now();
      const b = await dodir($('duel-dole'), '[data-izbor]', vreme);
      if (radi.prekid) break;
      const nagib = b ? +b.dataset.izbor : null;
      if (b) { b.classList.add('izabran'); haptika(); radi.prikaz.pomeri('ti', nagib * 0.55); await cekaj(Math.max(0, Math.min(350, vreme - (performance.now() - pocetak)))); }
      const ishod = DUEL.primi(m, cilj, nagib, Math.random);
      pusti('pok');
      await radi.prikaz.njegov(cilj, ishod === 'prosao', forhend);
      if (radi.prekid) break;
      if (ishod === 'prosao') { ko = 'pro'; vest_(m.kasni ? 'Pogrešna strana. Prošao te je.' : 'Prebrzo. Poen za njega.', 'lose'); }
      else vest_(m.spreman ? 'Pročitan! Udaraš na vreme.' : m.kasni ? 'Kasniš, ali stižeš.' : 'Stigao si.', m.spreman ? 'dobro' : '');
    }
    if (!ko) {
      const [karta_, kol] = await birajUdarac(m, radi, dah, dodir);
      if (radi.prekid) break;
      const ishod = DUEL.udari(m, karta_, kol, Math.random);
      haptika();
      $('duel-zone').innerHTML = '';
      $('duel-dole').innerHTML = dah();
      setTimeout(() => pusti('pok'), 330);
      await radi.prikaz.moj(kol, karta_, ishod);
      if (radi.prekid) break;
      if (ishod === 'poen') { ko = 'ti'; vest_(karta_ === 'skracena' ? 'Skraćena! Nije ni krenuo.' : karta_ === 'bomba' ? 'BOMBA!' : m.o === kol ? 'Iznudio si grešku!' : 'Poen! Nije stigao.', 'dobro'); }
      else if (ishod === 'greska') { ko = 'pro'; vest_('Aut. Rizik se nije isplatio.', 'lose'); }
      else vest_(m.zakljucana ? `Stari ja: „Još jedan video.“ ${DUEL.PO_ID[m.zakljucana].ime} je zaključana.` : 'Vraća.');
    }
    if (ko) {
      const oba40 = m.ti === 3 && m.pro === 3;
      pobednik = DUEL.poenZa(m, ko);
      tv();
      pusti(ko === 'ti' ? 'poen' : 'pok');
      haptika();
      radi.prikaz.kraj(ko, Boolean(pobednik));
      await cekaj(pobednik ? 1700 : 1500);
      if (radi.prekid) break;
      radi.prikaz.vrati();
      if (!pobednik && !oba40 && m.ti === 3 && m.pro === 3) { vest_('40 : 40. Sledeći poen odlučuje.'); await cekaj(1100); }
    }
  } } catch (g) { // prikaz je stao (npr. telefon je oduzeo grafiku aplikaciji u pozadini): izađi, dan ostaje neodigran
    if (radi.prekid) return;
    console.warn('duel je prekinut', g);
    el.close();
    return poruka('Duel je prekinut. Rezultat nije upisan, igraj ponovo.');
  }
  if (radi.prekid) return;
  krajDuela(m, pobednik === 'ti', zaRezultat, r);
}
// Karta pa deo terena; dok je karta izabrana, na terenu piše šansa za svaki deo. Druga karta se menja dodirom.
async function birajUdarac(m, radi, dah, dodir) {
  let id = null;
  const crtajRuku = () => {
    $('duel-dole').innerHTML = `${dah()}<div class="duel-ruka">${DUEL.KARTE.filter((x) => x.id in m.karte).map((x) => { const ok = DUEL.moze(m, x.id); return `<button class="duel-karta${x.uslov ? ' posebna' : ''}" data-karta="${x.id}" aria-pressed="${x.id === id}"${ok ? '' : ' disabled'}>${znakKarte(x.id)}<b>${x.ime}</b><small>${m.zakljucana === x.id ? 'zaključana' : x.dah > 0 ? `−${x.dah} dah` : x.dah < 0 ? `+${-x.dah} dah` : 'bez daha'}</small>${x.puta < 9 ? `<em>×${m.karte[x.id]}</em>` : ''}</button>`; }).join('')}</div>`;
    $('duel-zone').innerHTML = id ? radi.prikaz.mesta(id === 'skracena').map(([x, y], i) => { const e = DUEL.izgledi(m, id, i - 1); return `<button class="zona" data-kol="${i - 1}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--p:${e.poen}" aria-label="${['Levo', 'Sredina', 'Desno'][i]}: šansa za poen ${e.poen}%, rizik ${e.rizik}%"><b>${e.poen}%</b><small>${e.rizik ? `rizik ${e.rizik}` : 'bez rizika'}</small></button>`; }).join('') : '';
    const kr = $('duel-dole').querySelector('.duel-ruka');
    kr.scrollLeft = radi.ruka || 0;
    kr.addEventListener('scroll', () => { radi.ruka = kr.scrollLeft; }, { passive: true });
  };
  id = DUEL.moze(m, radi.poslednja) ? radi.poslednja : 'forhend';
  crtajRuku();
  for (;;) {
    const b = await dodir($('duel'), '[data-karta], [data-kol]');
    if (!b) return [id, 0];
    if (b.dataset.karta) { id = b.dataset.karta; haptika(); crtajRuku(); } else { radi.poslednja = id; return [id, +b.dataset.kol]; }
  }
}
function krajDuela(m, pobeda, zaRezultat, r) {
  const k = danasKljuc();
  if (zaRezultat) {
    const pre = poeniZaDan(S, k).ti;
    (S.dueli ??= {})[k] = { ti: m.ti, pro: m.pro, pobeda };
    bodovi(k, poeniZaDan(S, k).ti - pre, 0);
    sacuvaj();
  }
  pusti(pobeda ? 'pehar' : 'poraz');
  if (pobeda) { konfete(80); sudija('Game, set and match.'); }
  const fale = DUEL.KARTE.filter((x) => x.uslov && !r.ima[x.id] && !(x.id === 'bomba' && r.odmor));
  $('duel-zone').innerHTML = '';
  $('duel-vest').textContent = '';
  $('duel-dole').innerHTML = `<div class="duel-uvod"><h1>${pobeda ? 'Pobedio si Starog ja' : 'Stari ja je bio bolji'}</h1>
    <div class="brojke"><p><b>${DUEL.POENI[Math.min(4, m.ti)]} : ${DUEL.POENI[Math.min(4, m.pro)]}</b>rezultat</p><p><b>${m.citanja ? Math.round((100 * m.pogodaka) / m.citanja) : 0}%</b>pročitanih</p><p><b>${m.najduza}</b>najduža razmena</p></div>
    <p><b>Njegova navika danas:</b> ${m.navika.opis}</p>
    ${fale.length ? `<p class="sivo">Sutra bi ti pomogle: ${fale.slice(0, 2).map((x) => `${x.ime} (${x.uslov.toLowerCase()})`).join(' i ')}.</p>` : ''}
    <button class="glavno siroko" data-akcija="duelIzadji">${zaRezultat && pobeda ? '+2 poena, nazad' : 'Nazad'}</button></div>`;
}
function ugasiDuel() {
  if (!duelRadi) return;
  duelRadi.prekid = true;
  duelRadi.otkazi?.();
  duelRadi.prikaz?.ugasi();
  duelRadi = null;
  $('duel').innerHTML = '';
  osvezi();
}

if (typeof module !== 'undefined') module.exports = DUEL;
