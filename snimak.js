'use strict';
// Film nedelje: oko minut uspravnog videa za Instagram, napravljen na samom telefonu; ništa se ne šalje na server.
// Priča ide od zore do noći: prazan teren, sedam dana (svaki sa svojim uspesima), kilaže, navike, protivnik, kup, veliki servis i odjavna špica.
// Ovde su podaci, raspored kadrova, natpisi, zvuk, MP4 i prozor; 3D slike crta lik3d/snimak3d.js, a MP4 pakuje mediabunny.js.
const SNIMAK = (() => {
  const U_NODE = typeof module !== 'undefined';
  const NAP = () => (U_NODE ? require('./napredak.js') : { jedanPut, istorija });
  const TR = () => (U_NODE ? require('./trener.js') : TRENER);
  // šta korisnik može da izostavi iz snimka
  const STA = [['kilaze', 'Kilaže'], ['rezultat', 'Rezultat'], ['san', 'San'], ['skrol', 'Skrol'], ['tezina', 'Težina']];

  // Vežba nedelje: prvo novi rekord, pa najveći pravi napredak, pa najteža serija. Vežbe bez kilograma se ne računaju.
  // Kriva i napredak su procena trenera (trener.js), ne pojedinačne serije: jedan dobar dan ne sme da se hvali kao napredak.
  function vezbaNedelje(log, pon, telo) {
    const { jedanPut: jp, istorija: ist } = NAP();
    const T = TR();
    const posle = pomeri(pon, 7);
    const imena = new Set(Object.keys(log || {}).filter((d) => d >= pon && d < posle).flatMap((d) => Object.values(log[d]).map((z) => z.ime)));
    let naj = null;
    for (const ime of imena) {
      const z = ist(log, ime, posle);
      const nove = z.filter((x) => x.datum >= pon);
      const set = nove.flatMap((x) => x.sets).reduce((a, b) => (jp(...b) > jp(...a) ? b : a));
      if (!(set[0] > 0)) continue;
      const s = T.snagaVezbe(z, posle, telo);
      if (!s) continue;
      const r = T.rastNedeljno(s, posle, true);
      const t = s.tacke.filter(([d]) => d >= pomeri(posle, -42));
      const nedelja = t.length > 1 ? Math.round((Date.parse(t.at(-1)[0]) - Date.parse(t[0][0])) / 6048e5) : 0;
      const siguran = r && r.b > 1.3 * r.se && r.b < 0.05 ? r.b : 0; // napredak koji se jasno vidi iznad šuma; preko 5% nedeljno je greška u upisu, ne snaga
      const rekord = nove.some((x) => x.rekord);
      const ocena = (rekord ? 1 : 0) + 4 * siguran * nedelja + jp(...set) / 2000;
      if (!naj || ocena > naj.ocena) naj = { ime, set, rekord, nedelja, rast: Math.exp(s.m) * (1 - Math.exp(-siguran * nedelja)), kriva: z.slice(-10).map((x, i, a) => Math.exp(T.snagaVezbe(z.slice(0, z.length - a.length + i + 1), x.datum, telo)?.m ?? s.m)), ocena };
    }
    return naj;
  }
  const AUTO = 1100; // kg: prosečan manji gradski auto
  // Sedam dana, svaki samo sa onim što je tada stvarno urađeno. Dani koji još nisu došli i dani pre početka se preskaču.
  function dnevnik(s, pon, danas, imeTreninga = () => 'Trening') {
    return [...Array(7)].map((_, i) => pomeri(pon, i)).filter((k) => k <= danas && k >= (s.pocetak || '')).map((k) => {
      const z = Object.values(s.log?.[k] || {});
      return { k, dan: danUNedelji(k), trening: z.length ? imeTreninga(k) : null, kg: Math.round(z.reduce((a, x) => a + x.sets.reduce((b, [kg, p]) => b + kg * p, 0), 0)), rekordi: z.filter((x) => x.rekord).map((x) => ({ ime: x.ime, set: x.sets.reduce((a, b) => (b[0] > a[0] || (b[0] === a[0] && b[1] > a[1]) ? b : a)) })),
        stvari: Object.keys(s.done?.[k] || {}).length, san: s.time?.[k]?.san || 0, gem: Boolean(s.gemovi?.[k]), duel: Boolean(s.dueli?.[k]?.pobeda), predah: Boolean(s.tajmaut?.includes(k)) };
    });
  }
  // Odjavna špica: svi uspesi nedelje, [broj, šta]. Ono čega nije bilo ne pominje se.
  function uspesi(s, pon, st, dani, bez, skrolPre) {
    const m = (n, a, b, c) => { const d = n % 10; const h = n % 100; return d === 1 && h !== 11 ? a : d >= 2 && d <= 4 && (h < 12 || h > 14) ? b : c; };
    const r = [];
    const dodaj = (n, tekst, broj = String(n)) => { if (n > 0) r.push([broj, tekst]); };
    const posle = pomeri(pon, 7);
    const uNedelji = (d) => d >= pon && d < posle;
    const gem = dani.filter((d) => d.gem).length;
    const kg = dani.reduce((a, d) => a + d.kg, 0);
    const rek = dani.reduce((a, d) => a + d.rekordi.length, 0);
    const odmorne = dani.filter((d) => d.san >= 420).length;
    const duel = dani.filter((d) => d.duel).length;
    const bos = (s.rekordi || []).reduce((a, x) => a + (x.trofeji || []).filter((t) => uNedelji(t.datum)).length, 0);
    const odeca = Object.values(s.ormar?.ima || {}).filter((d) => typeof d === 'string' && uNedelji(d)).length;
    const manje = skrolPre && st.skrolDana ? Math.round(skrolPre - st.skrol / st.skrolDana) : 0;
    dodaj(gem, m(gem, 'gem dana', 'gema dana', 'gemova dana'));
    dodaj(st.trening, m(st.trening, 'trening', 'treninga', 'treninga'), st.treningPlan > st.trening ? `${st.trening} od ${st.treningPlan}` : String(st.trening));
    if (!bez.includes('kilaze')) { dodaj(kg, 'kg podignuto', kg.toLocaleString('sr')); dodaj(rek, m(rek, 'novi rekord', 'nova rekorda', 'novih rekorda')); dodaj(bos, m(bos, 'pobeđen najjači stari ja', 'puta pobeđen najjači stari ja', 'puta pobeđen najjači stari ja')); }
    dodaj(st.kvacice, m(st.kvacice, 'urađena stvar', 'urađene stvari', 'urađenih stvari'));
    if (!bez.includes('san')) dodaj(odmorne, m(odmorne, 'noć od 7 sati i više', 'noći od 7 sati i više', 'noći od 7 sati i više'));
    if (!bez.includes('skrol') && manje >= 5) r.push([`−${manje} min`, 'skrola dnevno']);
    dodaj(duel, m(duel, 'dobijen duel', 'dobijena duela', 'dobijenih duela'));
    dodaj(odeca, m(odeca, 'nov komad u ormaru', 'nova komada u ormaru', 'novih komada u ormaru'));
    return r.slice(0, 9);
  }
  // Sve što film može da pokaže; `st` je statistikaNedelje, `kup` i `rival` dolaze iz sezone.
  function podaci(s, pon, st, { kup = null, rival, sledeci = null, telo = 75, danas = pomeri(pon, 6), imeTreninga, skrolPre = null, bez = [] }) {
    const dani = dnevnik(s, pon, danas, imeTreninga);
    const pre = Object.keys(s.tezina || {}).filter((d) => d < pon).sort().at(-1);
    const o = kup?.kola.find((k) => k.pon === pon);
    return { pon, ti: st.ti, pro: st.pro, trening: st.trening, treningPlan: st.treningPlan, kvacice: st.kvacice, tona: dani.reduce((a, d) => a + d.kg, 0), san: st.san, skrol: st.skrol === null ? null : Math.round(st.skrol / st.skrolDana),
      tezina: st.tezina, razlika: st.tezina && pre ? Math.round((st.tezina - s.tezina[pre]) * 10) / 10 : null, vezba: vezbaNedelje(s.log, pon, telo), rival, sledeci, dani, gemova: dani.filter((d) => d.gem).length,
      rekordi: dani.flatMap((d) => d.rekordi).slice(0, 4), uspesi: (b) => uspesi(s, pon, st, dani, b, skrolPre),
      kup: o && o.stanje !== 'preskoceno' ? { ime: kup.ime, m: kup.m, mesec: kup.mesec, kolo: o, sledece: kup.kola[kup.kola.indexOf(o) + 1] || null, borba: kup.borba, medalja: kup.medalja && kup.medalja !== 'nista' && kup.kola.at(-1) === o ? kup.medalja : null } : null };
  }
  // Kadrovi redom; sva trajanja su na pola sekunde, jer je ritam 120 otkucaja. Puna nedelja je oko minut, prazna kraće.
  const TRENING_POKRETI = ['trk', 'servis', 'bekhend', 'forhend', 'trkbek', 'sirom'];
  const MIRNI_POKRETI = ['odbija', 'ponos'];
  const DOBA_DANA = ['dan', 'zalazak', 'jutro', 'noc'];
  // Četiri filma koji se smenjuju iz nedelje u nedelju: isti red kadrova, a drugo svetlo i drugi udarci.
  const VARIJANTE = [
    { naslov: 'zalazak', kilaze: 'zalazak', forhend: 'dan', rekordi: 'noc', navike: 'dan', rival: 'zalazak', kup: 'noc', servis: 'zalazak', spisak: 'noc', kraj: 'noc' },
    { naslov: 'jutro', kilaze: 'dan', forhend: 'zalazak', rekordi: 'zalazak', navike: 'jutro', rival: 'dan', kup: 'zalazak', servis: 'noc', spisak: 'noc', kraj: 'noc' },
    { naslov: 'noc', kilaze: 'noc', forhend: 'jutro', rekordi: 'dan', navike: 'zalazak', rival: 'noc', kup: 'noc', servis: 'dan', spisak: 'noc', kraj: 'zalazak' },
    { naslov: 'dan', kilaze: 'jutro', forhend: 'noc', rekordi: 'jutro', navike: 'dan', rival: 'jutro', kup: 'zalazak', servis: 'zalazak', spisak: 'noc', kraj: 'dan' },
  ];
  const varijanta = (pon) => Math.floor(Date.parse(pon) / 6048e5) % VARIJANTE.length;
  function raspored(p, bez = []) {
    const r = [];
    let od = 0;
    const v = varijanta(p.pon);
    const k = (id, traje, o = {}) => { r.push({ id, traje, od, ulaz: 'lopta', izlaz: 'lopta', ...(VARIJANTE[v][id] && { doba: VARIJANTE[v][id] }), ...o }); od += traje; };
    k('zora', 5, { ulaz: 'rez', izlaz: 'rez' });
    k('tunel', 2.5, { ulaz: 'rez', izlaz: 'rez', doba: VARIJANTE[v].naslov });
    k('naslov', 2.5, { ulaz: 'rez', izlaz: 'zamah' });
    let t = v;
    let m = 0;
    p.dani.forEach((d, i) => k('dan', 2, { i, odelo: i % 4, doba: DOBA_DANA[(i + v) % 4], pokret: d.trening ? TRENING_POKRETI[t++ % TRENING_POKRETI.length] : d.gem ? 'slavi' : MIRNI_POKRETI[m++ % 2], ulaz: 'zamah', izlaz: i < p.dani.length - 1 ? 'zamah' : 'rez' }));
    if (p.tona && !bez.includes('kilaze')) k('kilaze', 4.5, { ulaz: 'rez' });
    if (p.vezba && !bez.includes('kilaze')) k('forhend', 4);
    if (p.rekordi.length && !bez.includes('kilaze')) k('rekordi', 3, { izlaz: 'rez' });
    if (p.kvacice > 4) k('navike', 3, { ulaz: r.at(-1).izlaz === 'rez' ? 'rez' : 'lopta', izlaz: 'rez' });
    if (p.san && !bez.includes('san')) k('lice', 1.5, { ulaz: 'rez', izlaz: 'rez' });
    if (p.skrol !== null && !bez.includes('skrol')) k('saka', 1.5, { ulaz: 'rez', izlaz: 'rez' });
    if (p.tezina && !bez.includes('tezina')) k('okret', 1.5, { ulaz: 'rez', izlaz: 'rez' });
    if (!bez.includes('rezultat')) k('rival', 3.5, { ulaz: 'rez', gubi: p.ti > p.pro });
    if (p.kup) k('kup', 3.5, { slavi: p.kup.kolo.stanje === 'dobijeno' || Boolean(p.kup.medalja) });
    k('servis', 5);
    if (p.uspesi(bez).length > 2) k('spisak', 5.5, { izlaz: 'rez' });
    k('kraj', 4, { ulaz: 'rez' });
    return r;
  }
  return { STA, AUTO, vezbaNedelje, dnevnik, podaci, raspored };
})();

