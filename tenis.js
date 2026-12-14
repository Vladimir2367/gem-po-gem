'use strict';
// Mini tenis: jedan gem protiv Starog ja.
// Reket ide za prstom. Kad loptica stigne do tebe i reket je na njoj, vraća se sam;
// pokret reketa u tom trenutku bira stranu (levo-desno) i snagu (nagore).
// Gore je igra bez ekrana (test.js), dole crtanje i dodir.

// mere u metrima: x po širini (0 = sredina), y od tvoje osnovne linije ka Starom ja, z uvis
const G_DUZ = 23.77, G_MREZA = G_DUZ / 2, G_SINGL = 4.115, G_DUBL = 5.485, G_SERVIS = 6.4;
const G_TEZA = 9.8;
const G_MOJA = 0.6, G_NJEGOVA = G_DUZ - 0.4; // gde ko udara lopticu
const G_DOHVAT = 1.6; // tvoj reket je širok: dovoljno je da bude blizu
const G_KASNI = 0.12; // s: i kad malo zakasniš, udarac važi
const G_STARI = 1.1;

const izmedju = (v, a, b) => Math.max(a, Math.min(b, v));
// Piksel po širini ekrana → metar na tvojoj liniji (isti pogled kao u crtanju).
const ekranUSvet = (sx, W) => ((sx - W / 2) * (1 + (0.6 * G_MOJA) / G_DUZ)) / (W / 12.2);

// Tenisko brojanje: 0, 15, 30, 40, pa prednost i gem.
function rezultatGema(a, b) {
  if (Math.max(a, b) >= 4 && Math.abs(a - b) >= 2) return { pobednik: a > b ? 'ti' : 'pro', ti: a > b ? 'Gem' : '', pro: b > a ? 'Gem' : '' };
  if (a >= 3 && b >= 3) return { ti: a > b ? 'AD' : '40', pro: b > a ? 'AD' : '40', natpis: a === b ? 'Jednako' : a > b ? 'Prednost za tebe' : 'Prednost za Starog ja' };
  const poeni = ['0', '15', '30', '40'];
  return { ti: poeni[a], pro: poeni[b] };
}

// Udarac od `od` do odskoka u `cilj` za T sekundi; posle odskoka loptica je sporija i skoči.
function noviUdarac(ko, od, cilj, T) {
  return { ko, od, cilj, T, vx: (cilj.x - od.x) / T, vy: (cilj.y - od.y) / T, vz: (G_TEZA * T * T / 2 - od.z) / T };
}
function polozajLopte(u, t) {
  if (t <= u.T) return { x: u.od.x + u.vx * t, y: u.od.y + u.vy * t, z: u.od.z + u.vz * t - (G_TEZA * t * t) / 2 };
  const s = t - u.T;
  return { x: u.cilj.x + u.vx * 0.7 * s, y: u.cilj.y + u.vy * 0.7 * s, z: Math.max(0, 4.4 * s - (G_TEZA * s * s) / 2) };
}
const dolazak = (u) => u.T + ((u.ko === 'ti' ? G_NJEGOVA : G_MOJA) - u.cilj.y) / (u.vy * 0.7); // kad stigne do primaoca
const mestoDolaska = (u) => polozajLopte(u, dolazak(u)).x;
const autLopta = (u) => Math.abs(u.cilj.x) > G_SINGL || u.cilj.y > G_DUZ || u.cilj.y < 0;
const stranaServisa = (g) => ((g.a + g.b) % 2 ? -1 : 1); // parni poeni s desne strane, neparni s leve

// tezina 0..8: koliko dobro igra Stari ja (raste sa tvojim pobedama)
function noviGem(tezina = 0, slucaj = Math.random) {
  return {
    a: 0, b: 0, tezina, slucaj, sat: 0, t: 0, faza: 'servis', cekanje: Infinity, u: null, razmena: 0, najduza: 0, trkOd: 0,
    ti: { x: 0 }, pro: { x: -2 }, zamah: null, udareno: { ti: -9, pro: -9 }, krugovi: [],
  };
}

