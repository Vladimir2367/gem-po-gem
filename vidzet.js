// iPhone vidžet preko aplikacije Scriptable. Aplikacija ovde samo sklapa tekst skripte sa tvojim ključem;
// sama skripta (gemVidzet) radi u Scriptable-u: čita sažetak sa /api/vidzet i crta vidžet u boji terena.
// Iz Podešavanja se učitava tek kad zatreba (kao sah.js).

async function gemVidzet(KLJUC, ADRESA) {
  const KREDA = new Color('#f4f6f2');
  const LOPTICA = new Color('#d9f04a');
  const BROJ = (n) => new Font('AvenirNextCondensed-Heavy', n); // ugrađen u iOS, najbliži slovima semafora
  const SLOVA = (n) => new Font('AvenirNextCondensed-DemiBold', n);
  const porodica = config.widgetFamily || 'medium'; // u samoj aplikaciji pokaže srednji
  const izbor = (args.widgetParameter || '').trim().toLowerCase(); // „danas“, „trening“ ili „mec“ menja mali vidžet
  const kljucDana = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  let d = null;
  try {
    const r = new Request(ADRESA);
    r.method = 'POST';
    r.headers = { 'content-type': 'application/json' };
    r.body = JSON.stringify({ akcija: 'citaj', id: KLJUC });
    r.timeoutInterval = 10;
    const o = await r.loadJSON();
    if (r.response?.statusCode === 200) d = o;
  } catch (e) { /* bez interneta: vidžet kaže da nema podataka */ }

  const danasJe = d && d.dan === kljucDana(new Date());
  const w = new ListWidget();
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  const tekst = (gde, t, font, boja = KREDA, red = 1) => { const x = gde.addText(String(t)); x.font = font; x.textColor = boja; x.lineLimit = red; x.minimumScaleFactor = 0.6; return x; };
  const sivo = new Color('#f4f6f2', 0.62);

  // ---------- zaključan ekran: jednobojno, sistem bira boju ----------
  if (porodica.startsWith('accessory')) {
    if (!d) { tekst(w, 'Gem po gem', Font.semiboldSystemFont(13)); Script.setWidget(w); return; }
    const ostalo = danasJe && d.ostalo ? (d.ostalo.n ? `${d.ostalo.n} ostalo` : 'sve štiklirano') : '';
    if (porodica === 'accessoryInline') {
      tekst(w, [d.mec ? `Ti ${d.mec.ti}:${d.mec.pro}` : '', ostalo].filter(Boolean).join(' · ') || 'Gem po gem', Font.semiboldSystemFont(13));
    } else if (porodica === 'accessoryCircular') {
      w.addAccessoryWidgetBackground = true;
      const s = w.addStack(); s.layoutVertically(); s.centerAlignContent();
      if (izbor === 'mec' || !(danasJe && d.ostalo)) {
        tekst(s, d.mec ? d.mec.ti : '–', BROJ(20)).centerAlignText();
        tekst(s, d.mec ? d.mec.pro : '', BROJ(14), sivo).centerAlignText();
      } else {
        tekst(s, d.ostalo.n, BROJ(24)).centerAlignText();
        tekst(s, 'ostalo', Font.mediumSystemFont(10), sivo).centerAlignText();
      }
    } else {
      if (d.mec) tekst(w, `TI ${d.mec.ti} : ${d.mec.pro} STARI JA`, BROJ(17));
      if (ostalo) tekst(w, ostalo, Font.semiboldSystemFont(13));
      const sled = danasJe && d.sledece;
      if (sled) tekst(w, sled, Font.systemFont(13), sivo);
    }
    Script.setWidget(w);
    return;
  }

  // ---------- početni ekran ----------
  w.backgroundColor = new Color(d?.okolina || '#0d1b33');
  w.setPadding(14, 15, 14, 15);
  if (!d) {
    tekst(w, 'Gem po gem', BROJ(20));
    w.addSpacer(4);
    tekst(w, 'Otvori aplikaciju sa početnog ekrana da vidžet dobije podatke.', Font.systemFont(12), sivo, 4);
    Script.setWidget(w);
    return;
  }
  const teren = new Color(d.boja || '#2457a6');

  // dve staze do 100, kao na semaforu: tvoja sa lopticom, Starog ja sa praznim krugom
  const staze = (sirina) => {
    const c = new DrawContext();
    c.size = new Size(sirina, 22); c.opaque = false; c.respectScreenScale = true;
    const staza = (y, n, ti) => {
      const x = Math.max(5, Math.min(sirina - 5, (Math.min(n, 100) / 100) * sirina));
      c.setFillColor(new Color('#f4f6f2', 0.28)); c.fillRect(new Rect(0, y - 1, sirina, 2));
      c.setFillColor(new Color('#f4f6f2', ti ? 1 : 0.6)); c.fillRect(new Rect(0, y - 1, x, 2));
      c.setFillColor(ti ? LOPTICA : KREDA); c.fillEllipse(new Rect(x - 5, y - 5, 10, 10));
      if (!ti) { c.setFillColor(teren); c.fillEllipse(new Rect(x - 3, y - 3, 6, 6)); }
    };
    staza(6, d.mec.ti, true);
    staza(16, d.mec.pro, false);
    return c.getImage();
  };

  // semafor: kreda na boji terena
  const semafor = (gde, sirina, velicina) => {
    const s = gde.addStack(); s.layoutVertically(); s.backgroundColor = teren; s.cornerRadius = 14; s.setPadding(9, 10, 9, 10);
    const imena = s.addStack(); imena.layoutHorizontally();
    tekst(imena, 'TI', SLOVA(11)); imena.addSpacer(); tekst(imena, 'STARI JA', SLOVA(11));
    const brojevi = s.addStack(); brojevi.layoutHorizontally(); brojevi.bottomAlignContent();
    tekst(brojevi, d.mec.ti, BROJ(velicina)); brojevi.addSpacer(); tekst(brojevi, d.mec.pro, BROJ(velicina), new Color('#f4f6f2', 0.82));
    s.addSpacer(2);
    s.addImage(staze(sirina - 20)).imageSize = new Size(sirina - 20, 22);
  };

  const redovi = [];
  if (danasJe && d.ostalo) redovi.push(['Danas', d.ostalo.n ? `${d.ostalo.n} od ${d.ostalo.od} ostalo` : 'sve štiklirano']);
  if (danasJe && d.sledece) redovi.push(['Sledeće', d.sledece]);
  if (danasJe && d.trening) redovi.push(['Trening', d.trening.odmor ? 'dan za odmor' : `${d.trening.ura} od ${d.trening.od}`]);
  if (danasJe && d.ishrana) redovi.push(['Ishrana', d.ishrana.cilj ? `${d.ishrana.kcal} od ${d.ishrana.cilj} kcal` : `${d.ishrana.kcal} kcal`]);
  if (d.niz) redovi.push(['Niz', `${d.niz} ${d.niz % 10 === 1 && d.niz % 100 !== 11 ? 'dan' : 'dana'}`]);
  if (d.nivo) redovi.push(['Nivo', `${d.nivo.broj} · ${d.nivo.ime}`]);
  if (!danasJe) redovi.unshift(['Danas', 'otvori Gem po gem']);
  const red = (gde, [ime, vrednost], vel = 13) => {
    const s = gde.addStack(); s.layoutHorizontally(); s.centerAlignContent();
    tekst(s, ime, SLOVA(vel - 1), sivo); s.addSpacer(8);
    tekst(s, vrednost, Font.semiboldSystemFont(vel));
  };

  if (porodica === 'small') {
    if (izbor === 'danas' && danasJe && d.ostalo) {
      tekst(w, 'Danas', SLOVA(13), sivo);
      tekst(w, d.ostalo.n, BROJ(44), d.ostalo.n ? KREDA : LOPTICA);
      tekst(w, d.ostalo.n ? `od ${d.ostalo.od} ostalo` : 'sve štiklirano', Font.semiboldSystemFont(12), sivo);
      w.addSpacer();
      if (d.sledece) tekst(w, d.sledece, Font.mediumSystemFont(12), KREDA, 2);
    } else if (izbor === 'trening' && danasJe && d.trening) {
      tekst(w, 'Trening', SLOVA(13), sivo);
      tekst(w, d.trening.odmor ? 'Odmor' : `${d.trening.ura}/${d.trening.od}`, BROJ(44));
      tekst(w, d.trening.odmor ? 'danas nema vežbi' : 'vežbi odrađeno', Font.semiboldSystemFont(12), sivo);
    } else {
      semafor(w, 128, 34);
      w.addSpacer();
      const prvi = redovi.find(([ime]) => ime === 'Danas' || ime === 'Sledeće') || redovi[0];
      if (prvi) tekst(w, prvi[1], Font.semiboldSystemFont(12), KREDA, 2);
    }
  } else {
    const gore = w.addStack(); gore.layoutHorizontally();
    semafor(gore, porodica === 'medium' ? 138 : 150, 36);
    gore.addSpacer(14);
    const desno = gore.addStack(); desno.layoutVertically(); desno.spacing = 6;
    desno.addSpacer();
    redovi.slice(0, porodica === 'medium' ? 4 : 6).forEach((r) => red(desno, r));
    desno.addSpacer();
    if (porodica !== 'medium' && danasJe && d.spisak?.length) {
      w.addSpacer(14);
      tekst(w, 'Još danas', SLOVA(13), sivo);
      w.addSpacer(4);
      d.spisak.slice(0, 7).forEach((t, i) => {
        const s = w.addStack(); s.layoutHorizontally(); s.centerAlignContent();
        const tacka = s.addStack(); tacka.size = new Size(8, 8); tacka.cornerRadius = 4; tacka.backgroundColor = i ? new Color('#f4f6f2', 0.35) : LOPTICA;
        s.addSpacer(8);
        tekst(s, t, Font.mediumSystemFont(14));
        w.addSpacer(5);
      });
    }
    w.addSpacer();
  }
  const u = w.addText(d.u ? `osveženo ${new Date(d.u).toTimeString().slice(0, 5)}` : '');
  u.font = Font.systemFont(9); u.textColor = new Color('#f4f6f2', 0.4);
  Script.setWidget(w);
  if (!config.runsInWidget) await w.presentMedium();
}

// Tekst skripte koji se nalepi u Scriptable: ključ je jedini tvoj deo.
const skriptaVidzeta = (kljuc, adresa) => `// Gem po gem vidžet. Ključ ispod je tvoj: ne deli ovu skriptu.
// Na vidžetu, u polju Parameter, možeš upisati: danas, trening ili mec.
await (${gemVidzet.toString()})(${JSON.stringify(kljuc)}, ${JSON.stringify(adresa)});
Script.complete();
`;

if (typeof module !== 'undefined') module.exports = { gemVidzet, skriptaVidzeta };
