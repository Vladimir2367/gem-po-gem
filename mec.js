'use strict';
// Živ teren na strani Meč: ti i Stari ja u 3D-u odigrate svaki poen (lik3d/mec3d.js). Ovde je samo kada se teren pravi, gasi i šta piše preko njega.
// Bez 3D-a, uz smanjene animacije ili štednju podataka ostaje nacrtani teren iz index.html. Skripta iz index.html dolazi posle ovog fajla.
let mec3 = null; // { kljuc, prikaz, gasi } dok teren postoji; prikaz je null dok se pravi
let mecNeMoze = false;
const zivMec = () => tab === 'nivo' && !mecNeMoze && !mirno && 'DecompressionStream' in window && !navigator.connection?.saveData;

function ugasiMec() {
  if (!mec3) return;
  const m = mec3;
  mec3 = null;
  clearTimeout(m.gasi);
  m.prikaz?.ugasi();
  $('teren3d').querySelector('canvas')?.remove();
  $('teren3d').classList.remove('gotov');
  $('mec-dugme').hidden = true;
}
/** Zove se pri svakom crtanju: teren živi dok je strana Meč otvorena, a kad odeš sa nje čeka još malo, ako se odmah vratiš. */
function osveziMec() {
  const zivo = zivMec();
  if (zivo) $('tabla').dataset.zivo = ''; else delete $('tabla').dataset.zivo;
  if (!zivo) {
    if (mec3 && !mec3.gasi) { mec3.prikaz?.vidi(false); mec3.gasi = setTimeout(ugasiMec, 20000); }
    return;
  }
  const rv = protivnik();
  const izgled = izgledLika();
  const stadion = { ...stadionZaScenu(), puno: Math.max(0.12, publikaPuna(S, danasKljuc())) };
  const kljuc = JSON.stringify([izgled, stadion, rv.odelo, auraSada()]);
  const slika = $('teren3d').querySelector('img');
  const src = `lik3d/stadioni/${stadionSada()}-duel.webp`;
  if (slika.getAttribute('src') !== src) slika.src = src;
  if (mec3?.kljuc === kljuc) {
    clearTimeout(mec3.gasi);
    mec3.gasi = 0;
    mec3.prikaz?.vidi(true);
    mec3.prikaz?.raspolozenje(raspolozenjeStarog(S.mec));
    return;
  }
  if (mec3?.prikaz?.igra) return; // presvlačenje usred poena sačeka sledeće crtanje
  ugasiMec();
  napraviMec({ kljuc, prikaz: null, gasi: 0 }, { ...izgled, aura: auraSada(), stadion, protiv: rv.odelo, slika, raspolozenje: raspolozenjeStarog(S.mec) });
}
async function napraviMec(ovaj, postavke) {
  mec3 = ovaj;
  const el = $('teren3d');
  const slikaZa = async (kamera) => { const i = el.querySelector('.mec-drugi'); i.src = `lik3d/stadioni/${stadionSada()}-${kamera}.webp`; await i.decode(); return i; };
  try {
    await new Promise((r) => { requestAnimationFrame(() => { setTimeout(r, 60); }); }); // prvo strana, pa 3D
    const { mec3d } = await import('./lik3d/mec3d.js');
    if (mec3 !== ovaj) return;
    const platno = document.createElement('canvas');
    el.append(platno);
    platno.addEventListener('webglcontextlost', () => { if (mec3 === ovaj) { ugasiMec(); if (tab === 'nivo' && !document.hidden) osveziMec(); } });
    const p = await mec3d(platno, { ...postavke, dpr: Math.min(2, devicePixelRatio || 1), slikaZa, zvuk: (sta) => { if (sta === 'udarac' && tab === 'nivo' && vidiTeren && ovaj.prikaz?.igra) pusti('pok'); } });
    if (mec3 !== ovaj) return p?.ugasi();
    ovaj.prikaz = p;
    p.vidi(tab === 'nivo');
    el.classList.add('gotov');
    setTimeout(igrajPoen, 1500); // prvo istrče na teren
  } catch (g) {
    console.warn('živ teren nije napravljen', g);
    if (mec3 !== ovaj) return;
    mecNeMoze = true;
    ugasiMec();
    crtaj();
  }
}
/** Poen na živom terenu: razmena, natpis kad loptica padne, i jastrebovo oko kad te poen izvede u vođstvo. */
async function poenMeca(ko, trazi) {
  const p = mec3.prikaz;
  await p.poen(ko, { pao: () => { natpis(ko, `<b>Poen</b><span>${ko === 'ti' ? `${ik('lopta', 'mala')}Ti` : 'Stari ja'}</span>`); pusti('poen'); } });
  $('mec-dugme').hidden = false;
  if (trazi && mec3?.prikaz === p && tab === 'nivo') await okoMeca(p, true);
}
async function okoMeca(p, izazovStarog) {
  const t = $('tabla');
  t.dataset.oko = '';
  if (izazovStarog) natpis('sredina', '<b>Izazov</b><span>Stari ja</span>');
  let e = null;
  await p.oko(() => {
    e = document.createElement('div');
    e.className = 'presuda';
    e.setAttribute('aria-hidden', 'true');
    e.innerHTML = '<span>Jastrebovo oko</span><b>In</b>';
    t.append(e);
    e.animate([{ clipPath: 'inset(0 50% round 10px)', transform: 'scale(.92)' }, { clipPath: 'inset(0 0% round 10px)', transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    pusti('poen');
    haptika();
  });
  e?.remove();
  delete t.dataset.oko;
}
/** Dodir na teren: usporeni snimak poslednjeg poena, a ako ga još nije bilo, kratka razmena. */
async function dodirMeca() {
  const p = mec3?.prikaz;
  if (!p) return;
  if ('snimak' in $('teren3d').dataset) return p.prekiniSnimak();
  if (p.igra || igraSe) return;
  igraSe = true;
  if (p.odigran) {
    $('teren3d').dataset.snimak = '';
    await p.snimak();
    delete $('teren3d').dataset.snimak;
  } else {
    await p.poen(S.mec.ti >= S.mec.pro ? 'ti' : 'pro');
    $('mec-dugme').hidden = false;
  }
  igraSe = false;
  igrajPoen();
}