// Reket na x (metri); vx, vy je brzina prsta (px/s), za smer i snagu udarca.
function pomeriReket(g, x, vx = 0, vy = 0) {
  g.ti.x = izmedju(x, -G_DUBL, G_DUBL);
  g.zamah = { vx, vy, kad: g.sat };
}
const svezZamah = (g) => (g.zamah && g.sat - g.zamah.kad < 0.15 ? g.zamah : { vx: 0, vy: 0 });

// Servis u dijagonalno polje; prvi na dodir, sledeći sami posle kratke pauze.
function serviraj(g) {
  if (g.faza !== 'servis') return [];
  const s = stranaServisa(g);
  const x = izmedju(-s * 2 + svezZamah(g).vx / 500 + (g.slucaj() - 0.5) * 0.8, Math.min(0, -s * 3.6), Math.max(0, -s * 3.6));
  g.u = noviUdarac('ti', { x: g.ti.x, y: G_MOJA, z: 2.4 }, { x, y: G_MREZA + 5 + g.slucaj() * 0.8 }, 0.9);
  Object.assign(g, { faza: 'razmena', t: 0, razmena: 1, trkOd: g.pro.x });
  g.udareno.ti = g.sat;
  return ['udarac-ti'];
}

function poenGema(g, ko, razlog, dogadjaji) {
  g[ko === 'ti' ? 'a' : 'b'] += 1;
  g.razlog = razlog;
  g.poslednji = ko;
  g.najduza = Math.max(g.najduza, g.razmena);
  const kraj = Boolean(rezultatGema(g.a, g.b).pobednik);
  g.faza = kraj ? 'kraj' : 'pauza';
  g.cekanje = 1.2;
  dogadjaji.push(`poen-${ko}`, ...(kraj ? ['kraj'] : []));
  return dogadjaji;
}

// Tvoj udarac uvek ide u teren: strana od zamaha i od toga gde je loptica pogodila reket.
function vratiTi(g, x, dogadjaji) {
  const { vx, vy } = svezZamah(g);
  const snaga = izmedju(-vy / 1400, 0, 1); // zamah nagore = jače
  const cx = izmedju(vx / 230 + (x - g.ti.x) * 1.1 + (g.slucaj() - 0.5) * 0.6, -3.9, 3.9);
  g.u = noviUdarac('ti', { x, y: G_MOJA, z: 1 }, { x: cx, y: 18 + snaga * 3.5 + g.slucaj() }, Math.max(0.8, 1.25 - snaga * 0.4 - g.razmena * 0.01));
  Object.assign(g, { t: 0, razmena: g.razmena + 1, trkOd: g.pro.x });
  g.udareno.ti = g.sat;
  g.krugovi.push({ x, y: G_MOJA, z: 1, kad: g.sat });
  dogadjaji.push('udarac-ti');
  return dogadjaji;
}

function vratiStari(g, x, dogadjaji) {
  const trk = Math.abs(x - g.trkOd); // koliko je morao da trči
  const jedva = Math.abs(x - g.pro.x) > G_STARI * 0.7; // stigao na ispruženo: vraća slabo
  // greši najviše kad ga nateraš da trči, i malo u dugim razmenama
  const greska = g.slucaj() < izmedju(0.025 + (0.08 - g.tezina * 0.005) * Math.max(0, trk - 2) + 0.012 * Math.max(0, g.razmena - 6), 0.015, 0.4);
  let cx, cy, T;
  if (jedva) {
    cx = (g.slucaj() - 0.5) * 2.5;
    cy = 4 + g.slucaj() * 2;
    T = 1.7;
  } else { // najčešće na stranu na kojoj nisi
    const strana = Math.abs(g.ti.x) > 0.3 ? -Math.sign(g.ti.x) : g.slucaj() < 0.5 ? -1 : 1;
    cx = g.slucaj() < 0.7 ? strana * (1.6 + g.slucaj() * 2) : (g.slucaj() - 0.5) * 4;
    cy = 3 + g.slucaj() * 3;
    T = Math.max(0.6, 1.4 - g.razmena * 0.045 - g.tezina * 0.012); // što duža razmena, to brže
    if (g.razmena > 3 && g.slucaj() < 0.12) T *= 0.75; // povremeno opali jako
  }
  const mreza = greska && g.slucaj() < 0.5;
  if (greska && !mreza) cx = (cx < 0 ? -1 : 1) * (4.5 + g.slucaj());
  g.u = { ...noviUdarac('pro', { x, y: G_NJEGOVA, z: 1 }, { x: cx, y: cy }, T), mreza };
  Object.assign(g, { t: 0, razmena: g.razmena + 1 });
  g.udareno.pro = g.sat;
  dogadjaji.push('udarac-pro');
  return dogadjaji;
}