// ---------- natpisi preko 3D slike (1080×1920); srednjih 1300 px je slobodno od dugmadi Instagrama ----------
function natpisiSnimka(p, ime, bez) {
  const KREDA = '#f4f6f2', LOPTA = '#d9f04a', TAMNA = 'rgba(8,14,28,.88)';
  const izmedju = (a, b, u) => Math.min(1, Math.max(0, (u - a) / (b - a)));
  const mek = (a, b, u) => 1 - (1 - izmedju(a, b, u)) ** 3;
  const FONT = '"Sofia Sans Condensed", "Arial Narrow", sans-serif';
  const tekst = (x, s, px, X, Y, { boja = KREDA, t = 800, por = 'left', max = 0, senka = 0 } = {}) => {
    const F = (n) => { x.font = `${t} ${n}px ${FONT}`; };
    F(px);
    if (max) { const s0 = x.measureText(s).width; if (s0 > max) { px *= max / s0; F(px); } }
    x.textAlign = por; x.fillStyle = boja; x.shadowColor = senka ? 'rgba(4,8,18,.6)' : 'transparent'; x.shadowBlur = senka; x.fillText(s, X, Y); x.shadowColor = 'transparent';
    return x.measureText(s).width;
  };
  const uMaski = (x, X, Y, w, h, fn) => { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); fn(); x.restore(); };
  const odozdo = (x, u, X, Y, h, fn) => uMaski(x, 0, Y - h * .9, 1080, h * 1.24, () => { x.translate(0, (1 - u) * h * 1.25); fn(X, Y); }); // red teksta izroni iz svoje linije
  // reč po reč: svaka se spusti na svoje mesto i dobije punu boju
  const reci = (x, s, px, X, Y, u, { boja = KREDA, t = 800, por = 'left', kas = .11, max = 940 } = {}) => {
    x.font = `${t} ${px}px ${FONT}`; const ceo = x.measureText(s).width; if (ceo > max) { px *= max / ceo; x.font = `${t} ${px}px ${FONT}`; }
    const raz = x.measureText(' ').width, W = s.split(' ').map((w) => [w, x.measureText(w).width]); let cx = por === 'center' ? X - (W.reduce((a, [, w]) => a + w, 0) + raz * (W.length - 1)) / 2 : X;
    x.textAlign = 'left'; x.shadowColor = 'rgba(4,8,18,.6)'; x.shadowBlur = 24; x.fillStyle = boja; const a0 = x.globalAlpha;
    W.forEach(([w, sir], i) => { const e = mek(i * kas, i * kas + .42, u); if (e > 0) { x.save(); x.globalAlpha = a0 * e; x.translate(cx + sir / 2, Y + (1 - e) * px * .34); x.scale(1 + (1 - e) * .16, 1 + (1 - e) * .16); x.fillText(w, -sir / 2, 0); x.restore(); } cx += sir + raz; });
    x.shadowColor = 'transparent';
  };
  const loptica = (x, X, Y, r) => { x.fillStyle = LOPTA; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
  const zasenci = (x, od, jak) => { const g = x.createLinearGradient(0, od, 0, 1920); g.addColorStop(0, 'rgba(6,10,20,0)'); g.addColorStop(.55, `rgba(6,10,20,${jak})`); g.addColorStop(1, `rgba(6,10,20,${jak})`); x.fillStyle = g; x.fillRect(0, od, 1080, 1920 - od); };
  const nebo = (x, do_, jak) => { const g = x.createLinearGradient(0, 0, 0, do_); g.addColorStop(0, `rgba(6,10,20,${jak})`); g.addColorStop(.5, `rgba(6,10,20,${jak * .7})`); g.addColorStop(1, 'rgba(6,10,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 1080, do_); };
  const hiljade = (n) => Math.round(n).toLocaleString('sr');
  const broj_ = (n) => String(n).replace('.', ',');
  const JA = (ime || 'Ti').toUpperCase();
  const redovi = JA.includes(' ') && JA.length > 8 ? [JA.slice(0, JA.lastIndexOf(' ')), JA.slice(JA.lastIndexOf(' ') + 1)] : [JA];
  const sluc = (i, n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
  const konf = Array.from({ length: 110 }, (_, i) => ({ x: sluc(i, 1) * 1080, v: 520 + sluc(i, 2) * 620, n: (sluc(i, 3) - .5) * 260, k: sluc(i, 4) * 6, r: 10 + sluc(i, 5) * 13, b: sluc(i, 6) < .5 ? LOPTA : KREDA, o: sluc(i, 7) < .35, z: sluc(i, 8) * .5 }));
  const konfete_ = (x, u) => { for (const k of konf) { const t = u - k.z * .4; if (t < 0) continue; const y = -60 + k.v * t + 160 * t * t; if (y > 1980) continue; x.save(); x.translate(k.x + k.n * t + 30 * Math.sin(t * 5 + k.k), y); x.rotate(k.k + t * 6); x.fillStyle = k.b; if (k.o) { x.beginPath(); x.arc(0, 0, k.r * .6, 0, 7); x.fill(); } else x.fillRect(-k.r, -k.r * .45, 2 * k.r * Math.abs(Math.cos(t * 7 + k.k)), k.r * .9); x.restore(); } };
  const veliki = (x, s, px, Y, u, sek, boja = KREDA) => { const k = 1 + .16 * Math.exp(-Math.max(0, u - sek) * 9) * (u >= sek ? 1 : 0); x.save(); x.translate(540, Y); x.scale(k, k); tekst(x, s, px, 0, 0, { por: 'center', max: 1000, boja }); x.restore(); }; // poskoči u trenutku udarca
  // žig: pločica u boji loptice koja „lupi“ na svoje mesto
  const zig = (x, s, px, X, Y, u) => { if (u < 0) return; const e = Math.min(1, u / .16), k = 1 + 1.1 * (1 - e) ** 2; x.save(); x.font = `800 ${px}px ${FONT}`; const w = x.measureText(s).width + px * .56, h = px * 1.16; x.globalAlpha = e; x.translate(X + w / 2, Y); x.rotate(-.05); x.scale(k, k); x.fillStyle = LOPTA; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, px * .16); x.fill(); x.fillStyle = '#141a06'; x.textAlign = 'center'; x.fillText(s, 0, px * .335); x.restore(); };
  const DANI3 = ['PON', 'UTO', 'SRE', 'ČET', 'PET', 'SUB', 'NED'];
  const uspesi = p.uspesi(bez);
  // nit kroz ceo srednji deo: sedam loptica, a prava skače sa dana na dan
  const nit = (x, i, u) => {
    const X = (j) => 540 + (j - (p.dani.length - 1) / 2) * 124, Y = 286; x.lineWidth = 3; x.strokeStyle = 'rgba(244,246,242,.4)'; x.beginPath(); x.moveTo(X(0), Y); x.lineTo(X(p.dani.length - 1), Y); x.stroke();
    p.dani.forEach((d, j) => { const bio = j < i || (j === i && u > .34); x.beginPath(); x.arc(X(j), Y, 25, 0, 7); x.fillStyle = bio ? (d.gem ? KREDA : 'rgba(16,24,42,.95)') : 'rgba(16,24,42,.8)'; x.fill(); x.lineWidth = 4; x.strokeStyle = bio ? KREDA : 'rgba(244,246,242,.4)'; x.stroke(); tekst(x, DANI3[d.dan][0], 32, X(j), Y + 11, { por: 'center', boja: bio && d.gem ? '#0d1b33' : bio ? KREDA : 'rgba(244,246,242,.55)' }); });
    const w = mek(.02, .36, u), a = i ? X(i - 1) : X(0) - 160; loptica(x, a + (X(i) - a) * w, Y - 52 - 78 * Math.sin(Math.PI * w), 17);
  };
  const redDana = (d) => { // najviše tri reda, od najvažnijeg
    const r = []; if (d.trening) { r.push([d.trening, 124, KREDA]); if (d.kg && !bez.includes('kilaze')) r.push([`${hiljade(d.kg)} kg podignuto`, 82, LOPTA]); } if (d.rekordi.length && !bez.includes('kilaze')) r.push([`rekord: ${d.rekordi[0].ime}`, 78, KREDA]); if (d.stvari) r.push([`${d.stvari} ${mnozina(d.stvari, 'urađena stvar', 'urađene stvari', 'urađenih stvari')}`, d.trening ? 78 : 118, KREDA]); if (d.san >= 420 && !bez.includes('san')) r.push([`${trajanje(d.san)} sna`, 78, LOPTA]);
    if (!r.length) r.push([d.predah ? 'Tajm-aut' : 'Predah', 124, KREDA]); return r.slice(0, 3);
  };

  const PRIKAZ = {
    zora: { ispred(x, u) { const g = 1 - izmedju(2.95, 3.3, u); if (!g) return; nebo(x, 1150, .5 * g); x.globalAlpha = g; reci(x, 'Sedam dana.', 176, 540, 560, u - .5, { por: 'center', kas: .22 }); reci(x, 'Jedan protivnik.', 176, 540, 740, u - 1.6, { por: 'center', kas: .22, boja: LOPTA }); x.globalAlpha = 1; } }, // kad reči odu, na terenu ostanu imena ispisana kredom
    naslov: {
      iza(x, u) { redovi.forEach((r, i) => { const h = redovi.length > 1 ? 330 : 430; odozdo(x, mek(i * .10, .4 + i * .10, u), 540, 610 + i * h * .94, h, (X, Y) => tekst(x, r, h * 1.18, X, Y, { por: 'center', max: 990 })); }); },
      ispred(x, u) { const a = mek(.45, .85, u), b = mek(.6, 1.0, u), kup = `${rasponNedelje(p.pon)}${p.kup ? ` · ${p.kup.ime}, ${p.kup.kolo.ime.toLowerCase()}` : ''}`; x.fillStyle = TAMNA; x.beginPath(); x.roundRect(70, 1336, 940 * a, 176, 16); x.fill(); uMaski(x, 70, 1336, 940 * a, 176, () => { odozdo(x, b, 540, 1418, 84, (X, Y) => tekst(x, `protiv ${p.rival.protiv}`, 88, X, Y, { por: 'center', max: 860 })); odozdo(x, mek(.75, 1.15, u), 540, 1482, 50, (X, Y) => tekst(x, kup, 50, X, Y, { por: 'center', t: 600, boja: LOPTA, max: 860 })); }); },
    },
    dan: {
      iza(x, u, T, kd) { const d = p.dani[kd.i]; x.globalAlpha = .96; veliki(x, DANI3[d.dan], 640, 930, u, .0); x.globalAlpha = 1; },
      ispred(x, u, T, kd) { const d = p.dani[kd.i], R = redDana(d); zasenci(x, 900, .86); nit(x, kd.i, u); let Y = 1500 - R.slice(1).reduce((a, [, px]) => a + px * 1.14, 0); R.forEach(([s, px, boja], i) => { if (i) Y += px * 1.14; const y = Y; odozdo(x, mek(.22 + i * .25, .55 + i * .25, u), 70, y, px, (X, Y_) => tekst(x, s, px, X, Y_, { boja, max: 940, t: i ? 700 : 800, senka: 18 })); }); if (d.gem) zig(x, 'GEM', 104, 770, 1500 - R.slice(1).reduce((a, [, px]) => a + px * 1.14, 0) - R[0][1] * 1.35, u - 1.0); },
    },
    kilaze: {
      iza(x, u) { const n = p.tona * (1 - (1 - izmedju(.2, 2.6, u)) ** 2.4); veliki(x, hiljade(n), 470, 610, u, 2.6); },
      ispred(x, u) {
        zasenci(x, 960, .86); const naj = Math.max(...p.dani.map((d) => d.kg), 1), auta = Math.floor(p.tona / SNIMAK.AUTO), X = (i) => 70 + i * (940 / p.dani.length), w = 940 / p.dani.length - 18;
        p.dani.forEach((d, i) => { const e = mek(.3 + i * .18, .9 + i * .18, u), h = 16 + 190 * (d.kg / naj) * e; x.fillStyle = d.kg ? (d.kg === naj ? LOPTA : KREDA) : 'rgba(244,246,242,.22)'; x.beginPath(); x.roundRect(X(i), 1290 - h, w, h, 10); x.fill(); tekst(x, DANI3[d.dan][0], 36, X(i) + w / 2, 1334, { por: 'center', t: 700, boja: 'rgba(244,246,242,.8)' }); });
        odozdo(x, mek(.25, .7, u), 70, 1460, 118, (X_, Y) => tekst(x, 'kg podignuto', 124, X_, Y, { senka: 20 })); if (auta >= 2) reci(x, `To je oko ${auta} ${mnozina(auta, 'automobil', 'automobila', 'automobila')}.`, 76, 70, 1550, u - 2.7, { t: 700, boja: LOPTA });
      },
    },
    forhend: {
      iza(x, u) { const [kg] = p.vezba.set; veliki(x, broj_(u >= 2 ? kg : Math.round(kg * mek(.3, 2, u))), 610, 800, u, 2); },
      ispred(x, u) {
        const [, pon] = p.vezba.set; zasenci(x, 1000, .84); nebo(x, 520, .4); odozdo(x, mek(.2, .6, u), 70, 318, 110, (X, Y) => tekst(x, p.vezba.ime, 118, X, Y, { max: 940, senka: 24 }));
        odozdo(x, mek(2.0, 2.35, u), 70, 930, 100, (X, Y) => tekst(x, `kg × ${pon}`, 112, X, Y, { senka: 24 })); if (p.vezba.rekord) zig(x, 'novi rekord', 70, 70, 1010, u - 2.3);
        const t = p.vezba.kriva; if (t.length > 1) { // procenjena snaga kroz treninge, kao putanja loptice
          const lo = Math.min(...t), hi = Math.max(...t), X = (i) => 80 + 920 * i / (t.length - 1), Y = (v) => 1440 - 190 * (hi > lo ? (v - lo) / (hi - lo) : .5), a = mek(1.1, 3.0, u) * (t.length - 1), j = Math.floor(a), f = a - j, kx = j >= t.length - 1 ? X(t.length - 1) : X(j + f), ky = j >= t.length - 1 ? Y(t.at(-1)) : Y(t[j]) + (Y(t[j + 1]) - Y(t[j])) * f;
          x.lineWidth = 7; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = KREDA; x.beginPath(); t.forEach((v, i) => { if (i <= j) x[i ? 'lineTo' : 'moveTo'](X(i), Y(v)); }); x.lineTo(kx, ky); x.stroke(); loptica(x, kx, ky, 24);
          if (p.vezba.rast >= .5 && t.at(-1) > t[0]) odozdo(x, mek(2.6, 3.0, u), 70, 1546, 64, (X_, Y_) => tekst(x, `snaga +${broj_(p.vezba.rast.toFixed(1))} kg za ${p.vezba.nedelja} ${mnozina(p.vezba.nedelja, 'nedelju', 'nedelje', 'nedelja')}`, 66, X_, Y_, { t: 700, senka: 16 }));
        }
      },
    },
    rekordi: { ispred(x, u) { zasenci(x, 820, .88); const n = p.rekordi.length, Y0 = 1500 - (n - 1) * 128; odozdo(x, mek(.1, .45, u), 70, Y0 - 150, 130, (X, Y) => tekst(x, n > 1 ? 'Novi rekordi' : 'Novi rekord', 138, X, Y, { senka: 24 })); p.rekordi.forEach((r, i) => { const Y = Y0 + i * 128, e = mek(.5 + i * .5, .85 + i * .5, u); x.fillStyle = 'rgba(244,246,242,.3)'; x.fillRect(70, Y - 88, 940 * e, 2); odozdo(x, e, 70, Y, 80, (X, Y_) => { tekst(x, r.ime, 74, X, Y_, { t: 700, max: 560 }); tekst(x, r.set[0] > 0 ? `${broj_(r.set[0])} kg × ${r.set[1]}` : `${r.set[1]} puta`, 78, 1010, Y_, { por: 'right', boja: LOPTA }); }); }); } },
    navike: {
      iza(x, u) { veliki(x, String(Math.round(p.kvacice * izmedju(.1, 1.9, u))), 540, 620, u, 1.9); },
      ispred(x, u) { // po jedan kvadratić za svaku urađenu stvar, u stubiću svog dana
        zasenci(x, 900, .88); const naj = Math.max(...p.dani.map((d) => d.stvari), 1), v = Math.min(44, 330 / naj), sir = 940 / p.dani.length; let n = 0; p.dani.forEach((d, i) => { const cx = 70 + sir * (i + .5); for (let j = 0; j < d.stvari; j++, n++) { const e = mek(.1 + (n / p.kvacice) * 1.75, .3 + (n / p.kvacice) * 1.75, u); if (!e) continue; const s = (v - 7) * (e < 1 ? .5 + .5 * e : 1); x.fillStyle = d.gem ? LOPTA : KREDA; x.globalAlpha = e; x.beginPath(); x.roundRect(cx - s * 1.3, 1350 - j * v - s, s * 2.6, s, 7); x.fill(); } x.globalAlpha = 1; tekst(x, DANI3[d.dan][0], 36, cx, 1400, { por: 'center', t: 700, boja: 'rgba(244,246,242,.8)' }); });
        odozdo(x, mek(.25, .7, u), 70, 1530, 118, (X, Y) => tekst(x, mnozina(p.kvacice, 'urađena stvar', 'urađene stvari', 'urađenih stvari'), 124, X, Y, { senka: 20, max: 940 }));
      },
    },
    rival: { ispred(x, u) { // TV semafor
      const a = mek(.2, .6, u), c = mek(.5, 1.7, u), H = 158, Y0 = 1190, red = (i, n, v, prvi) => { x.fillStyle = TAMNA; x.fillRect(70, Y0 + i * (H + 6), 940 * a, H); uMaski(x, 70, Y0 + i * (H + 6), 940 * a, H, () => { if (prvi) loptica(x, 122, Y0 + i * (H + 6) + H / 2, 20); tekst(x, n, 92, prvi ? 164 : 104, Y0 + i * (H + 6) + 110, { max: 560 }); x.fillStyle = prvi ? KREDA : 'rgba(244,246,242,.80)'; x.fillRect(760, Y0 + i * (H + 6), 250, H); tekst(x, rezultatTekst(Math.round(v * c)), 128, 885, Y0 + i * (H + 6) + 122, { boja: '#0d1b33', por: 'center', max: 226 }); }); };
      zasenci(x, 900, .6); red(0, JA, p.ti, p.ti >= p.pro); red(1, p.rival.ime.toUpperCase(), p.pro, p.pro > p.ti); reci(x, p.ti > p.pro ? `Nedelja je moja, ${p.rival.ime} čeka revanš.` : p.ti === p.pro ? 'Nerešeno. Nastavak u ponedeljak.' : `Ovu je uzeo ${p.rival.ime}. Revanš u ponedeljak.`, 62, 70, 1130, u - 1.6, { t: 700, kas: .07 }); } },
    lice: { ispred(x, u) { brojka(x, u, trajanje(p.san), 'sna u proseku'); } },
    saka: { ispred(x, u) { brojka(x, u, trajanje(p.skrol), 'skrola dnevno'); } },
    okret: { ispred(x, u) { brojka(x, u, `${broj_(p.tezina)} kg`, p.razlika === null ? 'na vagi' : `${p.razlika > 0 ? '+' : p.razlika < 0 ? '−' : '±'}${broj_(Math.abs(p.razlika))} od prošlog merenja`); } },
    kup: {
      iza(x, u) { if (p.kup.medalja) veliki(x, { zlato: 'ZLATO', srebro: 'SREBRO', bronza: 'BRONZA' }[p.kup.medalja], 520, 810, u, .5); else veliki(x, `${p.kup.kolo.ti}:${p.kup.kolo.pro}`, 560, 830, u, .5); },
      ispred(x, u) { const { kolo: o, sledece, borba, medalja } = p.kup; zasenci(x, 1020, .84); nebo(x, 520, .4); odozdo(x, mek(.1, .5, u), 70, 300, 60, (X, Y) => tekst(x, p.kup.ime, 62, X, Y, { t: 700, boja: LOPTA, senka: 18 })); odozdo(x, mek(.2, .6, u), 70, 404, 110, (X, Y) => tekst(x, o.ime, 118, X, Y, { senka: 24 }));
        const s = medalja ? 'Pehar je moj.' : o.stanje === 'dobijeno' ? (sledece ? `Idem ${sledece.uKolo}.` : 'Kolo je moje.') : o.stanje === 'izgubljeno' ? (borba ? `Sad igram za ${borba === 'bronza' ? 'bronzu' : borba}.` : 'Vraćam se u novom kupu.') : `Još ${o.jos} ${mnozina(o.jos, 'gem', 'gema', 'gemova')} do pobede.`; reci(x, s, 132, 70, 1500, u - .9, { kas: .16 }); },
    },
    servis: { // tišina pre udarca; broj se pojavi tačno u pogotku
      iza(x, u) { if (u >= 3) veliki(x, p.gemova ? `${p.gemova}/${p.dani.length}` : String(p.trening || p.kvacice), 640, 930, u, 3); },
      ispred(x, u) { const g = 1 - izmedju(2.7, 2.95, u); zasenci(x, 1000, .74); if (g > 0) { x.globalAlpha = g; reci(x, 'Svaki dan', 150, 70, 1400, u - .3, { kas: .2 }); reci(x, 'jedan gem.', 150, 70, 1540, u - 1.2, { kas: .2, boja: LOPTA }); x.globalAlpha = 1; } odozdo(x, mek(3.0, 3.35, u), 70, 1500, 150, (X, Y) => tekst(x, p.gemova ? (p.gemova > 4 || p.gemova === 0 ? 'gemova je moje' : p.gemova === 1 ? 'gem je moj' : 'gema su moja') : p.trening ? 'treninga' : 'urađenih stvari', 156, X, Y, { senka: 24, max: 940 })); },
    },
    spisak: { ispred(x, u) { const n = uspesi.length, raz = Math.min(124, 1000 / n), Y0 = 800 - (n - 1) * raz / 2 + 60; reci(x, 'Moja nedelja', 138, 540, Y0 - 150, u - .1, { por: 'center', kas: .16 }); uspesi.forEach(([broj, sta], i) => { const Y = Y0 + i * raz, e = mek(.5 + i * .36, .85 + i * .36, u); if (!e) return; x.fillStyle = 'rgba(244,246,242,.26)'; x.fillRect(80, Y + raz * .28, 920 * e, 2); odozdo(x, e, 0, Y, raz * .66, (_, Y_) => { tekst(x, broj, raz * .74, 440, Y_, { por: 'right', boja: LOPTA, max: 350, senka: 14 }); tekst(x, sta, raz * .56, 480, Y_, { t: 700, max: 520, senka: 14 }); }); }); } },
    kraj: {
      iza(x, u) { redovi.forEach((r, i) => { const h = redovi.length > 1 ? 330 : 430; odozdo(x, mek(.05 + i * .12, .5 + i * .12, u), 540, 560 + i * h * .94, h, (X, Y) => tekst(x, r, h * 1.18, X, Y, { por: 'center', max: 980 })); }); },
      ispred(x, u) { zasenci(x, 1080, .80); konfete_(x, u - .6); odozdo(x, mek(1.0, 1.4, u), 540, 1480, 120, (X, Y) => { const w = (x.font = `800 128px ${FONT}`, x.measureText('Gem po gem').width); loptica(x, X - w / 2 - 14, Y - 42, 30); tekst(x, 'Gem po gem', 128, X + 34, Y, { por: 'center', senka: 24 }); }); if (p.sledeci) odozdo(x, mek(1.4, 1.8, u), 540, 1560, 60, (X, Y) => tekst(x, `Sledeći protivnik: ${p.sledeci.ime}`, 60, X, Y, { por: 'center', t: 700, senka: 18 })); },
    },
  };
  function brojka(x, u, n, opis) { zasenci(x, 940, .86); odozdo(x, mek(.05, .3, u), 70, 1420, 230, (X, Y) => tekst(x, n, 262, X, Y, { max: 940, senka: 26 })); odozdo(x, mek(.18, .46, u), 70, 1516, 84, (X, Y) => tekst(x, opis, 86, X, Y, { t: 700, max: 940, boja: LOPTA, senka: 18 })); }
  // imena iscrtana kredom na samom terenu, u perspektivi
  const teren_ = document.createElement('canvas'); teren_.width = 1640; teren_.height = 1100;
  { const x = teren_.getContext('2d'); const red = (s, Y, vis) => { x.save(); x.font = `800 400px ${FONT}`; const w = x.measureText(s).width; x.translate(820, Y); x.scale(Math.min(1.5, 1600 / w), vis / 280); tekst(x, s, 400, 0, 0, { por: 'center' }); x.restore(); }; red(JA, 540, 470); red(`PROTIV ${p.rival.protiv.toUpperCase()}`, 1040, 380); } // slova su izdužena, jer ih kamera odozgo spljošti
  return { teren: teren_, natpis(sloj, x, k, u) { x.save(); PRIKAZ[k.id]?.[sloj]?.(x, u, k.traje, k); x.restore(); } };
}

// ---------- muzika: napravljena baš za ovaj raspored kadrova; pravi udarci loptice, tribine, bas i akordi ----------
async function zvukSnimka(kadrovi) {
  const T = kadrovi.at(-1).od + kadrovi.at(-1).traje;
  const sr = 48000;
  const C = new OfflineAudioContext(2, Math.ceil(T * sr), sr);
  const uc = (ime) => fetch(`zvuci/${ime}.mp3`).then((r) => r.arrayBuffer()).then((b) => C.decodeAudioData(b));
  const [udarac, odskok, povik] = await Promise.all(['udarac', 'odskok', 'povik'].map(uc));
  const sum = C.createBuffer(2, sr * 3, sr);
  const odjek = C.createBuffer(2, Math.round(sr * 1.5), sr);
  for (let c = 0; c < 2; c++) { const a = sum.getChannelData(c); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; const b = odjek.getChannelData(c); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.exp((-4.2 * i) / sr) * (i < 900 ? i / 900 : 1); }
  const izlaz = new DynamicsCompressorNode(C, { threshold: -14, knee: 10, ratio: 5, attack: 0.004, release: 0.16 });
  izlaz.connect(C.destination);
  const eho = new ConvolverNode(C, { buffer: odjek });
  eho.connect(new GainNode(C, { gain: 0.5 })).connect(izlaz);
  const spoji = (cvor, g, e) => { const G = new GainNode(C, { gain: g }); cvor.connect(G).connect(izlaz); if (e) G.connect(new GainNode(C, { gain: e })).connect(eho); return G; };
  const uzorak = (b, t, g, e = 0.25, brz = 1) => { const n = new AudioBufferSourceNode(C, { buffer: b, playbackRate: brz }); spoji(n, g, e); n.start(Math.max(0, t)); };
  const tup = (t, g, f = 118, d = 0.26) => { const o = new OscillatorNode(C, { frequency: f }); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.4, t + d * 0.4); const G = spoji(o, 0, 0.12); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(0.001, t + d); o.start(t); o.stop(t + d + 0.02); };
  const sumak = (t, d, g, f0, f1, Q, e, napad = 0.002) => { const n = new AudioBufferSourceNode(C, { buffer: sum, loop: true }); const f = new BiquadFilterNode(C, { type: 'bandpass', frequency: f0, Q }); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); const G = spoji(n.connect(f), 0, e); G.gain.setValueAtTime(0.0001, t); G.gain.exponentialRampToValueAtTime(g, t + napad); G.gain.exponentialRampToValueAtTime(0.0005, t + d); n.start(t, Math.random() * 2); n.stop(t + d + 0.02); };
  const pljes = (t, g) => { for (let i = 0; i < 6; i++) sumak(t + Math.random() * 0.022, 0.085, g * (0.6 + Math.random() * 0.5), 950 + Math.random() * 1500, 900 + Math.random() * 900, 1.3, 0.5); };
  const bas = (t, d, f, g) => { const o = new OscillatorNode(C, { type: 'sawtooth', frequency: f }); const l = new BiquadFilterNode(C, { type: 'lowpass', frequency: 230, Q: 4 }); const G = spoji(o.connect(l), 0, 0); G.gain.setValueAtTime(0.0001, t); G.gain.exponentialRampToValueAtTime(g, t + 0.012); G.gain.exponentialRampToValueAtTime(0.001, t + d); o.start(t); o.stop(t + d + 0.02); };
  // akord: dve malo razštimovane testere po tonu, kroz filter koji se polako otvara
  const akord = (t, d, tonovi, g, svetlo) => { const l = new BiquadFilterNode(C, { type: 'lowpass', frequency: 300, Q: 0.7 }); l.frequency.setValueAtTime(300, t); l.frequency.linearRampToValueAtTime(svetlo, t + d * 0.6); const G = spoji(l, 0, 0.55); G.gain.setValueAtTime(0.0001, t); G.gain.linearRampToValueAtTime(g, t + 0.18); G.gain.setValueAtTime(g, t + d - 0.2); G.gain.linearRampToValueAtTime(0.0001, t + d + 0.12); for (const f of tonovi) for (const c of [-6, 7]) { const o = new OscillatorNode(C, { type: 'sawtooth', frequency: f, detune: c }); o.connect(l); o.start(t); o.stop(t + d + 0.14); } };
  const zica = (t, f, g) => { const o = new OscillatorNode(C, { type: 'triangle', frequency: f }); const G = spoji(o, 0, 0.7); G.gain.setValueAtTime(0.0001, t); G.gain.exponentialRampToValueAtTime(g, t + 0.006); G.gain.exponentialRampToValueAtTime(0.0008, t + 0.34); o.start(t); o.stop(t + 0.36); };
  // tribine: stalan žamor koji na velikim trenucima poraste
  const zamor = new GainNode(C, { gain: 0.012 });
  { const n = new AudioBufferSourceNode(C, { buffer: sum, loop: true }); n.connect(new BiquadFilterNode(C, { type: 'bandpass', frequency: 850, Q: 0.6 })).connect(new BiquadFilterNode(C, { type: 'lowpass', frequency: 2600 })).connect(zamor).connect(izlaz); zamor.connect(new GainNode(C, { gain: 0.3 })).connect(eho); n.start(0); }
  const navijaju = (t, g, d) => { zamor.gain.setTargetAtTime(g, t, 0.09); zamor.gain.setTargetAtTime(0.045, t + d, 0.5); };
  const kod = (id) => kadrovi.find((k) => k.id === id);
  const AKORDI = [[55, [220, 261.6, 329.6]], [43.65, [174.6, 220, 261.6]], [65.4, [196, 261.6, 329.6]], [49, [196, 246.9, 293.7]]]; // a, F, C, G
  const bezRitma = []; // delovi gde ritam ćuti
  { const k = kod('zora'); bezRitma.push([0, k.traje]); [[0.43 / 0.93, 1.05 / 0.93], [1.29 / 0.93, 1.91 / 0.93]].forEach(([a, b]) => { uzorak(odskok, k.od + a + (b - a) * 0.45 - 0.01, 1.7, 0.9, 0.96); }); akord(0.1, k.traje - 0.3, [110, 164.8], 0.05, 420); for (let i = 0; i < 4; i++) zica(1 + i, [659.3, 523.3, 587.3, 493.9][i], 0.05); sumak(k.traje - 1.6, 1.6, 0.2, 260, 4200, 0.9, 0.3, 1.5); tup(k.traje, 1, 84, 1); navijaju(k.traje, 0.2, 1.6); }
  { const k = kod('servis'); bezRitma.push([k.od, k.od + 3]); zamor.gain.setTargetAtTime(0.012, k.od, 0.2); for (const t of [0.2, 0.42, 1.1, 1.32, 1.9, 2.1, 2.5, 2.66]) tup(k.od + t, 0.42 + t * 0.12, 62, 0.2); sumak(k.od + 1.2, 1.78, 0.16, 300, 5200, 1, 0.3, 1.7); uzorak(udarac, k.od + 2.99, 2.4, 0.9); tup(k.od + 3, 1, 78, 1.1); sumak(k.od + 3, 0.9, 0.3, 3200, 300, 0.7, 0.8); navijaju(k.od + 3.03, 0.3, 1.6); }
  for (const k of kadrovi.filter((q) => q.id === 'dan')) { sumak(k.od - 0.16, 0.3, 0.2, 700, 2600, 1, 0.2, 0.14); const u = { forhend: 0.75, bekhend: 0.75, trk: 0.88, trkbek: 0.88, servis: 1 }[k.pokret]; if (u) uzorak(udarac, k.od + u - 0.01, 1.7, 0.5, 0.97 + Math.random() * 0.06); if (k.pokret === 'odbija') uzorak(odskok, k.od + 0.45, 1.3, 0.3); if (k.gem) { tup(k.od + 1.08, 0.5, 150, 0.16); pljes(k.od + 1.08, 1.6); navijaju(k.od + 1.1, 0.13, 0.5); } }
  if (kod('kilaze')) { const k = kod('kilaze'); for (let i = 0; i < 16; i++) sumak(k.od + 0.2 + i * 0.15, 0.04, 0.05 + i * 0.008, 1800 + i * 120, 1900 + i * 120, 6, 0.2); tup(k.od + 2.6, 0.9, 82, 0.8); navijaju(k.od + 2.6, 0.16, 0.9); }
  if (kod('forhend')) { const k = kod('forhend'); uzorak(odskok, k.od + 1.2, 0.9, 0.3); uzorak(udarac, k.od + 1.99, 2.1, 0.6); tup(k.od + 2, 0.8, 96, 0.5); navijaju(k.od + 2.05, 0.17, 0.9); }
  if (kod('rekordi')) { const k = kod('rekordi'); (k.koliko ? [...Array(k.koliko).keys()] : [0]).forEach((i) => { tup(k.od + 0.5 + i * 0.5, 0.6, 140, 0.2); uzorak(odskok, k.od + 0.5 + i * 0.5, 1.4, 0.3, 1 + i * 0.05); }); navijaju(k.od + 0.4, 0.2, 1.8); }
  if (kod('navike')) { const k = kod('navike'); for (let i = 0; i < 22; i++) sumak(k.od + 0.12 + i * 0.08, 0.03, 0.09, 2400 + (i % 7) * 260, 2500 + (i % 7) * 260, 8, 0.15); tup(k.od + 1.9, 0.7, 110, 0.4); }
  if (kod('rival')) { const k = kod('rival'); uzorak(udarac, k.od + 0.2, 1.2, 0.5, 0.94); uzorak(odskok, k.od + 0.8, 1.3, 0.3); navijaju(k.od + 0.9, k.gubi ? 0.24 : 0.08, 1.6); }
  for (const id of ['lice', 'saka', 'okret']) if (kod(id)) { uzorak(odskok, kod(id).od, 1.8, 0.35, id === 'okret' ? 1.06 : 1); tup(kod(id).od, 0.6, 130, 0.2); }
  if (kod('kup')) { const k = kod('kup'); tup(k.od + 0.5, 0.75, 92, 0.6); navijaju(k.od + 0.25, k.slavi ? 0.28 : 0.1, 2.4); }
  if (kod('spisak')) navijaju(kod('spisak').od, 0.14, kod('spisak').traje);
  { const k = kod('kraj'); bezRitma.push([k.od + 2.75, T]); uzorak(udarac, k.od, 1.4, 0.5); uzorak(povik, k.od + 0.45, 1, 0.4); tup(k.od + 0.55, 0.8, 96, 0.6); navijaju(k.od + 0.3, 0.32, 2.4); tup(k.od + 2.75, 0.9, 82, 1.1); uzorak(odskok, k.od + 3.4, 1.4, 0.9, 0.96); }
  for (const k of kadrovi) if (k.izlaz === 'lopta') sumak(k.od + k.traje - 0.34, 0.36, 0.16, 380, 3200, 1.1, 0.25, 0.3); // loptica prilazi kameri
  // ritam raste kroz film: prvo bubanj, od dana i žice, a posle servisa sve zajedno i svetliji akordi
  const cuti = (t) => bezRitma.some(([a, b]) => t >= a - 0.01 && t < b - 0.01);
  const posle = kod('servis').od + 3;
  const od0 = kod('naslov').od;
  for (let t = od0, i = 0; t < T - 0.05; t += 2, i++) { const [f, A] = AKORDI[i % 4]; const d = Math.min(2, T - t); if (!cuti(t + 0.5)) akord(t, d, t >= posle ? [...A, A[0] * 2] : A, t >= posle ? 0.05 : 0.036, t >= posle ? 2600 : 1250); if (!cuti(t)) for (let j = 0; j < 8; j++) if (t + j * 0.25 < T && !cuti(t + j * 0.25) && t > od0 + 2) zica(t + j * 0.25, A[[0, 2, 1, 2, 0, 1, 2, 1][j]] * (t >= posle ? 4 : 2), t >= posle ? 0.075 : 0.05); }
  for (let i = Math.round(od0 * 2); i * 0.5 < T - 0.05; i++) {
    const t = i * 0.5;
    if (cuti(t)) continue;
    const f = AKORDI[Math.floor((t - od0) / 2) % 4][0];
    if (i % 2) pljes(t, 1.35); else { tup(t, 0.58); bas(t, 0.3, f, 0.3); }
    if (i % 4 === 2) { tup(t + 0.25, 0.36); bas(t + 0.25, 0.2, f, 0.22); }
    sumak(t + 0.25, 0.03, t >= posle ? 0.2 : 0.13, 7000, 8000, 1.2, 0);
  }
  const b = await C.startRendering();
  let vrh = 0;
  for (let c = 0; c < 2; c++) for (const v of b.getChannelData(c)) vrh = Math.max(vrh, Math.abs(v));
  if (vrh > 0) for (let c = 0; c < 2; c++) { const a = b.getChannelData(c); for (let i = 0; i < a.length; i++) a[i] = 0.96 * Math.tanh((1.7 * a[i]) / vrh); } // mekan limiter: glasno kao ostali snimci na Instagramu, bez krckanja
  return b;
}

