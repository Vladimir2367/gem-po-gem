'use strict';
// Ormar: odeća, reketi, stadioni, potezi i svetlo koje skupljaš. Lice je uvek otkriveno: nema kačketa ni naočara.
// Jedan komad stiže za svaki osvojen gem dana, a nivo donosi ceo komplet. Boje i uzorke crta lik3d.js (majicaMat, tkanina, patikaMat).
const ORMAR = (() => {
  // retkost: 1 običan, 2 redak, 3 legendaran
  const K = (vrsta, id, ime, retkost, o) => ({ id, vrsta, ime, retkost, o });
  const KOMADI = [
    // majice: kroj 'rukav' ili 'bez'; tip je uzorak (0 jednobojna, 1 pruga, 2 iglice, 3 lenta, 4 gornji deo, 5 bočni paneli, 6 rukavi, 7 šav loptice, 8 preliv, 9 ševron, 10 loptice, 11 mozaik, 12 dve polovine, 13 tri pruge, 14–25 šare mesečnih kupova)
    K('majica', 'm-bela', 'Bela, prva', 1, { kroj: 'rukav', tip: 0, boja: '#e9e7e0' }),
    K('majica', 'm-bez-teget', 'Teget bez rukava', 1, { kroj: 'bez', tip: 0, boja: '#22324d', okov: '#e9e7e0' }),
    K('majica', 'm-pruga', 'Plava pruga', 1, { kroj: 'rukav', tip: 1, boja: '#e9e7e0', b1: '#2b5fd0', okov: '#2b5fd0' }),
    K('majica', 'm-rukavi', 'Koral rukavi', 1, { kroj: 'rukav', tip: 6, boja: '#f3efe4', b1: '#e8553a', rukav: '#e8553a', okov: '#e8553a' }),
    K('majica', 'm-iglice', 'Iglice', 1, { kroj: 'rukav', tip: 2, boja: '#f3efe4', b1: '#3b5688', okov: '#22324d' }),
    K('majica', 'm-zeleni-vrh', 'Zeleni vrh', 1, { kroj: 'rukav', tip: 4, boja: '#f3efe4', b1: '#1f7a4d', b2: '#e0a93b', rukav: '#1f7a4d', okov: '#f3efe4' }),
    K('majica', 'm-bez-krem', 'Krem bez rukava', 1, { kroj: 'bez', tip: 0, boja: '#efe8d6', okov: '#1f6b48' }),
    K('majica', 'm-siva', 'Kišni dan', 1, { kroj: 'rukav', tip: 0, boja: '#8b95a3', okov: '#22324d', znak: 1, b1: '#22324d' }),
    K('majica', 'm-lenta', 'Lenta', 1, { kroj: 'rukav', tip: 3, boja: '#f3efe4', b1: '#1f7a4d', b2: '#e0a93b', okov: '#1f7a4d' }),
    K('majica', 'm-tri', 'Tri pruge 74', 2, { kroj: 'rukav', tip: 13, boja: '#f0e3c8', b1: '#b5532c', okov: '#5a3a28' }),
    K('majica', 'm-paneli', 'Crveni paneli', 1, { kroj: 'rukav', tip: 5, boja: '#c8402b', b1: '#22324d', b2: '#f3efe4', rukav: '#22324d', okov: '#f3efe4' }),
    K('majica', 'm-bez-sljaka', 'Šljaka bez rukava', 1, { kroj: 'bez', tip: 5, boja: '#b04a24', b1: '#7d3117', b2: '#f0e3c8', okov: '#f0e3c8' }),
    K('majica', 'm-sevron', 'Ševron', 2, { kroj: 'rukav', tip: 9, boja: '#f3efe4', b1: '#8c2b3b', b2: '#22324d', okov: '#8c2b3b' }),
    K('majica', 'm-loptice', 'Hiljadu loptica', 2, { kroj: 'rukav', tip: 10, boja: '#143d2c', b1: '#d9f04a', okov: '#d9f04a' }),
    K('majica', 'm-pola', 'Pola-pola', 2, { kroj: 'rukav', tip: 12, boja: '#2b5fd0', b1: '#e8553a', b2: '#f3efe4', rukav: '#2b5fd0', okov: '#f3efe4' }),
    K('majica', 'm-suton', 'Suton', 2, { kroj: 'rukav', tip: 8, boja: '#f08a4b', b1: '#27345c', okov: '#f3efe4' }),
    K('majica', 'm-sav', 'Šav loptice', 2, { kroj: 'rukav', tip: 7, boja: '#22324d', b1: '#d9f04a', okov: '#d9f04a' }),
    K('majica', 'm-led', 'Led', 2, { kroj: 'rukav', tip: 8, boja: '#f2f6fa', b1: '#5fa8d8', okov: '#f2f6fa' }),
    K('majica', 'm-bez-noc', 'Noćna bez rukava', 2, { kroj: 'bez', tip: 5, boja: '#14181f', b1: '#d9f04a', b2: '#14181f', okov: '#d9f04a' }),
    K('majica', 'm-dvorana', 'Dvorana', 2, { kroj: 'rukav', tip: 1, boja: '#6e1f2e', b1: '#e0a93b', b2: '#e0a93b', okov: '#e0a93b' }),
    K('majica', 'm-mozaik', 'Mozaik 86', 2, { kroj: 'rukav', tip: 11, boja: '#f3efe4', b1: '#2b5fd0', b2: '#e8553a', okov: '#22324d' }),
    K('majica', 'm-mozaik-noc', 'Mozaik, ponoć', 3, { kroj: 'rukav', tip: 11, boja: '#141c30', b1: '#2f8f83', b2: '#e0a93b', okov: '#e0a93b' }),
    K('majica', 'm-finale', 'Zlatno finale', 3, { kroj: 'rukav', tip: 9, boja: '#12151c', b1: '#e2b24a', b2: '#f3efe4', okov: '#e2b24a', znak: 1 }),
    K('majica', 'm-bez-legenda', 'Legenda bez rukava', 3, { kroj: 'bez', tip: 3, boja: '#f3efe4', b1: '#e2b24a', b2: '#12151c', okov: '#12151c' }),

    K('sorc', 's-teget', 'Teget', 1, { boja: '#24345a', pruga: '#e9e7e0' }), K('sorc', 's-beli', 'Beli', 1, { boja: '#e9e7e0', pruga: '#24345a' }),
    K('sorc', 's-crni', 'Crni', 1, { boja: '#171b22', pruga: '#5a6472' }), K('sorc', 's-zeleni', 'Tamnozeleni', 1, { boja: '#17452f', pruga: '#f0e3c8' }),
    K('sorc', 's-krem', 'Krem', 1, { boja: '#d9cbb0', pruga: '#5a3a28' }), K('sorc', 's-koral', 'Koral', 2, { boja: '#d9503a', pruga: '#f3efe4' }),
    K('sorc', 's-bordo', 'Bordo', 2, { boja: '#6e1f2e', pruga: '#e0a93b' }), K('sorc', 's-led', 'Ledeni', 2, { boja: '#9cc4e0', pruga: '#f3efe4' }),
    K('sorc', 's-noc', 'Noćni, žuta pruga', 2, { boja: '#14181f', pruga: '#d9f04a' }), K('sorc', 's-zlato', 'Crni sa zlatom', 3, { boja: '#12151c', pruga: '#e2b24a' }),

    K('patike', 'p-bele', 'Bele', 1, { osn: '#f6f5f1', boja: '#c9ced8' }), K('patike', 'p-koral', 'Koral šav', 1, { osn: '#f6f5f1', boja: '#ff5f3c' }),
    K('patike', 'p-plave', 'Plavi šav', 1, { osn: '#f6f5f1', boja: '#2b5fd0' }), K('patike', 'p-zelene', 'Zelena peta', 1, { osn: '#f3efe4', boja: '#1f7a4d' }),
    K('patike', 'p-teget', 'Teget', 1, { osn: '#22324d', boja: '#e9e7e0', pertle: '#e9e7e0' }), K('patike', 'p-guma', 'Guma 74', 2, { osn: '#f0e3c8', boja: '#b5532c', pertle: '#f0e3c8' }),
    K('patike', 'p-sljaka', 'Za šljaku', 2, { osn: '#e6d8c0', boja: '#8a3a1c' }), K('patike', 'p-crne', 'Crne', 1, { osn: '#1b1e24', boja: '#5a6472', pertle: '#d7dade' }),
    K('patike', 'p-lajm', 'Loptica', 2, { osn: '#1b1e24', boja: '#d9f04a', pertle: '#d9f04a' }), K('patike', 'p-led', 'Led', 2, { osn: '#dcebf5', boja: '#5fa8d8' }),
    K('patike', 'p-crvene', 'Crvene', 2, { osn: '#c8402b', boja: '#f3efe4' }), K('patike', 'p-zlatne', 'Zlatni đon', 3, { osn: '#f6f5f1', boja: '#e2b24a', pertle: '#12151c' }),

    K('carape', 'c-bele', 'Bele', 1, { boja: '#f1f0ec' }), K('carape', 'c-plave', 'Dve plave pruge', 1, { boja: '#f1f0ec', pruga: '#2b5fd0' }),
    K('carape', 'c-koral', 'Dve crvene pruge', 1, { boja: '#f1f0ec', pruga: '#e8553a' }), K('carape', 'c-zelene', 'Dve zelene pruge', 1, { boja: '#f1f0ec', pruga: '#1f7a4d' }),
    K('carape', 'c-crne', 'Crne', 1, { boja: '#1b1e24', pruga: '#8b95a3' }), K('carape', 'c-lajm', 'Žute kao loptica', 2, { boja: '#d3e646', pruga: '#1b1e24' }),
    K('carape', 'c-bordo', 'Bordo', 2, { boja: '#6e1f2e', pruga: '#e0a93b' }), K('carape', 'c-zlato', 'Zlatne pruge', 3, { boja: '#12151c', pruga: '#e2b24a' }),

    K('reket', 'r-koral', 'Koral', 1, { ram: '#ff5f3c' }), K('reket', 'r-plavi', 'Plavi', 1, { ram: '#2b5fd0' }),
    K('reket', 'r-crni', 'Mat crni', 1, { ram: '#20242c', zice: '#cfd6de' }), K('reket', 'r-beli', 'Beli, crveni vrh', 1, { ram: '#eceae3', b2: '#c8402b', drska: '#e9e7e0' }),
    K('reket', 'r-zeleni', 'Zeleno-beli', 1, { ram: '#1f7a4d', b2: '#f3efe4' }), K('reket', 'r-drvo', 'Drveni 74', 2, { ram: '#a9713f', b2: '#6b4021', zice: '#e8dcc0', drska: '#5a3a28' }),
    K('reket', 'r-teget-zlato', 'Teget i zlato', 2, { ram: '#1c2a49', b2: '#e0a93b', zice: '#f3efe4' }), K('reket', 'r-lajm', 'Žute žice', 2, { ram: '#20242c', b2: '#d9f04a', zice: '#d9f04a' }),
    K('reket', 'r-led', 'Led', 2, { ram: '#cfe4f2', b2: '#5fa8d8', zice: '#f3f8fb', drska: '#e9e7e0' }), K('reket', 'r-suton', 'Suton', 2, { ram: '#f08a4b', b2: '#27345c' }),
    K('reket', 'r-zlato', 'Zlatni', 3, { ram: '#e2b24a', b2: '#12151c', zice: '#fff3d0' }), K('reket', 'r-noc', 'Ponoć', 3, { ram: '#10131a', b2: '#2f8f83', zice: '#7fe0d0' }),

    K('traka', 't-bela', 'Bela traka', 1, '#efede6'), K('traka', 't-crvena', 'Crvena traka', 1, '#e0432f'), K('traka', 't-teget', 'Teget traka', 1, '#22324d'),
    K('traka', 't-lajm', 'Žuta traka', 2, '#d3e646'), K('traka', 't-zlatna', 'Zlatna traka', 3, '#e2b24a'),
    K('znojnica', 'z-bela', 'Bela znojnica', 1, '#efede6'), K('znojnica', 'z-crvena', 'Crvena znojnica', 1, '#e0432f'), K('znojnica', 'z-plava', 'Plava znojnica', 1, '#2b5fd0'),
    K('znojnica', 'z-lajm', 'Žuta znojnica', 2, '#d3e646'), K('znojnica', 'z-crna', 'Crna znojnica', 1, '#1b1e24'),
    K('sat', 'w-crni', 'Crni sat', 1, '#1b1e26'), K('sat', 'w-beli', 'Beli sat', 1, '#e9e7e0'), K('sat', 'w-koral', 'Koral sat', 2, '#e8553a'), K('sat', 'w-zlatni', 'Zlatni sat', 3, '#c79a3c'),
    K('lancic', 'l-srebro', 'Srebrni lančić', 2, '#cfd4da'), K('lancic', 'l-zlato', 'Zlatni lančić', 3, '#e2b24a'),
    K('torba', 'b-koral', 'Koral torba', 2, '#e8553a'), K('torba', 'b-zelena', 'Zelena torba', 2, '#1f7a4d'), K('torba', 'b-zlatna', 'Zlatna torba', 3, '#d9a640'),
  ];
  // Mesečni kup (sezona.js) daje komplet koji se drugačije ne može dobiti: majica za zlato, reket i za srebro, patike i za bronzu.
  const KUPOVI = [
    ['Pahulje', { tip: 15, boja: '#17294b', b1: '#e6eff7', b2: '#8fbfe2', okov: '#e6eff7' }, { ram: '#17294b', b2: '#e6eff7', zice: '#bcd9ef' }, { osn: '#e8eff5', boja: '#17294b', pertle: '#8fbfe2' }],
    ['Karo', { tip: 16, boja: '#efe5d0', b1: '#7a1f35', b2: '#c98f35', okov: '#7a1f35' }, { ram: '#7a1f35', b2: '#efe5d0', drska: '#c98f35' }, { osn: '#efe5d0', boja: '#7a1f35', pertle: '#c98f35' }],
    ['Košava', { tip: 17, boja: '#25706c', b1: '#eaf3ee', b2: '#8fcabd', okov: '#eaf3ee', rukav: '#1d5a57' }, { ram: '#25706c', b2: '#eaf3ee', zice: '#d5ece5' }, { osn: '#eaf3ee', boja: '#25706c' }],
    ['Kabanica', { tip: 18, boja: '#f2c51d', b1: '#1d3557', b2: '#dfeaf2', okov: '#1d3557' }, { ram: '#f2c51d', b2: '#1d3557' }, { osn: '#f2c51d', boja: '#1d3557', pertle: '#fbf6e2' }],
    ['Linije terena', { tip: 19, boja: '#b84e26', b1: '#f6efe2', b2: '#d9f04a', okov: '#f6efe2' }, { ram: '#b84e26', b2: '#f6efe2', zice: '#f6efe2', drska: '#5a2c17' }, { osn: '#f6efe2', boja: '#b84e26' }],
    ['Pokošena trava', { tip: 20, boja: '#4b8a42', b1: '#3a7336', b2: '#f5f4ee', okov: '#f5f4ee' }, { ram: '#f5f4ee', b2: '#3a7336', drska: '#5b3a7d' }, { osn: '#f7f6f1', boja: '#3a7336', pertle: '#5b3a7d' }],
    ['Talasi', { tip: 21, boja: '#1b5ea6', b1: '#eaf4f8', b2: '#6cc0dc', okov: '#eaf4f8' }, { ram: '#1b5ea6', b2: '#6cc0dc', zice: '#eaf4f8' }, { osn: '#eaf4f8', boja: '#1b5ea6', pertle: '#6cc0dc' }],
    ['Zenit', { tip: 22, boja: '#f4ead3', b1: '#e2622b', b2: '#f3b02c', okov: '#a83a1d', rukav: '#e2622b' }, { ram: '#e2622b', b2: '#f3b02c', zice: '#fff1cf' }, { osn: '#f4ead3', boja: '#e2622b', pertle: '#f3b02c' }],
    ['Munja', { tip: 23, boja: '#15161d', b1: '#ffe04a', b2: '#6f5be0', okov: '#6f5be0' }, { ram: '#15161d', b2: '#ffe04a', zice: '#ffe04a' }, { osn: '#15161d', boja: '#ffe04a', pertle: '#6f5be0' }],
    ['Opalo lišće', { tip: 24, boja: '#33402e', b1: '#e39a33', b2: '#c4512a', okov: '#e39a33' }, { ram: '#8a4a22', b2: '#e39a33', zice: '#f0dfb8', drska: '#33402e' }, { osn: '#e9dcc0', boja: '#8a4a22', pertle: '#c4512a' }],
    ['Pepito', { tip: 25, boja: '#ebe6da', b1: '#25262b', okov: '#8c2b3b' }, { ram: '#25262b', b2: '#ebe6da', drska: '#8c2b3b' }, { osn: '#ebe6da', boja: '#25262b', pertle: '#8c2b3b' }],
    ['Praznični džemper', { tip: 14, boja: '#8b1d2a', b1: '#f4eddf', b2: '#1f5e40', okov: '#f4eddf' }, { ram: '#8b1d2a', b2: '#f4eddf', zice: '#f4eddf', drska: '#1f5e40' }, { osn: '#f4eddf', boja: '#8b1d2a', pertle: '#1f5e40' }],
  ];
  const NAGRADE = { zlato: ['majica', 'reket', 'patike'], srebro: ['reket', 'patike'], bronza: ['patike'] };
  const idKupa = (mesec, vrsta) => `kup-${String(mesec).padStart(2, '0')}-${vrsta}`;
  KUPOVI.forEach(([ime, m, r, p], i) => { for (const [vrsta, o] of [['majica', { kroj: 'rukav', ...m }], ['reket', r], ['patike', p]]) KOMADI.push({ ...K(vrsta, idKupa(i + 1, vrsta), ime, 4, o), mesec: i + 1 }); });
  const PO_ID = Object.fromEntries(KOMADI.map((k) => [k.id, k]));
  // Komplet kupa za mesec (1–12); sa medaljom samo ono što ona nosi.
  const komplet = (mesec, medalja = 'zlato') => (NAGRADE[medalja] || []).map((v) => PO_ID[idKupa(mesec, v)]);
  // Komadi kupa se broje tek kad ih osvojiš, da „od koliko“ ne raste unapred.
  const ukupno = (o) => KOMADI.filter((k) => k.retkost < 4 || k.id in o.ima).length;
  const VRSTE = [['majica', 'Majice'], ['sorc', 'Šorts'], ['patike', 'Patike'], ['carape', 'Čarape'], ['reket', 'Reketi'], ['traka', 'Trake'], ['znojnica', 'Znojnice'], ['sat', 'Satovi'], ['lancic', 'Lančići'], ['torba', 'Torbe']];
  // bez ovih lik ne može; ostalo se skida drugim dodirom
  const OBAVEZNO = new Set(['majica', 'sorc', 'patike', 'carape', 'reket']);
  const POCETNO = ['m-bela', 's-teget', 'p-bele', 'c-bele', 'r-koral', 'w-crni'];
  // Nivo (indeks u NIVOI) → komplet koji donosi. Nivo 0 je početni komplet.
  const KOMPLETI = [
    POCETNO, ['m-bez-teget', 't-bela'], ['m-pruga', 'z-plava', 'c-plave'], ['m-zeleni-vrh', 's-zeleni', 'r-zeleni'], ['m-bez-krem', 'p-zelene', 'c-zelene'],
    ['m-paneli', 'p-koral', 's-beli'], ['m-sav', 'r-lajm', 'p-lajm'], ['m-suton', 'r-suton', 'l-srebro'], ['m-mozaik-noc', 's-crni', 'r-noc'], ['m-finale', 's-zlato', 'p-zlatne', 'r-zlato', 'l-zlato'],
  ];
  // Stadion: podloga turnira se menja sama (kao i do sad), a noćni centralni teren se otključava i važi za svaku podlogu.
  const STADIONI = [['turnir', 'Teren turnira', 'Menja se sa svakim osvojenim turnirom.', 0], ['noc', 'Noćni centralni teren', 'Reflektori i pune tribine.', 10]];
  // Proslava posle osvojenog gema i na dodir; stav je kako lik stoji dok čeka.
  const POTEZI = [['slavlje', 'Pesnica', 0], ['sirom', 'Ruke ka tribinama', 3], ['skok', 'Skok', 7], ['ponos', 'Šampionski stav', 14]];
  // Boja traga loptice i svetla pod nogama; niz osvojenih gemova je otključava.
  const AURE = [['zuta', 'Loptica', '#d9f04a', 0], ['koral', 'Koral', '#ff7a55', 3], ['led', 'Led', '#8fd0ff', 5], ['zlato', 'Zlato', '#ffc94d', 10]];

  const novOrmar = () => ({ ima: Object.fromEntries(POCETNO.map((id) => [id, 0])), nosi: Object.fromEntries(POCETNO.map((id) => [PO_ID[id].vrsta, id])), paketi: {}, stadion: 'turnir', potez: 'slavlje', aura: 'zuta' });
  // Komplete do sadašnjeg nivoa dobija odmah, i oni koji su nivo osvojili pre ormara. Vraća id-jeve koji su upravo stigli.
  function dodajKomplete(o, nivo, danas) {
    const novi = KOMPLETI.slice(0, nivo + 1).flat().filter((id) => !(id in o.ima));
    for (const id of novi) o.ima[id] = danas;
    return novi;
  }
  // Odeća za lik3d.js
  const odelo = (o) => {
    const r = {};
    for (const [vrsta] of VRSTE) { const k = PO_ID[o.nosi[vrsta]]; if (k) r[vrsta] = k.o; else if (vrsta === 'sat') r.sat = null; }
    return r;
  };
  const obuci = (o, id) => {
    const k = PO_ID[id];
    if (!k || !(id in o.ima)) return false;
    if (o.nosi[k.vrsta] === id) { if (OBAVEZNO.has(k.vrsta)) return false; delete o.nosi[k.vrsta]; } else o.nosi[k.vrsta] = id;
    return true;
  };
  // Slučajan, ali isti za isti dan: ponovno otvaranje ne menja šta je u paketu.
  const seme = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32; };
  // Paket za osvojen gem dana. Retkost: 62% običan, 31% redak, 7% legendaran; na svaki sedmi gem zaredom bar redak. Duplikata nema.
  function otvoriPaket(o, dan, niz = 0) {
    if (o.paketi[dan]) return null;
    const nema = KOMADI.filter((k) => k.retkost < 4 && !(k.id in o.ima));
    if (!nema.length) return null;
    const x = seme(`${dan}-retkost`);
    let r = x < 0.07 ? 3 : x < 0.38 ? 2 : 1;
    if (niz > 0 && niz % 7 === 0) r = Math.max(2, r);
    const izbor = [r, r - 1, r + 1, r - 2, r + 2].map((q) => nema.filter((k) => k.retkost === q)).find((a) => a.length);
    // majica je najređe dosadna: malo češće nego ostalo
    const kutija = izbor.flatMap((k) => (k.vrsta === 'majica' ? [k, k] : [k]));
    const k = kutija[Math.floor(seme(`${dan}-komad`) * kutija.length)];
    o.ima[k.id] = dan;
    o.paketi[dan] = k.id;
    return k;
  }
  const otkljucano = (lista, id, broj) => { const s = lista.find((x) => x[0] === id); return Boolean(s) && broj >= s.at(-1); };
  const ispravan = (o) => {
    const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
    return obj(o) && obj(o.ima) && Object.entries(o.ima).every(([id, d]) => typeof id === 'string' && (d === 0 || /^\d{4}-\d{2}-\d{2}$/.test(d))) &&
      obj(o.nosi) && Object.values(o.nosi).every((id) => typeof id === 'string') && obj(o.paketi) && Object.entries(o.paketi).every(([d, id]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && typeof id === 'string') &&
      STADIONI.some(([id]) => id === o.stadion) && POTEZI.some(([id]) => id === o.potez) && AURE.some(([id]) => id === o.aura);
  };

  // ---------- sličica komada za mrežu u ormaru i za paket ----------
  const c = (x) => x || '#e9e7e0';
  const zvezda = (x, y, r, boja, w) => `<path d="M${x} ${y - r}v${2 * r}M${(x - r * .87).toFixed(1)} ${(y - r / 2).toFixed(1)}l${(r * 1.73).toFixed(1)} ${r}M${(x + r * .87).toFixed(1)} ${(y - r / 2).toFixed(1)}l${(-r * 1.73).toFixed(1)} ${r}" stroke="${boja}" stroke-width="${w}" stroke-linecap="round"/>`;
  const uzorak = (o) => {
    const { tip = 0, b1 = o.boja, b2 } = o;
    const M = { 1: `<path d="M9 21h22v5H9z" fill="${b1}"/>`, 2: [12, 16, 20, 24, 28].map((x) => `<path d="M${x} 10V35" stroke="${b1}" stroke-width=".9"/>`).join(''), 3: `<path d="M9 28 31 14v7L9 35z" fill="${b1}"/>${b2 ? `<path d="M9 26 31 12" stroke="${b2}" stroke-width="1.2"/>` : ''}`,
      4: `<path d="M9 8h22v13H9z" fill="${b1}"/>${b2 ? `<path d="M9 21.4h22" stroke="${b2}" stroke-width="1.3"/>` : ''}`, 5: `<path d="M9 8h5l2 27H9zM31 8h-5l-2 27h7z" fill="${b1}"/>${b2 ? `<path d="M14 8l2 27M26 8l-2 27" stroke="${b2}" stroke-width="1"/>` : ''}`,
      7: `<path d="M12 11c6 5 6 17 0 23M28 11c-6 5-6 17 0 23" stroke="${b1}" stroke-width="2" fill="none"/>`, 8: `<path d="M9 8h22v28H9z" fill="url(#prel-${b1.slice(1)}-${o.boja.slice(1)})"/>`, 9: `<path d="M9 19l11 8 11-8v5l-11 8-11-8z" fill="${b1}"/>${b2 ? `<path d="M9 15.5l11 8 11-8" stroke="${b2}" stroke-width="1.6" fill="none"/>` : ''}`,
      10: [[13, 14], [20, 14], [27, 14], [16.5, 19], [23.5, 19], [13, 24], [20, 24], [27, 24], [16.5, 29], [23.5, 29]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="${b1}"/>`).join(''), 11: `<path d="M12 12l5 4-5 3zM19 18l6-3 1 6zM13 26l7-3-2 7zM24 27l5-5v7z" fill="${b1}"/><path d="M21 11l5 1-3 4zM15 21l4 1-4 4zM26 17l3-3v6zM19 32l4-6 2 6z" fill="${b2}"/>`,
      12: `<path d="M20 8h11v28H20z" fill="${b1}"/>${b2 ? `<path d="M20 11V35" stroke="${b2}" stroke-width="1.2"/>` : ''}`, 13: [17, 21, 25].map((y) => `<path d="M9 ${y}h22v2H9z" fill="${b1}"/>`).join(''),
      14: `<path d="M9 14.500l2.200-2.500 2.200 2.500 2.200-2.500 2.200 2.500 2.200-2.500 2.200 2.500 2.200-2.500 2.200 2.500 2.200-2.500 2.200 2.500" stroke="${b1}" stroke-width="1.100" fill="none"/>${[13, 20, 27].map((x) => zvezda(x, 19.5, 2.6, b1, 1)).join('')}<path d="M9 24h22v7H9z" fill="${b1}"/>${[11.5, 16, 20.5, 25, 29.5].map((x) => `<path d="M${x} 24.600l2.100 4.600h-1.600v1.200h-1v-1.200h-1.600z" fill="${b2}"/>`).join('')}<path d="M9 34h22" stroke="${b1}" stroke-width="1.100" stroke-dasharray="1.100 1.100"/>`,
      15: [[13, 14, 2.4], [21, 13, 3.2], [28, 17, 2.4], [15.5, 21, 3.3], [24, 23, 3], [12, 29, 2.6], [20, 31, 3], [28, 30, 2.5]].map(([x, y, r]) => zvezda(x, y, r, b1, .9)).join('') + [[17, 16], [25, 18], [11, 18], [20, 26], [16, 33], [25, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".700" fill="${b2}"/>`).join(''),
      16: `<path d="M13 9l3.700 6.500L13 22l-3.700-6.500zM27 9l3.700 6.500L27 22l-3.700-6.500zM20 22l3.700 6.500L20 35l-3.700-6.500z" fill="${b1}"/><path d="M9 28.500 24.500 4M9 9l15.500 26M31 28.500 15.500 4M31 9 15.500 35" stroke="${b2}" stroke-width=".700" stroke-dasharray="1.500 1"/>`,
      17: [[11, 14], [15, 20], [10, 26], [16, 32]].map(([x, y]) => `<path d="M${x} ${y}h10.500a2 2 0 1 0-1.900-2.700" stroke="${b1}" stroke-width="1.300" fill="none" stroke-linecap="round"/><path d="M${x + 3} ${y - 2.4}h4" stroke="${b2}" stroke-width=".800" stroke-linecap="round"/>`).join(''),
      18: [[13, 14], [20, 14], [27, 14], [16.5, 20], [23.5, 20], [13, 26], [20, 26], [27, 26], [16.5, 32], [23.5, 32]].map(([x, y]) => `<path d="M${x + .6} ${y - 2.6}q2.300 2.900 .900 4.300a1.900 1.900 0 0 1-3-1.400q.300-1.300 2.100-2.900z" fill="${b1}"/>`).join(''),
      19: `<path d="M12 12h16v22H12zM14 12v22M26 12v22M14 17.500h12M14 28.500h12M20 17.500v11M11.500 23h17" stroke="${b1}" stroke-width=".900" fill="none"/><circle cx="23" cy="26" r="1.300" fill="${b2}"/>`,
      20: `${[9, 15, 21, 27].map((x) => `<path d="M${x} 8h3v28h-3z" fill="${b1}"/>`).join('')}<path d="M9 17h22M20 17v2" stroke="${b2}" stroke-width="1.100"/>`,
      21: [[0, 13], [1, 17], [0, 21], [1, 25], [0, 29], [1, 33]].map(([n, y]) => [9, 15, 21, 27, 33].map((x) => `<circle cx="${x + n * 3}" cy="${y + 2}" r="3" fill="${o.boja}" stroke="${b1}" stroke-width=".800"/><circle cx="${x + n * 3}" cy="${y + 2}" r="1.300" fill="${b2}"/>`).join('')).join(''),
      22: `<circle cx="11.500" cy="9" r="4.200" fill="${b2}"/>${[[6.2, 1.8], [9.4, 1.5], [12.4, 1.2], [15.3, .9], [18, .6]].map(([r, w]) => `<circle cx="11.500" cy="9" r="${r}" fill="none" stroke="${b1}" stroke-width="${w}"/>`).join('')}`,
      23: `<path d="M22.500 9 14.500 22h4.200L15.800 34.500 25.500 19h-4.600L27 9z" fill="${b1}" stroke="${b2}" stroke-width="1.100" stroke-linejoin="round"/>`,
      24: [[13, 14, 20, b1], [20.5, 13, -40, b2], [27.5, 15, 60, b1], [16, 20.5, -70, b2], [24, 21.5, 15, b1], [12.5, 27, 50, b1], [20, 28, -20, b2], [27.5, 28, -60, b2], [16, 33.5, 10, b1], [24, 34, 70, b1]].map(([x, y, u, f]) => `<path d="M0-3.200Q2.600 0 0 3.200-2.600 0 0-3.200zM0 3v1.700" transform="translate(${x} ${y}) rotate(${u})" fill="${f}" stroke="${f}" stroke-width=".500"/>`).join(''),
      25: Array.from({ length: 6 * 8 }, (_, i) => { const x = 9 + (i % 6) * 4; const y = 7 + Math.floor(i / 6) * 4; return `M${x} ${y}h2v2h-2zM${x + 2} ${y}h1l-1 1zM${x + 4} ${y}v1l-1 1h-1zM${x} ${y + 2}h1l-1 1zM${x + 2} ${y + 2}v1l-1 1h-1z`; }).reduce((a, d) => a + d, '<path d="') + `" fill="${b1}"/>` };
    return M[tip] || '';
  };
  let redni = 0;
  function sklopSlike(k) {
    const { o } = k;
    const u = `o${redni++}`;
    const senka = `<path d="M9 8h22v28H9z" fill="url(#${u}-s)"/>`;
    const def = `<defs><linearGradient id="${u}-s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient>${o.tip === 8 ? `<linearGradient id="prel-${o.b1.slice(1)}-${o.boja.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="${o.boja}"/><stop offset="1" stop-color="${o.b1}"/></linearGradient>` : ''}`;
    const crtez = {
      majica: () => {
        const telo = 'M13 5.5Q20 10 27 5.5L31 8V36H9V8Z';
        const bez = o.kroj === 'bez';
        const isecak = bez ? 'M14 5.5Q20 10.5 26 5.5L28 6.5Q27.6 14 30.5 16.5V36H9.500V16.5Q12.400 14 12 6.500Z' : telo;
        return `${def}<clipPath id="${u}"><path d="${isecak}"/></clipPath></defs>${bez ? '' : `<path d="M10 7 2.500 14.500 7 20 11 16.500ZM30 7 37.500 14.500 33 20 29 16.500Z" fill="${c(o.rukav || (o.tip === 6 ? o.b1 : o.boja))}"/><path d="M30 7 37.500 14.500 33 20 29 16.500Z" fill="#000" opacity=".18"/>`}
          <g clip-path="url(#${u})"><path d="${isecak}" fill="${c(o.boja)}"/>${uzorak(o)}${senka}</g><path d="${bez ? 'M14 5.500Q20 10.500 26 5.500' : 'M13 5.500Q20 10 27 5.500'}" fill="none" stroke="${c(o.okov || o.boja)}" stroke-width="2"/>${bez ? `<path d="M12 6.500Q12.400 14 9.500 16.500M28 6.500Q27.600 14 30.500 16.500" fill="none" stroke="${c(o.okov)}" stroke-width="1.600"/>` : ''}`;
      },
      sorc: () => `${def}</defs><path d="M9 9H31L34 32H22L20 20 18 32H6Z" fill="${o.boja}"/><path d="M9 9H31V12H9Z" fill="#000" opacity=".18"/><path d="M10.500 12 8 32M29.500 12 32 32" stroke="${c(o.pruga)}" stroke-width="1.700"/><path d="M20 12v8" stroke="#000" stroke-opacity=".28"/>`,
      patike: () => `${def}</defs><path d="M4 27Q3 19 8 17L15 14.500 19 19Q27 21 34 24 36.500 25.500 36 28.500H4Z" fill="${o.osn}"/><path d="M4 27Q3 19 8 17l2-.700Q8 22 11 28.500H4Z" fill="${o.boja}"/><path d="M13 28Q14 20.500 21 21.500 26 22.500 27 27" fill="none" stroke="${o.boja}" stroke-width="1.700"/><path d="M4 28H36V31.500Q35 33 33 33H6Q4 33 4 31Z" fill="#fbfaf6"/><path d="M4 32.200H35" stroke="${o.boja}" stroke-width="1.200"/><path d="M16.500 17.500l3.500-1.700M18.600 19.400l3.600-1.400M21.300 20.400l3.300-1" stroke="${o.pertle || '#fff'}" stroke-width="1.300" stroke-linecap="round"/>`,
      carape: () => `${def}</defs><path d="M13 5H25V22L31 29Q33 33 29 35 25 36.500 22 33L13.500 25Z" fill="${o.boja}"/>${o.pruga ? `<path d="M13 9H25M13 12.500H25" stroke="${o.pruga}" stroke-width="2"/>` : ''}<path d="M15.500 15V24M18.500 15V25M21.500 15V24" stroke="#000" stroke-opacity=".12"/>`,
      reket: () => `${def}</defs><g transform="rotate(35 20 20)"><ellipse cx="20" cy="14" rx="8" ry="10.500" fill="none" stroke="${o.ram}" stroke-width="2.600"/>${o.b2 ? `<path d="M13.200 8.600A8 10.500 0 0 1 26.800 8.600M14.800 22.200A8 10.500 0 0 0 25.200 22.200" fill="none" stroke="${o.b2}" stroke-width="2.600"/>` : ''}<path d="M16 6.500V21.500M20 4.500V23.500M24 6.500V21.500M13 10H27M12.500 14H27.500M13 18H27" stroke="${o.zice || '#f2f2ee'}" stroke-width=".8" stroke-opacity=".85"/><path d="M17.600 24 20 27.500 22.400 24" fill="none" stroke="${o.ram}" stroke-width="2"/><path d="M20 27V37" stroke="${o.drska || '#22252d'}" stroke-width="3.200" stroke-linecap="round"/></g>`,
      traka: () => `${def}</defs><ellipse cx="18" cy="19" rx="13" ry="6" fill="none" stroke="${o}" stroke-width="4.500"/><path d="M29.500 21q5 2 6.500 8M28.500 22.500q3 3 3.600 8.500" fill="none" stroke="${o}" stroke-width="2.600" stroke-linecap="round"/>`,
      znojnica: () => `${def}</defs><path d="M11 11Q20 8 29 11V29Q20 32 11 29Z" fill="${o}"/><ellipse cx="20" cy="11" rx="9" ry="3" fill="#000" opacity=".22"/><path d="M14 14V28M17 14.600V29M20 15V29.400M23 14.600V29M26 14V28" stroke="#000" stroke-opacity=".1"/>`,
      sat: () => `${def}</defs><path d="M15 4H25L26 13H14ZM14 27H26L25 36H15Z" fill="${o}"/><circle cx="20" cy="20" r="9" fill="${o}"/><circle cx="20" cy="20" r="6.800" fill="#0b0f18"/><path d="M20 15.500V20L23 22" stroke="#f4f6f2" stroke-width="1.400" fill="none" stroke-linecap="round"/>`,
      lancic: () => `${def}</defs><path d="M8 7Q9 27 20 31 31 27 32 7" fill="none" stroke="${o}" stroke-width="2.200" stroke-dasharray="2.600 1.300"/>`,
      torba: () => `${def}</defs><g transform="rotate(-24 20 20)"><rect x="3" y="14" width="33" height="13" rx="6.500" fill="#24304a"/><path d="M3 20.500a6.500 6.500 0 0 1 6.500-6.500H16L11 27H9.500A6.500 6.500 0 0 1 3 20.500Z" fill="${o}"/><path d="M12 14Q20 4 28 14" fill="none" stroke="#d9d3c2" stroke-width="1.800"/><path d="M14 20.500H34" stroke="#8b95a3" stroke-width="1"/></g>`,
    }[k.vrsta]();
    return `<svg class="komad-slika" viewBox="0 0 40 40" fill="none" aria-hidden="true">${crtez}</svg>`;
  }

  return { KOMADI, PO_ID, VRSTE, OBAVEZNO, POCETNO, KOMPLETI, STADIONI, POTEZI, AURE, RETKOST: ['', 'običan', 'redak', 'legendaran', 'samo iz kupa'], NAGRADE, komplet, ukupno, novOrmar, dodajKomplete, odelo, obuci, otvoriPaket, otkljucano, ispravan, slika: sklopSlike };
})();

if (typeof module !== 'undefined') module.exports = ORMAR;