// Stari ja posle kratke reakcije trči ka loptici, a između udaraca se vraća ka sredini.
function kretanjeStarogJa(g, dt) {
  let cilj = 0;
  let brzina = 2.2; // sporo se vraća, pa otvoren teren ostaje otvoren
  if (g.faza === 'servis') [cilj, brzina] = [-stranaServisa(g) * 2, 5];
  else if (g.faza !== 'razmena') return;
  else if (g.u.ko === 'ti') {
    if (g.t < 0.35 - g.tezina * 0.01) return;
    [cilj, brzina] = [mestoDolaska(g.u), 3.2 + g.tezina * 0.22];
  }
  g.pro.x += izmedju(cilj - g.pro.x, -brzina * dt, brzina * dt);
}

// Jedan korak igre; vraća listu događaja (udarci, odskok, poeni, kraj).
function korakGema(g, dt) {
  const dogadjaji = [];
  g.sat += dt;
  kretanjeStarogJa(g, dt);
  if (g.faza === 'servis') {
    g.cekanje -= dt;
    return g.cekanje <= 0 ? serviraj(g) : dogadjaji;
  }
  if (g.faza !== 'razmena') { // pauza posle poena ili kraj
    if (g.razlog === 'prosla') g.t += dt; // loptica nastavlja pored reketa
    g.cekanje -= dt;
    if (g.faza === 'pauza' && g.cekanje <= 0) Object.assign(g, { faza: 'servis', cekanje: 0.7, u: null, razmena: 0, t: 0 });
    return dogadjaji;
  }
  const u = g.u;
  const pre = g.t;
  g.t += dt;
  const primalac = u.ko === 'ti' ? 'pro' : 'ti';
  const naMrezi = (G_MREZA - u.od.y) / u.vy;
  if (u.mreza && pre < naMrezi && g.t >= naMrezi) return poenGema(g, primalac, 'mreza', dogadjaji);
  if (pre < u.T && g.t >= u.T) {
    dogadjaji.push('odskok');
    g.krugovi.push({ x: u.cilj.x, y: u.cilj.y, z: 0, kad: g.sat });
    if (autLopta(u)) return poenGema(g, primalac, 'aut', dogadjaji);
  }
  if (autLopta(u) || g.t < dolazak(u)) return dogadjaji; // aut niko ne vraća, čeka se odskok
  const x = polozajLopte(u, g.t).x;
  if (primalac === 'pro') return Math.abs(x - g.pro.x) <= G_STARI ? vratiStari(g, x, dogadjaji) : poenGema(g, u.ko, 'prosla', dogadjaji);
  if (Math.abs(x - g.ti.x) <= G_DOHVAT) return vratiTi(g, x, dogadjaji);
  return g.t > dolazak(u) + G_KASNI ? poenGema(g, u.ko, 'prosla', dogadjaji) : dogadjaji;
}

// ---------- crtanje ----------
const G_KREDA = '#f4f6f2';
const G_LINIJE = [
  [[-G_DUBL, 0], [G_DUBL, 0], [G_DUBL, G_DUZ], [-G_DUBL, G_DUZ], [-G_DUBL, 0]],
  [[-G_SINGL, 0], [-G_SINGL, G_DUZ]], [[G_SINGL, 0], [G_SINGL, G_DUZ]],
  [[-G_SINGL, G_MREZA - G_SERVIS], [G_SINGL, G_MREZA - G_SERVIS]], [[-G_SINGL, G_MREZA + G_SERVIS], [G_SINGL, G_MREZA + G_SERVIS]],
  [[0, G_MREZA - G_SERVIS], [0, G_MREZA + G_SERVIS]], [[0, 0], [0, 0.5]], [[0, G_DUZ], [0, G_DUZ - 0.5]],
];