// ---------- MP4 ----------
const FPS = 30;
const mozeVideo = () => typeof VideoEncoder === 'function' && 'DecompressionStream' in window;
async function napraviMp4(sn, platno, kadrovi, { napredak, prekid }) {
  const M = await import('./mediabunny.js');
  const T = kadrovi.at(-1).od + kadrovi.at(-1).traje;
  const n = Math.round(T * FPS);
  const x = platno.getContext('2d');
  const video = { codec: 'avc', bitrate: 8e6 };
  if (!(await M.canEncodeVideo('avc', { width: 1080, height: 1920, bitrate: video.bitrate }))) throw new Error('telefon ne ume da napravi H.264 video');
  const out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
  const v = new M.CanvasSource(platno, video);
  out.addVideoTrack(v, { frameRate: FPS });
  let a = null;
  const zvukSn = await zvukSnimka(kadrovi).catch((g) => { console.warn('snimak je bez zvuka', g); return null; });
  if (zvukSn && await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 160e3 })) { a = new M.AudioBufferSource({ codec: 'aac', bitrate: 160e3 }); out.addAudioTrack(a); } // pre iOS 26 nema AAC kodera: snimak je tada nem, muzika se dodaje na Instagramu
  await out.start();
  if (a) { await a.add(zvukSn); a.close(); }
  for (let i = 0; i < n; i++) {
    if (prekid()) { await out.cancel(); return null; }
    sn.crtaj(x, i / FPS);
    x.getImageData(0, 0, 1, 1); // sačekaj da grafika dovrši sliku; bez ovoga koder ume da pročita poluispisanu (crni kvadratići uz ivicu)
    await v.add(i / FPS, 1 / FPS);
    if (i % 3 === 0) { napredak(i / n); await new Promise((r) => { setTimeout(r, 0); }); }
  }
  await out.finalize();
  return new File([out.target.buffer], `gem-po-gem-${kadrovi.pon}.mp4`, { type: 'video/mp4' });
}

