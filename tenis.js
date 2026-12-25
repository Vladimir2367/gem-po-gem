'use strict';
// Mini tenis: jedan gem protiv Starog ja, igra se kao stonoteniske igre za telefon.
// Reket ide tačno za prstom. Loptica se udara samo kad je reket stvarno dodirne (računa se ono što se vidi),
// a kuda ide zavisi od pokreta reketa u tom trenutku: u stranu = na tu stranu terena, nagore = jače.
// Gore je igra bez crtanja (test.js), dole crtanje i dodir.

// mere u metrima: x po širini (0 = sredina), y od tvoje osnovne linije ka Starom ja, z uvis
const G_DUZ = 23.77, G_MREZA = G_DUZ / 2, G_SINGL = 4.115, G_DUBL = 5.485, G_SERVIS = 6.4;
const G_TEZA = 9.8;
const G_MOJA = 0.6, G_NJEGOVA = G_DUZ - 0.4; // tvoja linija za servis i mesto gde udara Stari ja
const G_STARI = 1.1; // dohvat Starog ja
const G_SERVIS_VISINA = 2.6; // loptica za servis lebdi iznad reketa

const izmedju = (v, a, b) => Math.max(a, Math.min(b, v));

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
const dolazak = (u) => u.T + ((u.ko === 'ti' ? G_NJEGOVA : G_MOJA) - u.cilj.y) / (u.vy * 0.7); // kad stigne do linije primaoca
const mestoDolaska = (u) => polozajLopte(u, dolazak(u)).x;
const autLopta = (u) => Math.abs(u.cilj.x) > G_SINGL || u.cilj.y > G_DUZ || u.cilj.y < 0;

// ---------- pogled i reket na ekranu ----------
// Iza tvoje osnovne linije: (x, y, z) u metrima → [ekran x, ekran y, piksela po metru].
// Dole ostaje mesta za palac, a teren počinje ispod rezultata (`gore`).
function pogledTerena({ W, H, gore }) {
  const dole = H - Math.max(170, H * 0.22), P = W / 12.2;
  return (x, y, z = 0) => {
    const t = y / G_DUZ;
    const s = 1 / (1 + 0.6 * t);
    return [W / 2 + x * P * s, dole - (dole - gore) * 1.6 * t * s - z * P * s * 1.1, P * s];
  };
}
const svetX = (ekran, sx, y) => ((sx - ekran.W / 2) * (1 + (0.6 * y) / G_DUZ)) / (ekran.W / 12.2);
const mrezaNaEkranu = (ekran) => pogledTerena(ekran)(0, G_MREZA)[1];
const velicinaLopte = (m) => Math.max(7, m * 0.34);
// reket je veći dole (bliže), manji gore
function velicinaReketa(ekran, y) {
  const vrh = mrezaNaEkranu(ekran);
  return Math.min(130, ekran.W * 0.32) * (0.72 + 0.28 * izmedju((y - vrh) / (ekran.H - 90 - vrh), 0, 1));
}

// x, y = sredina glave reketa na ekranu; t = vreme pokreta u sekundama
function pomeriReket(g, x, y, t) {
  const px = izmedju(x, 20, g.ekran.W - 20);
  const py = izmedju(y, mrezaNaEkranu(g.ekran) + 24, g.ekran.H - 60); // ne preko mreže
  g.reket = { x: px, y: py, v: velicinaReketa(g.ekran, py) };
  g.tragovi = [...g.tragovi.filter((q) => t - q.t <= 0.09), { t, x: px, y: py }];
  g.pomeren = g.sat;
}
// Nov dodir: reket „preskoči“ na prst (to nije zamah), a prelaz preko loptice se meri od tog mesta.
function novDodir(g, x, y, t) {
  g.tragovi = [];
  pomeriReket(g, x, y, t);
  const poz = lopta(g);
  g.pre = poz ? odnos(g, poz) : null;
}
// brzina reketa (px/s) u poslednjih 90 ms; reket koji stoji nema brzinu
function brzinaReketa(g) {
  const z = g.tragovi;
  if (z.length < 2 || g.sat - g.pomeren > 0.1) return [0, 0];
  const a = z[0];
  const b = z[z.length - 1];
  const dt = Math.max(b.t - a.t, 0.016); // dva događaja u istoj milisekundi ne daju beskonačnu brzinu
  return [(b.x - a.x) / dt, (b.y - a.y) / dt];
}