// Pogled iza tvoje osnovne linije: (x, y, z) u metrima → [ekran x, ekran y, piksela po metru].
// Dole ostaje mesta za palac, a teren počinje ispod rezultata (`gore`).
function pogledTerena(W, H, gore) {
  const dole = H - Math.max(170, H * 0.22), P = W / 12.2;
  return (x, y, z = 0) => {
    const t = y / G_DUZ;
    const s = 1 / (1 + 0.6 * t);
    return [W / 2 + x * P * s, dole - (dole - gore) * 1.6 * t * s - z * P * s * 1.1, P * s];
  };
}

// Teniski reket: ovalna glava sa žicama, grlo i drška sa omotačem.
function nacrtajReket(c, x, y, v, nagib, prozirnost, omot) {
  const rx = v * 0.38, ry = v * 0.48;
  c.save();
  c.translate(x, y);
  c.rotate(nagib);
  c.globalAlpha = prozirnost;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const crta = (boja, debljina, ...tacke) => { c.strokeStyle = boja; c.lineWidth = debljina; c.beginPath(); tacke.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); };
  crta('#08111f', v * 0.13, [0, ry + v * 0.22], [0, ry + v * 0.62]);
  for (let i = 0.3; i < 0.6; i += 0.09) crta(omot, Math.max(1.5, v * 0.02), [-v * 0.05, ry + v * (i + 0.04)], [v * 0.05, ry + v * i]);
  crta(G_KREDA, v * 0.05, [-v * 0.07, ry + v * 0.64], [v * 0.07, ry + v * 0.64]);
  crta(G_KREDA, v * 0.06, [-rx * 0.6, ry * 0.8], [0, ry + v * 0.22], [rx * 0.6, ry * 0.8]);
  c.save(); // žice
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = 'rgba(244, 246, 242, .1)';
  c.fill();
  c.strokeStyle = 'rgba(244, 246, 242, .55)';
  c.lineWidth = 1;
  c.beginPath();
  for (let i = -rx + v * 0.07; i < rx; i += v * 0.085) { c.moveTo(i, -ry); c.lineTo(i, ry); }
  for (let j = -ry + v * 0.07; j < ry; j += v * 0.085) { c.moveTo(-rx, j); c.lineTo(rx, j); }
  c.stroke();
  c.restore();
  c.strokeStyle = G_KREDA;
  c.lineWidth = v * 0.085;
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

function loptica(c, x, y, r) {
  c.fillStyle = '#d9f04a';
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(255, 255, 255, .85)';
  c.lineWidth = Math.max(1, r * 0.22);
  c.beginPath();
  c.arc(x - r * 1.15, y, r, -0.85, 0.85);
  c.stroke();
}

function lopticaUIgri(c, p, pos) {
  const [sx, sy, m] = p(pos.x, pos.y);
  c.fillStyle = 'rgba(0, 0, 0, .35)';
  c.beginPath();
  c.ellipse(sx, sy, m * 0.3, m * 0.13, 0, 0, Math.PI * 2);
  c.fill();
  const [x, y] = p(pos.x, pos.y, pos.z);
  loptica(c, x, y, Math.max(6, m * 0.32));
}

