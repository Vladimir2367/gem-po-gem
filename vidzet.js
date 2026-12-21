// iPhone vidžet preko aplikacije Scriptable. Aplikacija ovde samo sklapa tekst skripte sa tvojim ključem;
// sama skripta (gemVidzet) radi u Scriptable-u: čita sažetak sa /api/vidzet i crta vidžet kao semafor u boji terena.
// Iz Podešavanja se učitava tek kad zatreba (kao sah.js).

async function gemVidzet(KLJUC, ADRESA) {
  const KREDA = '#f4f6f2';
  const LOPTICA = '#d9f04a';
  const boja = (hex, a = 1) => new Color(hex, a);
  const BROJ = (n) => new Font('AvenirNextCondensed-Heavy', n); // ugrađen u iOS, najbliži slovima semafora
  const SLOVA = (n) => new Font('AvenirNextCondensed-DemiBold', n);
  const porodica = config.widgetFamily || 'medium'; // u samoj aplikaciji pokaže srednji
  const izbor = (args.widgetParameter || '').trim().toLowerCase(); // „danas“, „trening“ ili „mec“ menja mali vidžet i krug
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
  const ostalo = danasJe && d.ostalo && d.ostalo.od ? d.ostalo : null; // { n: još, od: ukupno }
  const sledece = (danasJe && d.sledece) || '';
  const kraci = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
  const w = new ListWidget();
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  const tekst = (gde, t, font, b = boja(KREDA), red = 1) => { const x = gde.addText(String(t)); x.font = font; x.textColor = b; x.lineLimit = red; x.minimumScaleFactor = 0.6; return x; };

  // ---------- crtanje ----------
  const platno = (sir, vis) => { const c = new DrawContext(); c.size = new Size(sir, vis); c.opaque = false; c.respectScreenScale = true; return c; };
  const napisi = (c, t, [x, y, sir, vis], font, b, gde = 'levo') => {
    c.setFont(font); c.setTextColor(b);
    if (gde === 'desno') c.setTextAlignedRight(); else if (gde === 'sredina') c.setTextAlignedCenter(); else c.setTextAlignedLeft();
    c.drawTextInRect(String(t), new Rect(x, y, sir, vis));
  };
  // trka do 100 kao u aplikaciji: linija sa podeocima na 10, tvoja loptica leži na njoj, igla Starog ja ispod, stub cilja
  const traka = (c, x, y, sir, ti, pro, { jednobojno = false, oznaka = true } = {}) => {
    const k = (n) => x + (Math.max(0, Math.min(100, Number(n) || 0)) / 100) * sir;
    c.setFillColor(boja(KREDA, 0.34)); c.fillRect(new Rect(x, y, sir, 1));
    for (let i = 0; i < 10; i++) { c.setFillColor(boja(KREDA, i === 5 ? 0.42 : 0.26)); c.fillRect(new Rect(x + (i * sir) / 10, y, 1, i === 5 ? 7 : 4)); }
    c.setFillColor(boja(KREDA));
    c.fillRect(new Rect(x, y - 0.5, k(ti) - x, 2));
    c.fillRect(new Rect(x + sir - 2, y - 9, 2, 18));
    if (oznaka) napisi(c, '100', [x + sir - 40, y - 15, 34, 12], SLOVA(9), boja(KREDA, 0.7), 'desno');
    const igla = new Path();
    igla.move(new Point(k(pro) - 4, y + 15)); igla.addLine(new Point(k(pro) + 4, y + 15)); igla.addLine(new Point(k(pro), y + 9)); igla.closeSubpath();
    c.addPath(igla); c.setFillColor(boja(KREDA, 0.8)); c.fillPath();
    c.setFillColor(boja(jednobojno ? KREDA : LOPTICA)); c.fillEllipse(new Rect(k(ti) - 5, y - 10.5, 10, 10));
  };
  // krug: deo kruga od vrha u smeru kazaljke, broj u sredini i sitna reč ispod njega
  const krug = (c, cx, cy, r, deo, broj, rec, debljina = 4) => {
    c.setLineWidth(debljina);
    c.setStrokeColor(boja(KREDA, 0.22)); c.strokeEllipse(new Rect(cx - r, cy - r, 2 * r, 2 * r));
    if (deo > 0) {
      const luk = new Path();
      const n = Math.max(2, Math.ceil(72 * Math.min(1, deo)));
      for (let i = 0; i <= n; i++) {
        const u = -Math.PI / 2 + (2 * Math.PI * Math.min(1, deo) * i) / n;
        const t = new Point(cx + r * Math.cos(u), cy + r * Math.sin(u));
        if (i) luk.addLine(t); else luk.move(t);
      }
      c.addPath(luk); c.setStrokeColor(boja(KREDA)); c.strokePath();
    }
    napisi(c, broj, [cx - r, cy - r * 0.62, 2 * r, r], BROJ(Math.round(r * 0.88)), boja(KREDA), 'sredina');
    if (rec) napisi(c, rec, [cx - r, cy + r * 0.26, 2 * r, 12], SLOVA(Math.max(7, Math.round(r * 0.3))), boja(KREDA, 0.65), 'sredina');
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mesaj = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
  const TEREN = /^#[0-9a-f]{6}$/i.test(d?.boja || '') ? d.boja : '#2457a6';
  const OKOLINA = /^#[0-9a-f]{6}$/i.test(d?.okolina || '') ? d.okolina : '#0d1b33';
  // Slika je providna i nosi samo kredu (tekst, traka, krug, okvir); boja terena je pozadina vidžeta. U iOS „Tinted“ izgledu
  // sistem sam menja pozadinu, a providnu sliku boji kao kredu; neprovidna slika bi tamo postala jedan ravan pravougaonik.
  const pozadina = () => {
    const g = new LinearGradient();
    g.colors = [boja(mesaj(TEREN, '#ffffff', 0.07)), boja(mesaj(TEREN, OKOLINA, 0.32))]; // odozgo malo svetlija, dole tamnija
    g.locations = [0, 1];
    g.startPoint = new Point(0, 0);
    g.endPoint = new Point(0, 1);
    w.backgroundGradient = g;
  };
  const okvir = (c, sir, vis, uvuceno) => { // teren uokviren kredom, kao kratka tabla u aplikaciji
    const p = new Path();
    p.addRoundedRect(new Rect(uvuceno, uvuceno, sir - 2 * uvuceno, vis - 2 * uvuceno), 13, 13);
    c.addPath(p); c.setStrokeColor(boja(KREDA, 0.5)); c.setLineWidth(1.5); c.strokePath();
  };
  const sliku = (slika) => { const i = w.addImage(slika); i.applyFittingContentMode(); return i; }; // ispunjava vidžet, bez ivica
  // semafor: TI | STARI JA nad brojevima, crta mreže između njih
  const rezultat = (c, x, y, sir, vel) => {
    const m = x + sir / 2;
    c.setFillColor(boja(KREDA, 0.9)); c.fillRect(new Rect(m - 1, y + 3, 2, vel * 1.12));
    napisi(c, 'TI', [x, y, m - 12 - x, 14], SLOVA(11), boja(KREDA), 'desno');
    napisi(c, 'STARI JA', [m + 12, y, x + sir - m - 12, 14], SLOVA(11), boja(KREDA), 'levo');
    napisi(c, d.mec.ti, [x, y + 9, m - 12 - x, vel * 1.4], BROJ(vel), boja(KREDA), 'desno');
    napisi(c, d.mec.pro, [m + 12, y + 9, x + sir - m - 12, vel * 1.4], SLOVA(vel), boja(KREDA, 0.82), 'levo');
  };
  const deoDana = ostalo ? (ostalo.od - ostalo.n) / ostalo.od : 0;
  const krugDana = (c, cx, cy, r, debljina) => (ostalo
    ? krug(c, cx, cy, r, deoDana, ostalo.n || ostalo.od, ostalo.n ? 'OSTALO' : 'GOTOVO', debljina)
    : krug(c, cx, cy, r, 0, '–', '', debljina));
  // donji red: šta je sledeće, ili zašto nema podataka; desno vreme osvežavanja
  const dno = (c, x, y, sir) => {
    if (sledece) {
      napisi(c, 'SLEDEĆE', [x, y + 2, 52, 12], SLOVA(9), boja(KREDA, 0.6));
      napisi(c, kraci(sledece, 34), [x + 50, y, sir - 50 - 36, 16], Font.semiboldSystemFont(12), boja(KREDA));
    } else {
      napisi(c, danasJe ? (ostalo && !ostalo.n ? 'Dan je odigran. Odmori.' : `Niz: ${d.niz || 0} ${d.niz % 10 === 1 && d.niz % 100 !== 11 ? 'dan' : 'dana'}`) : 'Otvori Gem po gem',
        [x, y, sir - 36, 16], Font.semiboldSystemFont(12), boja(KREDA, 0.85));
    }
    if (d.u) napisi(c, new Date(d.u).toTimeString().slice(0, 5), [x + sir - 36, y + 2, 36, 12], SLOVA(9), boja(KREDA, 0.45), 'desno');
  };

  // ---------- zaključan ekran: jednobojno, sistem bira boju ----------
  if (porodica.startsWith('accessory')) {
    w.setPadding(0, 0, 0, 0); // iOS sam daje ivicu oko vidžeta na zaključanom ekranu
    if (!d) { tekst(w, 'Gem po gem', Font.semiboldSystemFont(13)); Script.setWidget(w); return; }
    const jos = ostalo ? (ostalo.n ? `još ${ostalo.n}` : 'sve štiklirano') : '';
    if (porodica === 'accessoryInline') {
      tekst(w, [d.mec ? `Ti ${d.mec.ti} : ${d.mec.pro}` : '', jos].filter(Boolean).join(' · ') || 'Gem po gem', Font.semiboldSystemFont(13));
    } else if (porodica === 'accessoryCircular') {
      const c = platno(66, 66);
      if ((izbor === 'mec' || !ostalo) && d.mec) krug(c, 33, 33, 28, Math.min(100, d.mec.ti) / 100, d.mec.ti, `SJ ${d.mec.pro}`, 5);
      else krugDana(c, 33, 33, 28, 5);
      const s = w.addStack(); s.layoutHorizontally(); s.addSpacer();
      s.addImage(c.getImage()).imageSize = new Size(66, 66);
      s.addSpacer();
    } else {
      if (d.mec) {
        tekst(w, `TI ${d.mec.ti} : ${d.mec.pro} STARI JA`, BROJ(17));
        const c = platno(150, 27);
        traka(c, 1, 11, 146, d.mec.ti, d.mec.pro, { jednobojno: true, oznaka: false });
        w.addImage(c.getImage()).imageSize = new Size(150, 27);
      }
      const red = [jos, sledece].filter(Boolean).join(' · ');
      if (red) tekst(w, red, Font.semiboldSystemFont(12));
    }
    Script.setWidget(w);
    return;
  }

  // ---------- početni ekran: ceo vidžet je jedna nacrtana tabla ----------
  w.setPadding(0, 0, 0, 0);
  if (!d) {
    w.backgroundColor = boja(OKOLINA);
    w.setPadding(14, 15, 14, 15);
    tekst(w, 'Gem po gem', BROJ(20));
    w.addSpacer(4);
    tekst(w, 'Otvori aplikaciju sa početnog ekrana da vidžet dobije podatke.', Font.systemFont(12), boja(KREDA, 0.62), 4);
    Script.setWidget(w);
    return;
  }
  pozadina();
  const srednji = () => { // 338 × 158 tačaka (iPhone 15 i 16 Pro); na drugim telefonima se razmeri
    const c = platno(338, 158);
    okvir(c, 338, 158, 9);
    if (d.mec) {
      rezultat(c, 24, 22, 196, 42);
      traka(c, 24, 104, 290, d.mec.ti, d.mec.pro);
    } else {
      napisi(c, 'DANAS', [24, 24, 180, 14], SLOVA(11), boja(KREDA, 0.65));
      napisi(c, ostalo ? `${ostalo.od - ostalo.n} od ${ostalo.od}` : '–', [24, 36, 190, 60], BROJ(42), boja(KREDA));
    }
    krugDana(c, 276, 54, 27, 4);
    dno(c, 24, 125, 290);
    return c.getImage();
  };

  if (porodica === 'small') { // 158 × 158
    const c = platno(158, 158);
    okvir(c, 158, 158, 8);
    if (izbor === 'trening' && danasJe && d.trening) {
      krug(c, 79, 66, 36, d.trening.odmor ? 0 : d.trening.ura / Math.max(1, d.trening.od), d.trening.odmor ? '–' : `${d.trening.ura}/${d.trening.od}`, d.trening.odmor ? 'ODMOR' : 'VEŽBE', 6);
    } else if ((izbor === 'danas' || !d.mec) && ostalo) {
      krugDana(c, 79, 66, 36, 6);
    } else if (d.mec) {
      rezultat(c, 18, 18, 122, 34);
      traka(c, 20, 92, 118, d.mec.ti, d.mec.pro);
    } else krugDana(c, 79, 66, 36, 6);
    if (sledece) napisi(c, kraci(sledece, 40), [20, 115, 118, 32], Font.semiboldSystemFont(11), boja(KREDA));
    else if (!danasJe) napisi(c, 'Otvori Gem po gem', [20, 120, 118, 16], Font.semiboldSystemFont(11), boja(KREDA, 0.85));
    sliku(c.getImage());
  } else if (porodica === 'medium') {
    sliku(srednji());
  } else { // veliki: tabla gore, pa spisak preostalog
    sliku(srednji());
    const spisak = danasJe && d.spisak?.length ? d.spisak : [];
    const s = w.addStack(); s.layoutVertically(); s.setPadding(10, 20, 12, 20);
    tekst(s, spisak.length ? 'JOŠ DANAS' : danasJe ? 'Sve je štiklirano.' : 'Otvori Gem po gem', SLOVA(12), boja(KREDA, 0.6));
    spisak.slice(0, 7).forEach((t, i) => {
      s.addSpacer(6);
      const r = s.addStack(); r.layoutHorizontally(); r.centerAlignContent();
      const tacka = r.addStack(); tacka.size = new Size(7, 7); tacka.cornerRadius = 3.5; tacka.backgroundColor = i ? boja(KREDA, 0.35) : boja(LOPTICA);
      r.addSpacer(9);
      tekst(r, t, Font.mediumSystemFont(14));
    });
    w.addSpacer();
  }
  Script.setWidget(w);
  if (!config.runsInWidget) await w.presentMedium();
}

// Tekst skripte koji se nalepi u Scriptable: ključ je jedini tvoj deo.
const skriptaVidzeta = (kljuc, adresa) => `// Gem po gem vidžet. Ključ ispod je tvoj: ne deli ovu skriptu.
// Na vidžetu, u polju Parameter, možeš upisati: danas, trening ili mec.
try {
  await (${gemVidzet.toString()})(${JSON.stringify(kljuc)}, ${JSON.stringify(adresa)});
} catch (e) { // greška se vidi na vidžetu, ne kao prazan pravougaonik
  const w = new ListWidget();
  w.addText('Gem po gem: ' + (e && e.message ? e.message : e));
  Script.setWidget(w);
}
Script.complete();
`;

if (typeof module !== 'undefined') module.exports = { gemVidzet, skriptaVidzeta };
