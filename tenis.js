'use strict';
// Mini tenis: jedan gem protiv Starog ja.
// Povlačenje levo-desno trči; potez nagore udara (ugao bira smer, brzina snagu). Ko stigne do loptice, vraća je.
// Gore je igra bez ekrana (test.js), dole crtanje i dodir.

// mere u metrima: x po širini (0 = sredina), y od tvoje osnovne linije ka Starom ja, z uvis
const G_DUZ = 23.77, G_MREZA = G_DUZ / 2, G_SINGL = 4.115, G_DUBL = 5.485, G_SERVIS = 6.4;
const G_TEZA = 9.8;
const G_MOJA = 0.2, G_NJEGOVA = G_DUZ - 0.2; // gde ko udara lopticu
const G_DOHVAT = 1.2;
const G_BRZINA = 7.5; // koliko brzo tvoj igrač može da trči (m/s)

const izmedju = (v, a, b) => Math.max(a, Math.min(b, v));
const jacinaPoteza = (vx, vy) => izmedju((Math.hypot(vx, vy) - 600) / 2600, 0, 1); // px/s → 0..1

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

function postaviServis(g) {
  const s = stranaServisa(g);
  Object.assign(g, { faza: 'servis', u: null, potez: null, razmena: 0, t: 0, ti: { x: s * 1.6, zeli: s * 1.6, zamah: -9 }, pro: { x: -s * 2, zamah: -9 } });
}
// tezina 0..8: koliko dobro igra Stari ja (raste sa tvojim pobedama)
function noviGem(tezina = 0, slucaj = Math.random) {
  const g = { a: 0, b: 0, tezina, slucaj, sat: 0, cekanje: 0, najduza: 0, trkOd: 0, odskoci: [] };
  postaviServis(g);
  return g;
}