// reket = { x, y, v, nagib } na ekranu
function nacrtajGem(c, g, W, H, boje, reket, gore) {
  const p = pogledTerena(W, H, gore);
  const put = (tacke) => { c.beginPath(); tacke.forEach(([x, y, z], i) => { const [sx, sy] = p(x, y, z); if (i) c.lineTo(sx, sy); else c.moveTo(sx, sy); }); };
  c.fillStyle = boje.okolina;
  c.fillRect(0, 0, W, H);
  put(G_LINIJE[0]);
  c.fillStyle = boje.teren;
  c.fill();
  c.strokeStyle = G_KREDA;
  c.lineWidth = 2;
  c.lineJoin = 'round';
  G_LINIJE.forEach((l) => { put(l); c.stroke(); });

  // odskoci i udarci: krug koji se širi i gasi
  g.krugovi = g.krugovi.filter((o) => g.sat - o.kad < 0.4);
  for (const o of g.krugovi) {
    const starost = g.sat - o.kad;
    const [x, y, m] = p(o.x, o.y, o.z);
    c.globalAlpha = 0.9 - starost * 2.2;
    c.beginPath();
    c.ellipse(x, y, m * (0.3 + starost * 2.2), m * (0.3 + starost * 2.2) * (o.z ? 0.9 : 0.4), 0, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = 1;
  }

  // gde loptica stiže kod tebe: isprekidana kreda
  if (g.faza === 'razmena' && g.u.ko === 'pro' && !g.u.mreza && !autLopta(g.u)) {
    const [x, y, m] = p(mestoDolaska(g.u), G_MOJA);
    c.setLineDash([6, 6]);
    c.beginPath();
    c.ellipse(x, y, m * 0.9, m * 0.38, 0, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
  }

  const lopta = g.u ? polozajLopte(g.u, g.t) : null;
  const puls = (kad) => { const q = (g.sat - kad) / 0.2; return q < 1 ? Math.sin(q * Math.PI) : 0; };
  const [sx, sy, sm] = p(g.pro.x, G_DUZ + 0.2, 1.1);
  nacrtajReket(c, sx, sy, Math.max(46, sm * 2.6) * (1 + 0.25 * puls(g.udareno.pro)), -0.3 * puls(g.udareno.pro), 0.75, G_KREDA);
  if (lopta && lopta.y > G_MREZA) lopticaUIgri(c, p, lopta);

  // mreža: stubovi van dublova, traka se u sredini spušta
  const STUB = 6.1;
  const vrh = (x) => 0.914 + 0.156 * (x / STUB) ** 2;
  const traka = Array.from({ length: 13 }, (_, i) => { const x = -STUB + (i * STUB) / 6; return [x, G_MREZA, vrh(x)]; });
  put([...traka, [STUB, G_MREZA, 0], [-STUB, G_MREZA, 0]]);
  c.fillStyle = 'rgba(8, 17, 31, .28)';
  c.fill();
  c.strokeStyle = 'rgba(8, 17, 31, .45)';
  c.lineWidth = 1;
  for (let x = -STUB; x <= STUB + 0.01; x += 0.4) { put([[x, G_MREZA, 0], [x, G_MREZA, vrh(x)]]); c.stroke(); }
  for (const z of [0.3, 0.6]) { put([[-STUB, G_MREZA, z], [STUB, G_MREZA, z]]); c.stroke(); }
  c.strokeStyle = G_KREDA;
  c.lineWidth = 2.5;
  put(traka);
  c.stroke();
  c.strokeStyle = '#08111f';
  c.lineWidth = 3;
  for (const x of [-STUB, STUB]) { put([[x, G_MREZA, 0], [x, G_MREZA, 1.1]]); c.stroke(); }

  if (lopta && lopta.y <= G_MREZA) lopticaUIgri(c, p, lopta);

  // tvoj reket; pred udarac sklizne na visinu loptice, da se vidi da ju je pogodio
  let ry = reket.y;
  if (g.faza === 'razmena' && g.u.ko === 'pro' && Math.abs(mestoDolaska(g.u) - g.ti.x) <= G_DOHVAT) {
    const blizu = izmedju(1 - (dolazak(g.u) - g.t) / 0.25, 0, 1);
    ry += (p(0, G_MOJA, 1)[1] - ry) * blizu;
  }
  const zamah = puls(g.udareno.ti);
  nacrtajReket(c, reket.x, ry - 14 * zamah, reket.v * (1 + 0.2 * zamah), reket.nagib - 0.35 * zamah, 1, '#d9f04a');
  if (!g.u) loptica(c, reket.x, ry - reket.v * 0.72, 9); // pred servis loptica stoji nad reketom
}

// ---------- prozor, dodir i zvuk (koristi S, prozor, $, ik, konfete, zvuk iz index.html) ----------
// Brojke nove igre (v: 2). Rezultati stare se ne računaju, pa je posle promene prvi gem opet za probu.
const statistikaGema = () => (S.tenis?.v === 2 ? S.tenis : null);

let gemPetlja = 0;
const OKRENI = 'Okreni telefon uspravno.';

function zvukIgre(ime, jacina) {
  if (!zvuk) return;
  try {
    if (zzfxX.state !== 'running') zzfxX.resume();
    if (SNIMCI[ime]) svira(SNIMCI[ime], 0, jacina);
    else if (ime === 'udarac') pusti('pok');
  } catch {} // bez Web Audio igra radi i nemo
}

const porukaPoena = (g) => ({
  prosla: { ti: g.razmena === 1 ? 'As!' : 'Poen za tebe!', pro: 'Stari ja je bio brži.' },
  aut: { ti: 'Stari ja u aut!', pro: 'Aut. Poen za Starog ja.' },
  mreza: { ti: 'Stari ja u mrežu!', pro: 'U mrežu.' },
}[g.razlog][g.poslednji]);

function zaustaviGem() {
  cancelAnimationFrame(gemPetlja);
  $('prozor').classList.remove('igra');
}

function pokreniGem() {
  zaustaviGem();
  prozor(`<h1 class="vh">Mini tenis</h1>
    <canvas id="gem-teren" tabindex="0" aria-label="Teren. Reket prati prst. Na tastaturi strelice i razmak."></canvas>
    <div class="gem-vrh">
      <div class="gem-tabla"><span>Ti</span><b id="gem-a">0</b><i></i><b id="gem-b">0</b><span>Stari ja</span></div>
      <p id="gem-poruka" role="status">Reket ide za prstom. Zamahni u stranu da nanišaniš. Dodirni da počneš.</p>
    </div>
    <button class="x gem-x" data-akcija="zatvori" aria-label="Prekini igru">${ik('x')}</button>`);
  const dijalog = $('prozor');
  dijalog.classList.add('igra');
  const platno = $('gem-teren');
  const c = platno.getContext('2d');
  const reket = { x: 0, y: 0, v: 0, nagib: 0 };
  let W = 0;
  let H = 0;
  let gore = 0;
  const prilagodi = () => {
    if (platno.clientWidth === W && platno.clientHeight === H) return;
    const dpr = window.devicePixelRatio || 1;
    [W, H] = [platno.clientWidth, platno.clientHeight];
    platno.width = W * dpr;
    platno.height = H * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    Object.assign(reket, { x: W / 2, y: H - 180, v: Math.min(118, W * 0.3) });
    const vrh = $('gem-poruka').parentElement; // ispod rezultata, i ispod ureza na iPhone-u
    gore = Math.max(160, vrh.offsetTop + vrh.offsetHeight + 56);
  };
  prilagodi();

  const g = noviGem(Math.min(statistikaGema()?.dobijeni || 0, 8));
  const boje = { teren: BOJA_TERENA[teren], okolina: OKOLINA[teren] };

  const obradi = (dogadjaji) => {
    for (const d of dogadjaji) {
      if (d.startsWith('udarac')) { // tokom razmene se broje udarci
        zvukIgre('udarac', d === 'udarac-ti' ? 0.5 : 0.28);
        $('gem-poruka').textContent = g.razmena >= 4 ? `Razmena: ${g.razmena}` : '';
      } else if (d === 'odskok') zvukIgre('odskok', 0.22);
      else if (d.startsWith('poen-')) {
        const r = rezultatGema(g.a, g.b);
        $('gem-a').textContent = r.ti;
        $('gem-b').textContent = r.pro;
        $('gem-poruka').textContent = [porukaPoena(g), r.natpis].filter(Boolean).join(' ');
        if (d === 'poen-ti' && g.razlog === 'prosla') zvukIgre('povik', 0.35);
      } else if (d === 'kraj') { // rezultat se beleži odmah, ekran sa pobednikom samo ako je prozor još otvoren
        zapisiGem(g);
        setTimeout(() => platno.isConnected && dijalog.open && zavrsiGem(g), 900);
      }
    }
  };

  // reket ide tamo gde je prst, malo iznad njega da se vidi; brzina prsta je zamah
  let tragovi = [];
  let pritisnut = false;
  const postavi = (fx, fy, vreme) => {
    reket.x = izmedju(fx, 24, W - 24);
    reket.y = izmedju(fy - 70, H * 0.5, H - 90);
    tragovi = [...tragovi.filter((q) => vreme - q.vreme <= 100), { vreme, x: fx, y: fy }];
    const prvi = tragovi[0];
    const dt = (vreme - prvi.vreme) / 1000;
    const [vx, vy] = dt > 0.01 ? [(fx - prvi.x) / dt, (fy - prvi.y) / dt] : [0, 0];
    reket.nagib = izmedju(vx / 2500, -0.6, 0.6);
    pomeriReket(g, ekranUSvet(reket.x, W), vx, vy);
  };
  // položaj prsta na terenu (offsetX/offsetY se ne računaju svuda isto)
  const dodir = (e) => { const r = platno.getBoundingClientRect(); postavi(e.clientX - r.left, e.clientY - r.top, e.timeStamp); };
  // na iPhone-u dodir i povlačenje inače obeležavaju slova i pomeraju stranu
  platno.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  platno.addEventListener('pointerdown', (e) => {
    try { platno.setPointerCapture(e.pointerId); } catch { /* bez hvatanja i dalje radi */ }
    pritisnut = true;
    tragovi = [];
    dodir(e);
  });
  platno.addEventListener('pointermove', (e) => { if (pritisnut || e.pointerType === 'mouse') dodir(e); });
  platno.addEventListener('pointerup', () => { pritisnut = false; obradi(serviraj(g)); });
  platno.addEventListener('pointercancel', () => { pritisnut = false; });
  let tasterSmer = 0;
  platno.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') tasterSmer = e.key === 'ArrowLeft' ? -1 : 1;
    else if (e.key === ' ' || e.key === 'Enter') {
      if (g.faza === 'servis') obradi(serviraj(g));
      else pomeriReket(g, g.ti.x, tasterSmer * 700, -900);
    } else return;
    e.preventDefault();
  });
  platno.addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') tasterSmer = 0; });
  platno.focus({ preventScroll: true });

  let prosli = performance.now();
  const okvir = (sad) => {
    if (!platno.isConnected || !dijalog.open) return;
    const dt = Math.min((sad - prosli) / 1000, 0.04);
    prosli = sad;
    prilagodi();
    const poruka = $('gem-poruka');
    if (W > H) { // položen telefon: teren ne staje, igra čeka
      poruka.textContent = OKRENI;
      c.fillStyle = boje.okolina;
      c.fillRect(0, 0, W, H);
    } else {
      if (poruka.textContent === OKRENI) poruka.textContent = '';
      if (tasterSmer) postavi(reket.x + tasterSmer * W * dt, reket.y + 70, sad);
      reket.nagib *= 0.88;
      obradi(korakGema(g, dt));
      nacrtajGem(c, g, W, H, boje, reket, gore);
    }
    gemPetlja = requestAnimationFrame(okvir);
  };
  gemPetlja = requestAnimationFrame(okvir);
}

