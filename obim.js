'use strict';
// Plan koji uči: jednom nedeljno pogleda svaki mišić (koliko raste, koliko serija stvarno radi, koliko je umoran) i predloži serije
// za sledeću nedelju. Ništa se ne menja dok ne potvrdiš. Kilažu i ponavljanja bira trener.js, ovde se menja samo broj serija.
//   - više serija gradi više mišića, ali svaka sledeća sve manje: Pelland 2025 (67 studija; pomoćni mišić se broji pola serije)
//   - korak je mali, oko petine onoga što već radiš: Scarpelli 2022 (+20% na svoje serije raste bolje od iste brojke za sve)
//   - kad mišić stoji, a spavaš malo ili ponavljanja padaju, više serija samo dodaje umor
//   - zato broj serija raste polako do sredine raspona (prioritet malo preko), jedna po jedna, i to samo dok se oporavljaš
//   - posle dodavanja se poredi rast pre i posle: kad je jasno gori, vraća se na staro i ne proba ponovo tri meseca
// Pravila su probana na izmišljenim vežbačima (alati/trener/sim_obim.js), i tamo gde im previše serija jako škodi.
// S.volumen = { od, delta: { mišić: +n }, pre: {...}, pon, istorija: [{ pon, izmene: [{ misic, za }] }] }; S.trener = { vazni: [grupa], najduze, sam }
const OBIM = (() => {
  const U_NODE = typeof module !== 'undefined';
  const NAP = () => (U_NODE ? require('./napredak.js') : { misiciVezbe, istorija });
  const TR = () => (U_NODE ? require('./trener.js') : TRENER);
  // Serija nedeljno (glavni mišić cela, pomoćni pola): [od koliko ima smisla, preko koliko više umara nego što gradi]. Oprezno, za nekog ko se vraća.
  const GRANICE = {
    Grudi: [8, 16], Leđa: [8, 18], 'Prednje rame': [4, 13], 'Bočno rame': [6, 16], 'Zadnje rame': [4, 12], Biceps: [6, 15], Triceps: [6, 15],
    Stomak: [4, 12], 'Prednja loža': [4, 12], 'Zadnja loža': [4, 10], Zadnjica: [2, 10], 'Donja leđa': [1, 8], Podlaktice: [0, 10], Listovi: [0, 12],
  };
  // Ono što biraš kao prioritet → mišići. Prednje rame već puno dobija od potisaka, pa „Ramena“ znači bočno i zadnje.
  const VAZNI = { Ramena: ['Bočno rame', 'Zadnje rame'], Grudi: ['Grudi'], Leđa: ['Leđa'], Biceps: ['Biceps'], Triceps: ['Triceps'], Stomak: ['Stomak'], Noge: ['Prednja loža', 'Zadnja loža'] };
  const DAN = 864e5;
  const dana = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAN);
  const pomak = (k, n) => new Date(Date.parse(k) + n * DAN).toISOString().slice(0, 10);
  const minuta = (x) => x.serije * (x.sek ? 1.2 : 0.75) + Math.max(0, x.serije - 1) * (x.do || x.sek ? 1.5 : 2.5) + 2; // serija, odmori i prelaz, kao procena u režimu treninga
  const najviseNaVezbi = (x) => (x.do ? 4 : 5);
  const najmanje = (x) => (x.do ? 1 : 2);

  // Broj serija po vežbi kad se plan pomeri za `delta` serija po mišiću. stavke: [{ id, day, misic, serije, do, sek }] → { id: serije } samo za promenjene.
  // Nova serija ide na sporednu vežbu sa najmanje serija, na dan koji ima vremena; manje serija skida se tamo gde ih je najviše.
  function rasporedi(stavke, delta = {}, najduze = 90) {
    const L = stavke.map((x) => ({ ...x }));
    const trajanjeDana = (d) => L.filter((x) => x.day === d).reduce((a, x) => a + minuta(x), 10);
    for (const [misic, n] of Object.entries(delta)) {
      for (let i = 0; i < Math.abs(n); i++) {
        const moze = L.filter((x) => x.misic === misic && !x.sek && (n > 0 ? x.serije < najviseNaVezbi(x) && trajanjeDana(x.day) + 2.3 <= najduze : x.serije > najmanje(x)));
        if (!moze.length) break;
        const tezina = (x) => x.serije + (x.do ? 0 : n > 0 ? 1.6 : -1.6) + trajanjeDana(x.day) / 200;
        moze.sort((a, b) => (n > 0 ? tezina(a) - tezina(b) : tezina(b) - tezina(a)))[0].serije += Math.sign(n);
      }
    }
    return Object.fromEntries(L.filter((x, i) => x.serije !== stavke[i].serije).map((x) => [x.id, x.serije]));
  }

  // Šta se sa mišićem dešava: plan i urađeno (nedeljno), rast snage, koliko vežbi pada, bol.
  function stanje({ log = {}, stavke, danas, telo = 75, svoji, istorija = [] }) {
    const N = NAP();
    const T = TR();
    const dani = Object.keys(log).filter((k) => k < danas).sort();
    const zapisi = dani.flatMap((k) => Object.values(log[k]).map((z) => ({ datum: k, ...z })));
    const prvi = dani[0];
    const nedelja = prvi ? Math.max(1, Math.min(2, dana(prvi, danas) / 7)) : 1;
    const imena = [...new Set(zapisi.map((z) => z.ime))];
    const snage = Object.fromEntries(imena.map((ime) => [ime, T.snagaVezbe(N.istorija(log, ime, danas), danas, telo)]));
    // rast mišića iz svih njegovih vežbi, od dana `od` do `dok`; tačnija vežba vredi više
    const rast = (misic, od, dok) => {
      let w = 0;
      let zb = 0;
      for (const ime of imena) {
        if (N.misiciVezbe(ime, svoji)?.[0] !== misic || !snage[ime]) continue;
        const r = T.rastNedeljno({ tacke: snage[ime].tacke.filter(([d]) => d >= od && d < dok) }, dok, true);
        if (r) { w += 1 / r.se ** 2; zb += r.b / r.se ** 2; }
      }
      return w ? { b: zb / w, se: w ** -0.5 } : null;
    };
    const iz = {};
    for (const misic of new Set(stavke.map((x) => x.misic))) {
      const deo = (ime) => { const m = N.misiciVezbe(ime, svoji); return !m ? 0 : m[0] === misic ? 1 : m.includes(misic) ? 0.5 : 0; };
      const plan = stavke.reduce((a, x) => a + x.serije * deo(x.ime), 0);
      const skoro = zapisi.filter((z) => dana(z.datum, danas) <= 14);
      const ura = skoro.reduce((a, z) => a + z.sets.length * deo(z.ime), 0) / nedelja;
      const glavne = skoro.filter((z) => deo(z.ime) === 1 && !z.laka);
      const promene = istorija.filter((x) => x.izmene.some((y) => y.misic === misic));
      const posl = promene.at(-1);
      iz[misic] = {
        plan, ura, upisa: glavne.length, palo: glavne.length ? glavne.filter(T.palo).length / glavne.length : 0, bol: glavne.find((z) => z.osecaj === 'bol')?.ime || null,
        rast: rast(misic, posl && dana(posl.pon, danas) <= 42 ? posl.pon : pomak(danas, -42), danas),
        pre: posl ? rast(misic, pomak(posl.pon, -42), posl.pon) : null,
        posl: posl ? { za: posl.izmene.find((y) => y.misic === misic).za, nedelja: dana(posl.pon, danas) / 7 } : null,
        // vraćeno na staro: više serija ovom mišiću nije pomoglo, pa se to neko vreme ne proba ponovo
        vraceno: promene.some((x) => dana(x.pon, danas) <= 84 && x.izmene.some((y) => y.misic === misic && y.nazad)),
      };
    }
    return iz;
  }

  const zarez = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
  const serija = (n) => { const c = Math.round(n * 10) / 10; return `${zarez(n)} ${c % 1 || [2, 3, 4].includes(c % 10) && ![12, 13, 14].includes(c % 100) ? 'serije' : 'serija'}`; };
  const proc = (b) => `${b < 0 ? '−' : ''}${zarez(Math.abs(b) * 100)}%`;
  // Odluka za jedan mišić: { za: +1…−2, razlog, zamena?, nazad?, ceka? }
  function odluka(misic, s, { vazan = false, san = 0 } = {}) {
    const [od, doo] = GRANICE[misic] || [2, 12];
    const cilj = od + (doo - od) * (vazan ? 0.62 : 0.42);
    const nedelja = s.posl?.nedelja ?? 99;
    if (s.bol) return { za: -1, razlog: `${s.bol}: bolelo te je. Serija manje dok ne prođe, a ako se ponovi, zameni vežbu.` };
    if (s.upisa < 2) return { za: 0, ceka: true, razlog: 'Premalo upisa za odluku.' };
    const { b, se } = s.rast || {};
    const zna = s.rast && se <= 0.012; // rast je dovoljno siguran da se po njemu odlučuje
    // rast ionako vremenom usporava, pa se vraća samo kad je i sam po sebi slab, a jasno gori nego pre dodavanja
    if (zna && s.posl?.za > 0 && s.pre && nedelja >= 4 && b < 0.002 && b < s.pre.b - 0.7 * Math.hypot(se, s.pre.se)) return { za: -s.posl.za, nazad: true, razlog: `Sa više serija rasteš sporije (${proc(s.pre.b)} pre, ${proc(b)} sada). Vraćam na staro.` };
    if (s.upisa >= 4 && s.palo >= 0.5 && !(zna && b > 0.002) && s.plan > od) return { za: -1, razlog: 'Bar pola vežbi nije stiglo do cilja. Serija manje, da se mišić odmori i opet krene.' };
    if (s.plan > doo * 0.92 && !(zna && b > 0.006)) return { za: -1, razlog: `Sa ${serija(s.plan)} nedeljno je već previše: deo dobija i kroz druge vežbe. Serija manje.` };
    if (zna && b + 0.4 * se < 0.001 && s.plan > cilj + 0.5 && nedelja >= 4) return { za: -1, razlog: `Snaga pada (${proc(b)} nedeljno), a radiš ${serija(s.plan)}. Skidam jednu.` };
    if (s.ura < 0.75 * s.plan) return { za: 0, razlog: `Uradio si ${zarez(s.ura)}, a u planu je ${serija(s.plan)} nedeljno. Prvo to, pa dodajem.` };
    const stoji = zna && b + 0.6 * se < 0.003;
    if (san > 0 && san < 375 && (stoji || s.plan < cilj)) return { za: 0, razlog: `Ima mesta za više, ali spavaš ${Math.floor(san / 60)} h ${Math.round(san % 60)} min. San prvo, serije posle.` };
    if (s.plan + 0.5 < od) return { za: 1, razlog: `Dobija samo ${serija(s.plan)} nedeljno, a pravi rast kreće tek od ${od}.` };
    if (stoji && (s.vraceno || s.plan + 1 > doo)) return { za: 0, zamena: true, razlog: `Stoji (${proc(b)} nedeljno), a više serija mu ne pomaže. Vreme je za drugu vežbu.` };
    if (nedelja < 4) return { za: 0, ceka: true, razlog: `Broj serija je skoro promenjen. Čekam mesec dana da vidim da li radi.` };
    if (s.palo <= 0.34 && !s.vraceno && s.plan + 0.5 < cilj) return { za: 1, razlog: vazan ? `Prioritet ti je${zna ? ` i raste ${proc(b)} nedeljno` : ''}, a stižeš da se odmoriš. Serija više.` : `Radiš ${serija(s.plan)} i oporavljaš se. Do oko ${Math.round(cilj)} se još isplati, pa serija više.` };
    if (stoji && s.plan + 1 <= doo * 0.85) return { za: 1, razlog: `Stoji (${proc(b)} nedeljno), a oporavljaš se. Serija više, da krene.` };
    if (stoji) return { za: 0, zamena: true, razlog: `Stoji (${proc(b)} nedeljno), a radiš ${serija(s.plan)}. Vreme je za drugu vežbu.` };
    return zna ? { za: 0, razlog: `Raste ${proc(b)} nedeljno. Ne diraj ono što radi.` } : { za: 0, ceka: true, razlog: 'Još učim kako rasteš: treba mi oko tri nedelje upisa.' };
  }

  // Predlog za nedelju od `pon`: { izmene: [{ misic, za, od, na, razlog }], ostali: [{ misic, razlog }], zamene: [mišić] } ili null dok nema dovoljno upisa.
  function predlog({ log, stavke, danas, pon, telo, svoji, san, volumen = {}, trener = {} }) {
    const dani = Object.keys(log || {}).filter((k) => k < danas).sort();
    if (dani.length < 4 || dana(dani[0], danas) < 7 || TR().lakaNedelja(log, pon)) return null;
        const vazni = new Set((trener.vazni || []).flatMap((g) => VAZNI[g] || []));
    const najduze = trener.najduze || 90;
    const sada = rasporedi(stavke, volumen.delta, najduze); // plan kakav je sada, sa već prihvaćenim izmenama
    const st = stanje({ log, stavke: stavke.map((x) => ({ ...x, serije: sada[x.id] ?? x.serije })), danas, telo, svoji, istorija: volumen.istorija });
    const izmene = [];
    const ostali = [];
    const delta = { ...volumen.delta };
    const serija = (d, misic) => { const r = rasporedi(stavke, d, najduze); return stavke.filter((x) => x.misic === misic).reduce((a, x) => a + (r[x.id] ?? x.serije), 0); };
    // prioritet prvi, pa oni koji padaju, pa ostali; najviše dva povećanja nedeljno, da telo i vreme stignu
    const red = Object.keys(st).sort((a, b) => vazni.has(b) - vazni.has(a) || st[b].palo - st[a].palo);
    let vise = 0;
    for (const misic of red) {
      const o = odluka(misic, st[misic], { vazan: vazni.has(misic), san });
      if (!o.za || (o.za > 0 && vise >= 2)) { ostali.push({ misic, ...o, za: 0, razlog: o.za > 0 ? 'Ima mesta za više, ali dva povećanja nedeljno su dosta.' : o.razlog }); continue; }
      const pre = serija(delta, misic);
      const nova = { ...delta, [misic]: (delta[misic] || 0) + o.za };
      const na = serija(nova, misic);
      if (na === pre) {
        const pune = stavke.filter((x) => x.misic === misic && !x.sek).every((x) => (sada[x.id] ?? x.serije) >= najviseNaVezbi(x));
        ostali.push({ misic, za: 0, ...(o.za > 0 && pune && { dodaj: true }), razlog: o.za < 0 ? 'Već je na najmanjem broju serija.' : pune ? 'Postojeće vežbe su na najviše serija: za više treba još jedna vežba.' : `Ima mesta za više, ali ne staje u ${najduze} min.` });
        continue;
      }
      delta[misic] = (delta[misic] || 0) + (na - pre);
      if (o.za > 0) vise++;
      izmene.push({ misic, za: na - pre, od: pre, na, razlog: o.razlog, ...(o.nazad && { nazad: true }) });
    }
    return { izmene, ostali, zamene: ostali.filter((x) => x.zamena).map((x) => x.misic), dodaj: ostali.filter((x) => x.dodaj).map((x) => x.misic) };
  }
  // Prihvaćene izmene ulaze u plan od `od`; dani pre toga ostaju kakvi su bili.
  const primeni = (volumen = {}, izmene, pon, od) => {
    const delta = { ...volumen.delta };
    for (const { misic, za } of izmene) { delta[misic] = (delta[misic] || 0) + za; if (!delta[misic]) delete delta[misic]; }
    return { od, delta, pre: volumen.delta || {}, pon, istorija: [...(volumen.istorija || []), ...(izmene.length ? [{ pon, izmene: izmene.map(({ misic, za, nazad }) => ({ misic, za, ...(nazad && { nazad: true }) })) }] : [])].slice(-40) };
  };
  const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const datum = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const deltaOk = (d) => obj(d) && Object.entries(d).every(([m, n]) => m in GRANICE && Number.isInteger(n) && Math.abs(n) <= 20);
  const ispravan = (v) => obj(v) && datum(v.pon) && (v.od === undefined || datum(v.od)) && deltaOk(v.delta || {}) && deltaOk(v.pre || {}) && Array.isArray(v.istorija || []) && (v.istorija || []).every((x) => obj(x) && datum(x.pon) && Array.isArray(x.izmene) && x.izmene.every((y) => y.misic in GRANICE && Number.isInteger(y.za)));
  const ispravanTrener = (t) => obj(t) && (t.vazni === undefined || (Array.isArray(t.vazni) && t.vazni.length <= 2 && t.vazni.every((g) => g in VAZNI))) && (t.najduze === undefined || [60, 75, 90, 120].includes(t.najduze)) && (t.sam === undefined || typeof t.sam === 'boolean');
  return { GRANICE, VAZNI, minuta, rasporedi, stanje, odluka, predlog, primeni, ispravan, ispravanTrener, pomak };
})();
if (typeof module !== 'undefined') module.exports = OBIM;