// Potez nagore: servis, ili udarac koji čeka lopticu najviše 0,45 s. Vraća šta se desilo.
function zamahni(g, vx, vy) {
  if (g.faza === 'servis') return serviraj(g, vx, vy);
  if (g.faza !== 'razmena') return [];
  g.potez = { kad: g.sat, vx, vy };
  g.ti.zamah = g.sat;
  return [];
}
function serviraj(g, vx, vy) {
  const s = stranaServisa(g);
  const snaga = jacinaPoteza(vx, vy);
  const ugao = izmedju(vx / Math.max(1, -vy), -1, 1);
  // u dijagonalno polje: potez bira mesto od sredine do bočne linije
  const x = izmedju(-s * 2 + ugao * 1.9, Math.min(0, -s * 3.9), Math.max(0, -s * 3.9)) + (g.slucaj() - 0.5) * 0.3;
  g.u = noviUdarac('ti', { x: g.ti.x, y: G_MOJA, z: 2.6 }, { x, y: G_MREZA + 5.2 + g.slucaj() * 0.6 }, 0.78 - snaga * 0.14);
  Object.assign(g, { faza: 'razmena', t: 0, razmena: 1, trkOd: g.pro.x });
  g.ti.zamah = g.sat;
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

function vratiTi(g, x, dogadjaji) {
  const potez = g.potez && g.sat - g.potez.kad <= 0.45 ? g.potez : null;
  const pomak = x - g.ti.x; // loptica desno od tebe ide udesno
  const snaga = potez ? jacinaPoteza(potez.vx, potez.vy) : 0;
  const ugao = potez ? potez.vx / Math.max(1, -potez.vy) : 0;
  const rasuto = (g.slucaj() - 0.5) * (potez ? 0.4 + snaga * 1.3 + (g.sat - potez.kad) : 0.5); // rani potez je manje precizan
  const cx = izmedju(ugao * 3.2, -5.5, 5.5) + pomak * 0.7 + rasuto; // potez pod 45° ide ka ivici, strmiji u aut
  const cy = 18.8 + snaga * 4.2 + g.slucaj() * (0.8 + snaga * 0.8); // najjači udarac ume i predugačko
  g.u = noviUdarac('ti', { x, y: G_MOJA, z: 1 }, { x: cx, y: cy }, Math.max(0.74, 1.15 - snaga * 0.3 - g.razmena * 0.012));
  Object.assign(g, { t: 0, razmena: g.razmena + 1, potez: null, trkOd: g.pro.x });
  g.ti.zamah = g.sat;
  dogadjaji.push('udarac-ti');
  return dogadjaji;
}

function vratiStari(g, x, dogadjaji) {
  const trk = Math.abs(x - g.trkOd); // koliko je morao da trči
  const jedva = Math.abs(x - g.pro.x) > G_DOHVAT * 0.7; // stigao na ispruženo: vraća slabo
  // greši najviše kad ga nateraš da trči, i malo u dugim razmenama
  const greska = g.slucaj() < izmedju(0.045 + 0.1 * Math.max(0, trk - 2) + 0.012 * Math.max(0, g.razmena - 6) - 0.003 * g.tezina, 0.02, 0.35);
  let cx, cy, T;
  if (jedva) {
    cx = (g.slucaj() - 0.5) * 2.5;
    cy = 5.5 + g.slucaj() * 2;
    T = 1.5;
  } else { // najčešće na stranu na kojoj nisi
    const strana = Math.abs(g.ti.x) > 0.3 ? -Math.sign(g.ti.x) : g.slucaj() < 0.5 ? -1 : 1;
    cx = g.slucaj() < 0.75 ? strana * (2.2 + g.slucaj() * 1.7) : (g.slucaj() - 0.5) * 4;
    cy = 2.2 + g.slucaj() * 3;
    T = Math.max(0.74, 1.22 - g.razmena * 0.04 - g.tezina * 0.006);
  }
  const mreza = greska && g.slucaj() < 0.5;
  if (greska && !mreza) cx = (cx < 0 ? -1 : 1) * (4.5 + g.slucaj());
  g.u = { ...noviUdarac('pro', { x, y: G_NJEGOVA, z: 1 }, { x: cx, y: cy }, T), mreza };
  Object.assign(g, { t: 0, razmena: g.razmena + 1 });
  g.pro.zamah = g.sat;
  dogadjaji.push('udarac-pro');
  return dogadjaji;
}

// Stari ja posle kratke reakcije trči ka loptici, a između udaraca se vraća ka sredini.
function kretanjeStarogJa(g, dt) {
  if (g.faza !== 'razmena') return;
  const dolazi = g.u.ko === 'ti';
  if (dolazi && g.t < 0.3 - g.tezina * 0.008) return;
  const cilj = dolazi ? mestoDolaska(g.u) : 0;
  const brzina = dolazi ? 3.6 + g.tezina * 0.1 : 2; // sporo se vraća, pa otvoren teren ostaje otvoren
  g.pro.x += izmedju(cilj - g.pro.x, -brzina * dt, brzina * dt);
}

// Jedan korak igre; vraća listu događaja (udarci, odskok, poeni, kraj).
function korakGema(g, dt) {
  const dogadjaji = [];
  g.sat += dt;
  g.ti.x += izmedju(g.ti.zeli - g.ti.x, -G_BRZINA * dt, G_BRZINA * dt);
  kretanjeStarogJa(g, dt);
  if (g.faza === 'pauza' || g.faza === 'kraj') {
    if (g.razlog === 'prosla') g.t += dt; // loptica nastavlja pored igrača
    g.cekanje -= dt;
    if (g.faza === 'pauza' && g.cekanje <= 0) postaviServis(g);
    return dogadjaji;
  }
  if (g.faza !== 'razmena') return dogadjaji;
  const u = g.u;
  const pre = g.t;
  g.t += dt;
  const primalac = u.ko === 'ti' ? 'pro' : 'ti';
  const naMrezi = (G_MREZA - u.od.y) / u.vy;
  if (u.mreza && pre < naMrezi && g.t >= naMrezi) return poenGema(g, primalac, 'mreza', dogadjaji);
  if (pre < u.T && g.t >= u.T) {
    dogadjaji.push('odskok');
    g.odskoci.push({ x: u.cilj.x, y: u.cilj.y, kad: g.sat });
    if (autLopta(u)) return poenGema(g, primalac, 'aut', dogadjaji);
  }
  if (autLopta(u) || g.t < dolazak(u)) return dogadjaji; // aut niko ne vraća, čeka se odskok
  const x = mestoDolaska(u);
  if (Math.abs(x - g[primalac].x) > G_DOHVAT) return poenGema(g, u.ko, 'prosla', dogadjaji);
  return primalac === 'ti' ? vratiTi(g, x, dogadjaji) : vratiStari(g, x, dogadjaji);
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
function pogledTerena(W, H) {
  const dole = H - 48, gore = 44, P = W / 12.4;
  return (x, y, z = 0) => {
    const t = y / G_DUZ;
    const s = 1 / (1 + 0.9 * t);
    return [W / 2 + x * P * s, dole - (dole - gore) * 1.9 * t * s - z * P * s * 1.15, P * s];
  };
}

function figuraIgraca(c, [sx, sy, m], strana, zamah, prozirnost) {
  const h = m * 1.25;
  c.save();
  c.translate(sx, sy);
  c.globalAlpha = prozirnost;
  c.strokeStyle = G_KREDA;
  c.fillStyle = G_KREDA;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const crta = (debljina, ...tacke) => { c.lineWidth = debljina; c.beginPath(); tacke.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  crta(h * 0.17, [-h * 0.3, 0], [-h * 0.08, -h * 0.74], [h * 0.3, 0]);
  crta(h * 0.34, [0, -h * 0.82], [0, -h * 1.28]);
  c.beginPath();
  c.arc(0, -h * 1.66, h * 0.19, 0, Math.PI * 2);
  c.fill();
  // ruka sa reketom na strani loptice; zamah ide od nazad ka napred
  const ugao = zamah < 1 ? -1.1 + 2.3 * zamah : 0.35;
  const saka = [strana * h * 0.42, -h * (1.02 + 0.22 * Math.sin(ugao))];
  const dr = [strana * Math.cos(ugao), -Math.sin(ugao)];
  const vrat = [saka[0] + dr[0] * h * 0.3, saka[1] + dr[1] * h * 0.3];
  crta(h * 0.11, [0, -h * 1.22], saka);
  crta(h * 0.06, saka, vrat);
  c.lineWidth = h * 0.06;
  c.beginPath();
  c.ellipse(vrat[0] + dr[0] * h * 0.19, vrat[1] + dr[1] * h * 0.19, h * 0.21, h * 0.15, Math.atan2(dr[1], dr[0]), 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

function lopticaNaEkranu(c, p, pos) {
  const [sx, sy, m] = p(pos.x, pos.y);
  c.fillStyle = 'rgba(0, 0, 0, .35)';
  c.beginPath();
  c.ellipse(sx, sy, m * 0.17, m * 0.07, 0, 0, Math.PI * 2);
  c.fill();
  const [x, y] = p(pos.x, pos.y, pos.z);
  const r = Math.max(3.5, m * 0.17);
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

function nacrtajGem(c, g, W, H, boje) {
  const p = pogledTerena(W, H);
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

  c.lineWidth = 1.5;
  g.odskoci = g.odskoci.filter((o) => g.sat - o.kad < 0.4); // trag odskoka koji se širi i gasi
  for (const o of g.odskoci) {
    const starost = g.sat - o.kad;
    const [x, y, m] = p(o.x, o.y);
    c.globalAlpha = 0.8 - starost * 2;
    c.beginPath();
    c.ellipse(x, y, m * (0.2 + starost * 1.8), m * (0.08 + starost * 0.7), 0, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = 1;
  }

  // gde loptica stiže kod tebe: isprekidana kreda
  if (g.faza === 'razmena' && g.u.ko === 'pro' && !g.u.mreza && !autLopta(g.u)) {
    const [x, y, m] = p(mestoDolaska(g.u), G_MOJA);
    c.setLineDash([5, 5]);
    c.globalAlpha = 0.8;
    c.beginPath();
    c.ellipse(x, y, m * 0.6, m * 0.25, 0, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 1;
  }

  const lopta = g.u ? polozajLopte(g.u, g.t) : { x: g.ti.x + 0.45, y: 0, z: 1 };
  const zamahOd = (igrac) => (g.sat - igrac.zamah) / 0.28;
  const stranaKa = (igrac, inace) => (Math.abs(lopta.x - igrac.x) < 0.15 ? inace : Math.sign(lopta.x - igrac.x));
  figuraIgraca(c, p(g.pro.x, G_DUZ + 0.3), stranaKa(g.pro, -1), zamahOd(g.pro), 0.6);
  if (lopta.y > G_MREZA) lopticaNaEkranu(c, p, lopta);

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

  if (lopta.y <= G_MREZA) lopticaNaEkranu(c, p, lopta);
  figuraIgraca(c, p(g.ti.x, -0.5), stranaKa(g.ti, 1), zamahOd(g.ti), 1);
}

// ---------- prozor, dodir i zvuk (koristi S, prozor, $, ik, konfete, zvuk iz index.html) ----------
let gemPetlja = 0;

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
    <div class="gem-tabla"><span>Ti</span><b id="gem-a">0</b><i></i><b id="gem-b">0</b><span>Stari ja</span></div>
    <p id="gem-poruka" role="status">Levo-desno trčiš, potez nagore udara. Dodirni da serviraš.</p>
    <canvas id="gem-teren" tabindex="0" aria-label="Teren. Strelice levo i desno trče, razmak udara."></canvas>
    <button class="akcija slaba" data-akcija="zatvori">Prekini</button>`);
  const okvirProzora = $('prozor');
  okvirProzora.classList.add('igra');
  const platno = $('gem-teren');
  const W = platno.clientWidth;
  const H = platno.clientHeight;
  const dpr = window.devicePixelRatio || 1;
  platno.width = W * dpr;
  platno.height = H * dpr;
  const c = platno.getContext('2d');
  c.scale(dpr, dpr);
  platno.focus();

  const g = noviGem(Math.min(S.tenis?.dobijeni || 0, 8));
  const boje = { teren: BOJA_TERENA[teren], okolina: OKOLINA[teren] };
  let tasterSmer = 0;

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
        setTimeout(() => platno.isConnected && okvirProzora.open && zavrsiGem(g), 900);
      }
    }
  };

  // dodir: povlačenje trči, brz potez nagore udara
  let tragovi = [];
  let pocetak = null;
  let udario = false;
  const stigni = (dx) => {
    const s = stranaServisa(g);
    const zeli = g.ti.zeli + dx;
    g.ti.zeli = g.faza === 'servis' ? izmedju(zeli, Math.min(s * 0.2, s * 4), Math.max(s * 0.2, s * 4)) : izmedju(zeli, -5.5, 5.5);
  };
  const jeUdarac = (vx, vy) => vy < -650 && -vy > Math.abs(vx) * 0.8;
  platno.addEventListener('pointerdown', (e) => {
    platno.setPointerCapture(e.pointerId);
    pocetak = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    tragovi = [pocetak];
    udario = false;
  });
  platno.addEventListener('pointermove', (e) => {
    if (!pocetak) return;
    const sad = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    const prethodni = tragovi.at(-1);
    tragovi = [...tragovi.filter((q) => sad.t - q.t <= 90), sad];
    const dt = (sad.t - tragovi[0].t) / 1000;
    const vx = dt ? (sad.x - tragovi[0].x) / dt : 0;
    const vy = dt ? (sad.y - tragovi[0].y) / dt : 0;
    if (jeUdarac(vx, vy)) {
      if (!udario) obradi(zamahni(g, vx, vy));
      udario = true;
      return;
    }
    stigni(((sad.x - prethodni.x) * 16) / W);
  });
  const pusti_ = (e) => {
    if (pocetak && !udario) {
      const trajalo = (e.timeStamp - pocetak.t) / 1000;
      const vx = (e.clientX - pocetak.x) / Math.max(trajalo, 0.016);
      const vy = (e.clientY - pocetak.y) / Math.max(trajalo, 0.016);
      if (pocetak.y - e.clientY > 30 && jeUdarac(vx, vy)) obradi(zamahni(g, vx, vy));
      else if (g.faza === 'servis' && Math.hypot(e.clientX - pocetak.x, e.clientY - pocetak.y) < 12) obradi(zamahni(g, 0, -900)); // dodir: običan servis
    }
    pocetak = null;
  };
  platno.addEventListener('pointerup', pusti_);
  platno.addEventListener('pointercancel', () => { pocetak = null; });
  platno.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') tasterSmer = e.key === 'ArrowLeft' ? -1 : 1;
    else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') obradi(zamahni(g, tasterSmer * 900, -1400));
    else return;
    e.preventDefault();
  });
  platno.addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') tasterSmer = 0; });

  let prosli = performance.now();
  const okvir = (sad) => {
    if (!platno.isConnected || !okvirProzora.open) return;
    const dt = Math.min((sad - prosli) / 1000, 0.04);
    prosli = sad;
    if (tasterSmer) stigni(tasterSmer * 9 * dt);
    const faza = g.faza;
    obradi(korakGema(g, dt));
    if (faza === 'pauza' && g.faza === 'servis') $('gem-poruka').textContent = `${rezultatGema(g.a, g.b).natpis || ''} Potegni nagore ili dodirni za servis.`.trim();
    nacrtajGem(c, g, W, H, boje);
    gemPetlja = requestAnimationFrame(okvir);
  };
  gemPetlja = requestAnimationFrame(okvir);
}

function zapisiGem(g) {
  S.tenis ??= { dobijeni: 0, izgubljeni: 0, razmena: 0 };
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

if (typeof module !== 'undefined') module.exports = { rezultatGema, noviGem, korakGema, zamahni, mestoDolaska, polozajLopte, noviUdarac, G_SINGL };