const lopta = (g) => (g.faza === 'servis'
  ? { x: svetX(g.ekran, g.reket.x, G_MOJA), y: G_MOJA, z: G_SERVIS_VISINA } // lebdi iznad reketa
  : g.u && polozajLopte(g.u, g.t));

// Gde je loptica u odnosu na reket, u merama glave reketa: unutar 1 znači da se dodiruju.
function odnos(g, poz) {
  const [bx, by, m] = pogledTerena(g.ekran)(poz.x, poz.y, poz.z);
  const br = velicinaLopte(m);
  return [(bx - g.reket.x) / (g.reket.v * 0.4 + br), (by - g.reket.y) / (g.reket.v * 0.5 + br)];
}

// Da li je reket dodirnuo lopticu od prošlog koraka (i kad brz zamah „preskoči“ preko nje).
function dodir(g, poz) {
  const sad = odnos(g, poz);
  const [ax, ay] = g.pre || sad;
  g.pre = sad;
  const [dx, dy] = [sad[0] - ax, sad[1] - ay];
  const d2 = dx * dx + dy * dy;
  const k = d2 ? izmedju(-(ax * dx + ay * dy) / d2, 0, 1) : 0;
  return Math.hypot(ax + dx * k, ay + dy * k) <= 1;
}

// ---------- tok gema ----------
// tezina 0..8: koliko dobro igra Stari ja (raste sa tvojim pobedama)
function noviGem(tezina = 0, slucaj = Math.random, ekran = { W: 375, H: 812, gore: 170 }) {
  const g = {
    a: 0, b: 0, tezina, slucaj, ekran, sat: 0, t: 0, faza: 'servis', cekanje: 0.3, u: null, razmena: 0, najduza: 0, trkOd: 0,
    pro: { x: 0 }, reket: null, tragovi: [], pomeren: -9, pre: null, udareno: { ti: -9, pro: -9 },
  };
  pomeriReket(g, ekran.W / 2, ekran.H - 180, 0);
  return g;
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

// Snaga udarca 0..1 iz brzine reketa (px/s): lagan potez je spor, najbrži zamah je skoro duplo brži.
const snagaZamaha = (brzina) => izmedju((brzina - 350) / 2000, 0, 1);

// Tvoj udarac: loptica ide u pravcu zamaha (koso udesno = udesno, što koso, to šire), a brzina zamaha je brzina loptice.
// Jak udarac je manje precizan, a preširok ugao ide u aut.
function udariTi(g, poz, dogadjaji) {
  const [vx, vy] = brzinaReketa(g);
  const brzina = Math.hypot(vx, vy);
  const snaga = snagaZamaha(brzina);
  const ugao = brzina > 60 ? vx / brzina : 0; // sinus ugla od pravca „pravo napred“
  const cx = 0.3 * poz.x + 4.4 * ugao + (g.slucaj() - 0.5) * (0.4 + 1.2 * snaga);
  const cy = 15.5 + 6 * snaga + (g.slucaj() - 0.5) * (0.6 + 1.2 * snaga);
  const od = { x: poz.x, y: poz.y, z: izmedju(poz.z, 0.6, 2.6) };
  const T = Math.max(0.58, 1.3 - 0.62 * snaga - Math.abs(cx) * 0.03 - g.razmena * 0.006);
  g.u = { ...noviUdarac('ti', od, { x: cx, y: cy }, T), snaga };
  Object.assign(g, { faza: 'razmena', t: 0, razmena: g.razmena + 1, trkOd: g.pro.x, pre: null });
  g.udareno.ti = g.sat;
  dogadjaji.push('udarac-ti');
  return dogadjaji;
}

function udariStari(g, x, dogadjaji) {
  const trk = Math.abs(x - g.trkOd); // koliko je morao da trči
  const jedva = Math.abs(x - g.pro.x) > G_STARI * 0.7; // stigao na ispruženo: vraća slabo
  const tvoja = g.u.snaga || 0; // jaka loptica: teže je vrati, ali ako je vrati, vraća brže
  // greši najviše kad ga nateraš da trči, malo u dugim razmenama i na jake loptice
  const greska = g.slucaj() < izmedju(0.02 + (0.09 - g.tezina * 0.006) * Math.max(0, trk - 2) + (0.025 - g.tezina * 0.0025) * Math.max(0, g.razmena - 6) + 0.06 * tvoja, 0.01, 0.6);
  let cx, cy, T;
  if (jedva) {
    cx = (g.slucaj() - 0.5) * 3;
    cy = 3.5 + g.slucaj() * 2;
    T = 1.8;
  } else { // najčešće na stranu na kojoj ti nije reket
    const moj = svetX(g.ekran, g.reket.x, G_MOJA);
    const strana = Math.abs(moj) > 0.5 ? -Math.sign(moj) : g.slucaj() < 0.5 ? -1 : 1;
    cx = g.slucaj() < 0.65 ? strana * (1.2 + g.slucaj() * 2) : (g.slucaj() - 0.5) * 4;
    cy = 3 + g.slucaj() * 2.5;
    T = Math.max(0.55, 1.5 - g.razmena * 0.05 - g.tezina * 0.045 - tvoja * 0.25); // što duža razmena, to brže
    if (g.razmena > 2 && g.slucaj() < 0.04 + g.tezina * 0.03) T = 0.4; // ume i da opali
  }
  const mreza = greska && g.slucaj() < 0.5;
  if (greska && !mreza) cx = (cx < 0 ? -1 : 1) * (4.5 + g.slucaj());
  g.u = { ...noviUdarac('pro', { x, y: G_NJEGOVA, z: 1 }, { x: cx, y: cy }, T), mreza, snaga: T < 0.8 ? (0.8 - T) * 2 : 0 };
  g.pro.x = x; // reket mu je tamo gde udara
  Object.assign(g, { t: 0, razmena: g.razmena + 1, pre: null });
  g.udareno.pro = g.sat;
  dogadjaji.push('udarac-pro');
  return dogadjaji;
}

// Stari ja posle kratke reakcije trči ka loptici, a između udaraca se vraća ka sredini.
function kretanjeStarogJa(g, dt) {
  let cilj = 0;
  let brzina = 2.2;
  if (g.faza === 'pauza' || g.faza === 'kraj') return;
  if (g.faza === 'razmena' && g.u.ko === 'ti') {
    if (g.t < 0.3 - g.tezina * 0.01) return;
    [cilj, brzina] = [mestoDolaska(g.u), 2.9 + g.tezina * 0.2];
  }
  g.pro.x += izmedju(cilj - g.pro.x, -brzina * dt, brzina * dt);
}

// Jedan korak igre; vraća listu događaja (udarci, odskok, poeni, kraj).
function korakGema(g, dt) {
  const dogadjaji = [];
  g.sat += dt;
  kretanjeStarogJa(g, dt);
  if (g.faza === 'servis') { // zamahneš reketom u lopticu i poen kreće
    g.cekanje -= dt;
    const poz = lopta(g);
    const zamah = Math.hypot(...brzinaReketa(g)) > 60;
    return dodir(g, poz) && zamah && g.cekanje <= 0 ? udariTi(g, poz, dogadjaji) : dogadjaji;
  }
  if (g.faza !== 'razmena') { // pauza posle poena ili kraj
    if (g.razlog === 'prosla') g.t += dt; // loptica nastavlja pored reketa
    g.cekanje -= dt;
    if (g.faza === 'pauza' && g.cekanje <= 0) Object.assign(g, { faza: 'servis', cekanje: 0.2, u: null, razmena: 0, t: 0, pre: null });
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
    if (autLopta(u)) return poenGema(g, primalac, 'aut', dogadjaji);
  }
  const poz = polozajLopte(u, g.t);
  if (u.ko === 'ti') {
    if (autLopta(u) || g.t < dolazak(u)) return dogadjaji; // aut niko ne vraća, čeka se odskok
    return Math.abs(poz.x - g.pro.x) <= G_STARI ? udariStari(g, poz.x, dogadjaji) : poenGema(g, 'ti', 'prosla', dogadjaji);
  }
  if (autLopta(u)) return dogadjaji;
  if (poz.y < G_MREZA && dodir(g, poz)) return udariTi(g, poz, dogadjaji);
  if (poz.y < -3 || g.t > u.T + 0.9) return poenGema(g, 'pro', 'prosla', dogadjaji); // prošla ili drugi odskok
  return dogadjaji;
}

// Servis sa tastature (na telefonu se servira zamahom).
const serviraj = (g) => (g.faza === 'servis' ? udariTi(g, lopta(g), []) : []);

// ---------- crtanje ----------
const G_KREDA = '#f4f6f2';
const G_LINIJE = [
  [[-G_DUBL, 0], [G_DUBL, 0], [G_DUBL, G_DUZ], [-G_DUBL, G_DUZ], [-G_DUBL, 0]],
  [[-G_SINGL, 0], [-G_SINGL, G_DUZ]], [[G_SINGL, 0], [G_SINGL, G_DUZ]],
  [[-G_SINGL, G_MREZA - G_SERVIS], [G_SINGL, G_MREZA - G_SERVIS]], [[-G_SINGL, G_MREZA + G_SERVIS], [G_SINGL, G_MREZA + G_SERVIS]],
  [[0, G_MREZA - G_SERVIS], [0, G_MREZA + G_SERVIS]], [[0, 0], [0, 0.5]], [[0, G_DUZ], [0, G_DUZ - 0.5]],
];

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

function lopticaUIgri(c, p, pos) {
  const [sx, sy, m] = p(pos.x, pos.y);
  c.fillStyle = 'rgba(0, 0, 0, .35)'; // senka pokazuje gde je iznad terena
  c.beginPath();
  c.ellipse(sx, sy, m * 0.3, m * 0.13, 0, 0, Math.PI * 2);
  c.fill();
  const [x, y] = p(pos.x, pos.y, pos.z);
  const r = velicinaLopte(m);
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

// Brza loptica vuče trag: što jači udarac, to duži i jasniji.
function tragLopte(c, p, g) {
  const s = g.u?.snaga || 0;
  if (s < 0.3 || g.faza === 'servis') return;
  c.fillStyle = '#d9f04a';
  for (let k = 1; k <= 5; k++) {
    const t = g.t - k * 0.022;
    if (t < 0) break;
    const q = polozajLopte(g.u, t);
    const [x, y, m] = p(q.x, q.y, q.z);
    c.globalAlpha = 0.3 * s * (1 - k / 6);
    c.beginPath();
    c.arc(x, y, velicinaLopte(m) * (1 - k * 0.09), 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
}

function nacrtajGem(c, g, boje) {
  const { W, H } = g.ekran;
  const p = pogledTerena(g.ekran);
  const put = (tacke) => { c.beginPath(); tacke.forEach(([x, y, z], i) => { const [sx, sy] = p(x, y, z); if (i) c.lineTo(sx, sy); else c.moveTo(sx, sy); }); };
  c.fillStyle = boje.okolina;
  c.fillRect(0, 0, W, H);
  // jak udarac malo protrese teren (ne kad je uključeno smanjeno kretanje)
  const jacina = g.u?.ko === 'ti' ? g.u.snaga : 0;
  const posle = g.sat - g.udareno.ti;
  const tres = jacina > 0.5 && posle < 0.14 && !(typeof mirno !== 'undefined' && mirno) ? (jacina - 0.4) * 5 * (1 - posle / 0.14) : 0;
  c.save();
  if (tres) c.translate(Math.sin(g.sat * 90) * tres, Math.cos(g.sat * 70) * tres * 0.6);
  put(G_LINIJE[0]);
  c.fillStyle = boje.teren;
  c.fill();
  c.strokeStyle = G_KREDA;
  c.lineWidth = 2;
  c.lineJoin = 'round';
  G_LINIJE.forEach((l) => { put(l); c.stroke(); });

  const poz = lopta(g);
  const puls = (kad) => { const q = (g.sat - kad) / 0.18; return q < 1 ? Math.sin(q * Math.PI) : 0; };
  // reket Starog ja ide za lopticom kad je ona kod njega
  const visina = poz && poz.y > G_DUZ - 5 ? izmedju(poz.z, 0.6, 2) : 1.1;
  const [sx, sy, sm] = p(g.pro.x, G_DUZ - 0.4, visina);
  nacrtajReket(c, sx, sy, Math.max(46, sm * 2.6) * (1 + 0.2 * puls(g.udareno.pro)), -0.3 * puls(g.udareno.pro), 0.8, G_KREDA);
  if (poz && poz.y > G_MREZA) { tragLopte(c, p, g); lopticaUIgri(c, p, poz); }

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

  if (poz && poz.y <= G_MREZA) { tragLopte(c, p, g); lopticaUIgri(c, p, poz); }

  // tvoj reket, tačno tamo gde se računa dodir; nagne se ka sredini kao u ruci
  const r = g.reket;
  nacrtajReket(c, r.x, r.y, r.v * (1 + (0.08 + 0.17 * jacina) * puls(g.udareno.ti)), izmedju(((r.x - W / 2) / W) * 1.4, -0.7, 0.7), 1, '#d9f04a');
  c.restore();
}

// ---------- prozor, dodir i zvuk (koristi S, prozor, $, ik, konfete, zvuk iz index.html) ----------
// Brojke ove igre (v: 3). Rezultati starih verzija se ne računaju, pa je posle promene prvi gem opet za probu.
const statistikaGema = () => (S.tenis?.v === 3 ? S.tenis : null);

let gemPetlja = 0;
const OKRENI = 'Okreni telefon uspravno.';

function zvukIgre(ime, jacina, brzina = 1) {
  if (!zvuk) return;
  try {
    if (zzfxX.state !== 'running') zzfxX.resume();
    if (SNIMCI[ime]) svira(SNIMCI[ime], 0, jacina, brzina);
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
      <p id="gem-poruka" role="status">Zamahni reketom kroz lopticu da serviraš. Kuda zamahneš, tamo ide; jači zamah, brža loptica.</p>
    </div>
    <button class="x gem-x" data-akcija="zatvori" aria-label="Prekini igru">${ik('x')}</button>`);
  const dijalog = $('prozor');
  dijalog.classList.add('igra');
  const platno = $('gem-teren');
  const c = platno.getContext('2d');
  const izmeri = () => {
    const vrh = $('gem-poruka').parentElement; // ispod rezultata, i ispod ureza na iPhone-u
    return { W: platno.clientWidth, H: platno.clientHeight, gore: Math.max(160, vrh.offsetTop + vrh.offsetHeight + 56) };
  };
  const g = noviGem(Math.min(statistikaGema()?.dobijeni || 0, 8), Math.random, izmeri());
  let velicina = '';
  const prilagodi = () => {
    if (`${platno.clientWidth}x${platno.clientHeight}` === velicina) return;
    velicina = `${platno.clientWidth}x${platno.clientHeight}`;
    g.ekran = izmeri();
    const dpr = window.devicePixelRatio || 1;
    platno.width = g.ekran.W * dpr;
    platno.height = g.ekran.H * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    novDodir(g, g.ekran.W / 2, g.ekran.H - 180, 0);
  };
  prilagodi();
  const boje = { teren: BOJA_TERENA[teren], okolina: OKOLINA[teren] };

  const obradi = (dogadjaji) => {
    for (const d of dogadjaji) {
      if (d.startsWith('udarac')) { // tokom razmene se broje udarci
        const s = g.u.snaga || 0; // jači udarac se i čuje jače i oštrije
        zvukIgre('udarac', d === 'udarac-ti' ? 0.3 + 0.45 * s : 0.28, d === 'udarac-ti' ? 0.92 + 0.22 * s : 1);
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

  // reket je iznad prsta, da ga palac ne zaklanja
  const mesto = (e) => { const r = platno.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top - 60, e.timeStamp / 1000]; };
  const dodirni = (e) => pomeriReket(g, ...mesto(e));
  let pritisnut = false;
  // na iPhone-u dodir i povlačenje inače obeležavaju slova i pomeraju stranu
  platno.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  platno.addEventListener('pointerdown', (e) => {
    try { platno.setPointerCapture(e.pointerId); } catch { /* bez hvatanja i dalje radi */ }
    pritisnut = true;
    novDodir(g, ...mesto(e));
  });
  platno.addEventListener('pointermove', (e) => { if (pritisnut || e.pointerType === 'mouse') (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]).forEach(dodirni); });
  platno.addEventListener('pointerup', () => { pritisnut = false; });
  platno.addEventListener('pointercancel', () => { pritisnut = false; });
  let tasterSmer = 0;
  platno.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') tasterSmer = e.key === 'ArrowLeft' ? -1 : 1;
    else if (e.key === ' ' || e.key === 'Enter') obradi(serviraj(g));
    else return;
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
    if (g.ekran.W > g.ekran.H) { // položen telefon: teren ne staje, igra čeka
      poruka.textContent = OKRENI;
      c.fillStyle = boje.okolina;
      c.fillRect(0, 0, g.ekran.W, g.ekran.H);
    } else {
      if (poruka.textContent === OKRENI) poruka.textContent = '';
      if (tasterSmer) pomeriReket(g, g.reket.x + tasterSmer * g.ekran.W * dt, g.reket.y, sad / 1000);
      obradi(korakGema(g, dt));
      nacrtajGem(c, g, boje);
    }
    gemPetlja = requestAnimationFrame(okvir);
  };
  gemPetlja = requestAnimationFrame(okvir);
}

function zapisiGem(g) {
  S.tenis = statistikaGema() || { v: 3, dobijeni: 0, izgubljeni: 0, razmena: 0 };
  S.tenis[rezultatGema(g.a, g.b).pobednik === 'ti' ? 'dobijeni' : 'izgubljeni'] += 1;
  S.tenis.razmena = Math.max(S.tenis.razmena, g.najduza);
  sacuvaj();
}

function zavrsiGem(g) {
  const pobeda = rezultatGema(g.a, g.b).pobednik === 'ti';
  zaustaviGem();
  prozor(`<div class="velika">${ik(pobeda ? 'pehar' : 'lopta', 'xl')}</div><h1 tabindex="-1" autofocus>${pobeda ? 'Gem je tvoj!' : 'Gem za Starog ja'}</h1>
    <p>Najviše udaraca u razmeni: ${g.najduza}.</p>
    <p class="sivo">Ukupno gemova: ti ${S.tenis.dobijeni}, Stari ja ${S.tenis.izgubljeni}.${pobeda ? ' Sledeći put igra malo bolje.' : ''}</p>
    <div class="red">${pobeda ? '<button class="glavno" data-akcija="zatvori">Nazad u dan</button>' : '<button data-akcija="zatvori">Nazad u dan</button><button class="glavno" data-akcija="igraj">Revanš</button>'}</div>`);
  if (pobeda) { konfete(); pusti('pehar'); } else pusti('poraz');
  osvezi();
}

if (typeof module !== 'undefined') module.exports = { rezultatGema, noviGem, korakGema, pomeriReket, novDodir, serviraj, dodir, lopta, pogledTerena, mestoDolaska, dolazak, polozajLopte, noviUdarac, svetX, G_MOJA };