// ---------- ekran: predlog za sledeću nedelju i podešavanje trenera ----------
const mojTrener = () => ({ vazni: ['Ramena', 'Biceps'], najduze: 90, sam: false, ...S.trener });
// Vežbe iz nedeljnog plana koje važe na dan `k`, sa brojem serija iz plana (bez izmena).
const stavkeObima = (k) => S.training.filter((t) => t.day !== undefined && t.from <= k && (!t.to || k < t.to)).flatMap((t) => {
  const tekst = bezKg(tekstVezbe(t, k, {}, S.stalne));
  const m = meraZa(tekst);
  const ime = m && imeVezbe(tekst);
  const misic = ime && misiciVezbe(ime, S.misici)?.[0];
  return misic ? [{ id: t.id, day: t.day, ime, misic, serije: m.serije, do: m.do, sek: m.sek }] : [];
});
let kesPlana = {}; // id → serije za dan; prazni se pri svakom crtanju
function serijePlana(k) {
  const v = S.volumen;
  const delta = v && (k >= (v.od || v.pon) ? v.delta : v.pre);
  if (!delta || !Object.keys(delta).length) return {};
  return (kesPlana[k] ??= OBIM.rasporedi(stavkeObima(k), delta, mojTrener().najduze));
}
// Nedelja za koju se plan podešava: od nedelje u 17 h sledeća, inače tekuća.
const nedeljaPlana = () => { const danas = danasKljuc(); const pon = pomeri(danas, -danUNedelji(danas)); return danUNedelji(danas) === 6 && new Date().getHours() >= 17 ? pomeri(pon, 7) : pon; };
const prosekSna = (danas) => { const n = Array.from({ length: 14 }, (_, i) => S.time[pomeri(danas, -i)]?.san || 0).filter(Boolean); return n.length >= 5 ? n.reduce((a, b) => a + b, 0) / n.length : 0; };
function predlogPlana(uvek = false) {
  const pon = nedeljaPlana();
  if (!S.training.length || (!uvek && S.volumen?.pon >= pon)) return null;
  const danas = danasKljuc();
  const p = OBIM.predlog({ log: S.log, stavke: stavkeObima(pon > danas ? pon : danas), danas: pomeri(danas, danUNedelji(danas) === 6 ? 1 : 0), pon, telo: telesna(), svoji: S.misici, san: prosekSna(danas), volumen: S.volumen, trener: mojTrener() });
  return p && { ...p, pon };
}
let planSad = null; // otvoren predlog: { izmene, ostali, zamene, pon, ne: Set mišića koje si isključio }
const redPlana = () => {
  const p = predlogPlana();
  if (!p || !(p.izmene.length || p.zamene.length || p.dodaj.length)) return '';
  const n = p.izmene.length + p.zamene.length + p.dodaj.length;
  return poziv('planPredlog', 'trening', 'Predlog za plan', `${n} ${mnozina(n, 'izmena', 'izmene', 'izmena')}`, 'na-redu');
};
// Vežbe za taj mišić kojih nema u planu.
const noveVezbeZa = (misic) => { const ima = new Set(stavkeObima(danasKljuc()).map((x) => x.ime)); return Object.keys(VEZBE).filter((v) => !ima.has(v) && v !== 'Zagrevanje' && misiciVezbe(v, S.misici)?.[0] === misic && !/gumom|lopti/.test(v)); };
function prozorPlana(uvek = false) {
  const p = predlogPlana(uvek);
  if (!p) return prozor(`<h1 tabindex="-1" autofocus>Šta kaže trener</h1><p class="sivo">${TRENER.lakaNedelja(S.log, nedeljaPlana()) ? 'Ovo je lakša nedelja: plan se ne dira, telo se odmara.' : 'Treba mi bar nedelju dana i četiri upisana treninga. Onda svake nedelje gledam svaki mišić i predlažem serije.'}</p><button class="siroko" data-akcija="zatvori">Jasno</button>`);
  planSad = { ...p, ne: new Set(), uvek: uvek && S.volumen?.pon >= p.pon };
  const danas = danasKljuc();
  const uPlanu = stavkeObima(danas);
  const cip = (akcija, ime, v) => `<button class="malo" data-akcija="${akcija}" data-ime="${esc(ime)}" data-v="${esc(v)}">${esc(ime)}</button>`;
  const dan = [...new Set(uPlanu.map((x) => x.day))].sort((a, b) => uPlanu.filter((x) => x.day === a).reduce((n, x) => n + OBIM.minuta(x), 0) - uPlanu.filter((x) => x.day === b).reduce((n, x) => n + OBIM.minuta(x), 0))[0];
  const izmena = (x) => `<li><label><span class="raste"><b>${esc(x.misic)}</b><span class="plan-broj">${broj(x.od)} <i aria-hidden="true">→</i> ${broj(x.na)} serija</span><span class="sivo">${esc(x.razlog)}</span></span>${planSad.uvek ? '' : `<input type="checkbox" switch data-plan="${esc(x.misic)}" checked aria-label="Prihvati: ${esc(x.misic)}">`}</label></li>`;
  prozor(`<h1 tabindex="-1" autofocus>${planSad.uvek ? 'Šta kaže trener' : 'Predlog za plan'}</h1>
    <p class="sivo">${planSad.uvek ? 'Ovako mišići stoje danas. Predlog za plan stiže nedeljom.' : p.pon > danas ? `Od ponedeljka, ${kratko(p.pon)}. Isključi ono što nećeš.` : 'Važi od danas. Isključi ono što nećeš.'}</p>
    ${p.izmene.length ? `${planSad.uvek ? '<h2 class="plan-sledece">Sledeće bih promenio</h2>' : ''}<ul class="plan-izmene">${p.izmene.map(izmena).join('')}</ul>` : planSad.uvek ? '' : '<p>Ovoga puta serije ostaju iste.</p>'}
    ${p.dodaj.map((m) => `<section class="plan-zamena"><h2>${esc(m)} traži još jednu vežbu</h2><p class="sivo">Postojeće su na najviše serija. Dodaj jednu, dve serije:</p><div class="opcije">${noveVezbeZa(m).slice(0, 5).map((v) => cip('spravaDodaj', v, dan)).join('')}</div></section>`).join('')}
    ${p.zamene.map((m) => { const v = uPlanu.filter((x) => x.misic === m).map((x) => x.ime).find((ime) => VEZBE[ime]); const nove = v ? [...VEZBE[v][2].filter((x) => misiciVezbe(x, S.misici)?.[0] === m), ...noveVezbeZa(m)].filter((x, i, a) => a.indexOf(x) === i && !uPlanu.some((y) => y.ime === x)).slice(0, 5) : []; return nove.length ? `<section class="plan-zamena"><h2>${esc(m)}: vreme je za drugu vežbu</h2><p class="sivo">Stoji, a više serija ne pomaže. Umesto „${esc(v)}“ probaj:</p><div class="opcije">${nove.map((x) => cip('spravaUmesto', x, v)).join('')}</div></section>` : ''; }).join('')}
    ${p.ostali.length ? `<details${planSad.uvek ? ' open' : ''}><summary class="sivo">Bez promene (${p.ostali.length})</summary><ul class="plan-ostali">${p.ostali.map((x) => `<li><b>${esc(x.misic)}</b><span class="sivo">${esc(x.razlog)}</span></li>`).join('')}</ul></details>` : ''}
    ${planSad.uvek ? '<button class="siroko" data-akcija="zatvori">Zatvori</button>' : `<button class="glavno siroko" data-akcija="planPrihvati">${p.izmene.length ? 'Prihvati' : 'U redu'}</button>${p.izmene.length ? '<div class="red"><button class="akcija slaba" data-akcija="planOdbij">Ostavi kako je</button></div>' : ''}`}`);
  $('prozor').scrollTop = 0;
}
function primeniPlan(izmene, poruka_ = true) {
  const danas = danasKljuc();
  const { pon } = planSad;
  const pre = S.volumen;
  const radjenDanas = stavkeDana(danas).training.some((t) => t.id in (S.done[danas] || {}));
  S.volumen = OBIM.primeni(S.volumen, izmene, pon, izmene.length ? (pon > danas ? pon : radjenDanas ? pomeri(danas, 1) : danas) : S.volumen?.od || pon);
  planSad = null;
  if ($('prozor').open) $('prozor').close();
  osvezi();
  if (!izmene.length) return poruka_ && poruka('Plan ostaje isti. Javljam se za nedelju dana.');
  haptika();
  vratiPotez = () => { S.volumen = pre ? { ...pre, pon } : OBIM.primeni({}, [], pon, pon); osvezi(); poruka('Vraćeno na staro.'); };
  poruka(`Plan je promenjen: ${izmene.map((x) => `${x.misic.toLowerCase()} ${broj(x.na)}`).join(', ')} serija. <button class="akcija jaka" data-akcija="vratiPotez">Vrati</button>`, true);
}
// Kad je izabrano „menja sam“: izmene uđu pri prvom otvaranju, uz poruku i „Vrati“.
function samPromeniPlan() {
  if (!mojTrener().sam) return;
  const p = predlogPlana();
  if (!p) return;
  planSad = p;
  primeniPlan(p.izmene, false);
}
function deoTrenera() {
  const t = mojTrener();
  return `<section class="deo"><p class="sivo">Kilažu i ponavljanja menja posle svake serije. Broj serija gleda jednom nedeljno, po mišiću: koliko rasteš, koliko si uradio i koliko si umoran.</p>
    <form data-forma="trener" class="levo">
      <fieldset><legend class="sivo">Šta ti je najvažnije? Najviše dva.</legend><div class="segmenti izbor vazni">${Object.keys(OBIM.VAZNI).map((g) => `<label><input type="checkbox" name="vazni" value="${g}"${t.vazni.includes(g) ? ' checked' : ''}>${g}</label>`).join('')}</div></fieldset>
      <fieldset><legend class="sivo">Trening traje najviše</legend><div class="segmenti">${[60, 75, 90, 120].map((m) => `<label><input type="radio" name="najduze" value="${m}"${m === t.najduze ? ' checked' : ''}>${m} min</label>`).join('')}</div></fieldset>
      <fieldset><legend class="sivo">Kad vidi da nešto treba promeniti</legend><div class="segmenti">${[['', 'Predloži'], ['1', 'Menja sam']].map(([v, ime]) => `<label><input type="radio" name="sam" value="${v}"${Boolean(v) === t.sam ? ' checked' : ''}>${ime}</label>`).join('')}</div></fieldset>
      <button class="glavno siroko">Sačuvaj</button></form>
    ${poziv('planStanje', 'izvestaj', 'Kako stoje mišići', 'po jedan')}</section>`;
}