function zapisiGem(g) {
  S.tenis = statistikaGema() || { v: 2, dobijeni: 0, izgubljeni: 0, razmena: 0 };
  S.tenis[rezultatGema(g.a, g.b).pobednik === 'ti' ? 'dobijeni' : 'izgubljeni'] += 1;
  S.tenis.razmena = Math.max(S.tenis.razmena, g.najduza);
  sacuvaj();
}

function zavrsiGem(g) {
  const pobeda = rezultatGema(g.a, g.b).pobednik === 'ti';
  zaustaviGem();
  prozor(`<div class="velika">${ik(pobeda ? 'pehar' : 'lopta', 'xl')}</div><h1>${pobeda ? 'Gem je tvoj!' : 'Gem za Starog ja'}</h1>
    <p>Najviše udaraca u razmeni: ${g.najduza}.</p>
    <p class="sivo">Ukupno gemova: ti ${S.tenis.dobijeni}, Stari ja ${S.tenis.izgubljeni}.${pobeda ? ' Sledeći put igra malo bolje.' : ''}</p>
    <div class="red">${pobeda ? '<button class="glavno" data-akcija="zatvori">Nazad u dan</button>' : '<button data-akcija="zatvori">Nazad u dan</button><button class="glavno" data-akcija="igraj">Revanš</button>'}</div>`);
  if (pobeda) { konfete(); pusti('pehar'); } else pusti('poraz');
  osvezi();
}

if (typeof module !== 'undefined') module.exports = { rezultatGema, noviGem, korakGema, pomeriReket, serviraj, mestoDolaska, polozajLopte, noviUdarac, ekranUSvet };