// ---------- prozor ----------
let radiSnimak = null; // { pon, sn, zivo } dok je prozor otvoren
let gotovSnimak = null;
const podaciSnimka = (pon) => {
  const danas = danasKljuc();
  const st = statistikaNedelje(S, pon, danas);
  if (!st) return null;
  const sledeci = pomeri(pon, 7) <= danas ? rivalZa(pomeri(pon, 7)) : null;
  const pre = statistikaNedelje(S, pomeri(pon, -7), danas);
  return SNIMAK.podaci(S, pon, st, { danas, imeTreninga, skrolPre: pre?.skrolDana ? pre.skrol / pre.skrolDana : null, kup: S.sezonaOd ? SEZONA.kup(S, SEZONA.mesecZa(pon), danas) : null, rival: rivalZa(pon), sledeci, telo: telesna() });
};
async function otvoriSnimak(pon) {
  const el = $('snimak');
  if (el.open) return;
  if (!mozeVideo()) return poruka('Ovaj telefon ne ume da pravi video. Podeli sliku nedelje.');
  const p = podaciSnimka(pon);
  if (!p) return poruka('Za tu nedelju još nema podataka.');
  const pod = (S.snimak ??= { ime: '', bez: [] });
  gotovSnimak = null;
  el.innerHTML = `<div class="snimak-okvir"><canvas id="snimak-platno" width="1080" height="1920" role="img" aria-label="Pregled filma nedelje"></canvas><p class="snimak-ceka" id="snimak-ceka">Izlazimo na teren…</p></div>
    <button class="okruglo snimak-x" data-akcija="zatvoriSnimak" aria-label="Zatvori">${ik('x')}</button>
    <form class="snimak-dole" id="snimak-dole" data-forma="snimak"><label class="snimak-ime"><span>Ime na semaforu</span><input id="snimak-ime" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="npr. nadimak" value="${esc(pod.ime || '')}"></label>
      <div class="snimak-sta" role="group" aria-label="Šta se vidi">${SNIMAK.STA.map(([id, ime]) => `<button type="button" data-akcija="snimakSta" data-v="${id}" aria-pressed="${!pod.bez.includes(id)}">${ime}</button>`).join('')}</div>
      <button class="glavno siroko" type="button" data-akcija="praviSnimak" id="snimak-pravi" disabled>Napravi film</button></form>`;
  el.showModal();
  el.focus();
  const radi = radiSnimak = { pon, p, sn: null, prekid: false };
  try {
    await Promise.all([600, 700, 800].map((t) => document.fonts.load(`${t} 60px "Sofia Sans Condensed"`, 'Nedelja čćšžđČĆŠŽĐ 0123456789')));
    const { napraviSnimak } = await import('./lik3d/snimak3d.js');
    if (radi.prekid) return;
    const koji = kojiStadion();
    osveziNatpise(radi);
    const m = p.kup?.medalja;
    radi.sn = await napraviSnimak({ izgled: izgledLika(), odece: odeceZaFilm(), stadion: { ...stadionZaScenu(), doba: koji === 'dvorana' ? 'dan' : koji === 'noc' ? 'noc' : 'zalazak', puno: Math.max(0.35, publikaPuna(S, danasKljuc())) }, rival: p.rival.odelo, pehar: m ? { medalja: m, natpis: [MESECI[p.kup.m - 1].toUpperCase(), p.kup.mesec.slice(0, 4)] } : null, kadrovi: radi.kadrovi, natpis: (...a) => radi.n.natpis(...a), teren: radi.n.teren });
    if (radi.prekid) return radi.sn.otpusti();
    pregledSnimka();
    $('snimak-ceka').remove();
    $('snimak-pravi').disabled = false;
  } catch (g) {
    console.warn('snimak nije spreman', g);
    if (!radi.prekid) { el.close(); poruka('Film nije mogao da se spremi. Proveri internet, pa probaj ponovo.'); }
  }
}
// Za svaki dan u nedelji druga majica iz ormara, najnovije prvo; ko ima samo jednu, nosi nju.
const odeceZaFilm = () => {
  const { nosi, ima } = S.ormar;
  const jos = (vrsta) => Object.keys(ima).filter((id) => ORMAR.PO_ID[id]?.vrsta === vrsta && id !== nosi[vrsta]).sort((a, b) => String(ima[b]).localeCompare(String(ima[a])));
  const sorc = jos('sorc');
  return jos('majica').slice(0, 3).map((majica, i) => ORMAR.odelo({ ...S.ormar, nosi: { ...nosi, majica, ...(sorc[i] && { sorc: sorc[i] }) } }));
};
function osveziNatpise(radi) {
  radi.kadrovi = SNIMAK.raspored(radi.p, S.snimak.bez);
  for (const k of radi.kadrovi) { if (k.id === 'dan') k.gem = radi.p.dani[k.i].gem; if (k.id === 'rekordi') k.koliko = radi.p.rekordi.length; }
  radi.kadrovi.pon = radi.pon;
  radi.n = natpisiSnimka(radi.p, S.snimak.ime.trim(), S.snimak.bez);
  radi.sn?.postavi(radi.kadrovi, radi.n.teren);
}
// Pregled pre snimanja: najlepši trenuci se smenjuju, a kad se nešto promeni, odmah se vidi taj kadar.
const TRENUCI = { tunel: 0.9, naslov: 1.6, dan: 1.35, kilaze: 3.4, forhend: 2.6, rekordi: 2.2, navike: 2.3, lice: 0.9, saka: 0.9, okret: 1.3, rival: 2.6, kup: 2.2, servis: 3.05, spisak: 4.6, kraj: 2.3, zora: 3.6 };
function pregledSnimka(id = 'servis') {
  const r = radiSnimak;
  if (!r?.sn || r.pravi) return;
  const crt = (k) => r.sn.crtaj($('snimak-platno').getContext('2d'), k.od + TRENUCI[k.id]);
  crt(r.kadrovi.find((q) => q.id === id) || r.kadrovi.at(-1));
  clearInterval(r.smena);
  let i = r.kadrovi.findIndex((q) => q.id === id);
  if (!mirno) r.smena = setInterval(() => { if (r.prekid || r.pravi) return clearInterval(r.smena); i = (i + 1) % r.kadrovi.length; crt(r.kadrovi[i]); }, 1500);
}
async function praviSnimak() {
  const r = radiSnimak;
  if (!r?.sn || r.pravi) return;
  r.pravi = true;
  clearInterval(r.smena);
  const dole = $('snimak-dole');
  dole.innerHTML = '<div class="snimak-traka" role="progressbar" aria-label="Pravljenje snimka" aria-valuemin="0" aria-valuemax="100"><i></i></div><p id="snimak-stanje">Pravim muziku. Ostavi aplikaciju otvorenu.</p>';
  const traka = dole.querySelector('.snimak-traka');
  let budno = null;
  navigator.wakeLock?.request('screen').then((b) => { budno = b; }, () => {});
  const t0 = performance.now();
  try {
    await r.sn.spremno; // slike stadiona za sve kadrove
    const f = await napraviMp4(r.sn, $('snimak-platno'), r.kadrovi, { prekid: () => r.prekid, napredak: (u) => {
      traka.style.setProperty('--p', `${u * 100}%`);
      traka.setAttribute('aria-valuenow', Math.round(u * 100));
      const jos = Math.round(((performance.now() - t0) / 1000) * (1 / Math.max(u, 0.02) - 1));
      if (u > 0.08) $('snimak-stanje').textContent = `Snimam film, još oko ${jos > 90 ? `${Math.round(jos / 60)} min` : `${jos} s`}. Ostavi aplikaciju otvorenu.`;
    } });
    if (!f || r.prekid) return;
    gotovSnimak = f;
    const url = r.url = URL.createObjectURL(f);
    document.querySelector('.snimak-okvir').innerHTML = `<video src="${url}" playsinline loop controls></video>`;
    const v = document.querySelector('.snimak-okvir video');
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); // bez svežeg dodira iPhone pušta samo nem snimak; zvuk se uključi na zvučniku
    dole.innerHTML = `<button class="glavno siroko" type="button" data-akcija="podeliSnimak">${ik('podeli')}Podeli</button><button class="akcija" type="button" data-akcija="snimakIzNova">Promeni i napravi ponovo</button>`;
    pusti('nivo');
    haptika();
  } catch (g) {
    console.warn('snimak nije napravljen', g);
    if (r.prekid) return;
    $('snimak').close();
    poruka('Film nije uspeo na ovom telefonu. Podeli sliku nedelje umesto njega.');
  } finally { budno?.release?.(); r.pravi = false; }
}
function podeliSnimak() {
  const f = gotovSnimak;
  if (!f) return;
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {}); // otkazano deljenje nije greška
  const a = document.createElement('a');
  a.href = radiSnimak.url;
  a.download = f.name;
  a.click();
}
function ugasiSnimak() {
  const r = radiSnimak;
  if (!r) return;
  r.prekid = true;
  clearInterval(r.smena);
  const gasi = () => { r.sn?.otpusti(); if (r.url) URL.revokeObjectURL(r.url); };
  if (r.pravi) setTimeout(gasi, 400); else gasi();
  radiSnimak = gotovSnimak = null;
  $('snimak').innerHTML = '';
  sacuvaj();
  kljucScene = '';
  osveziScenu();
}

if (typeof module !== 'undefined') module.exports = SNIMAK;
