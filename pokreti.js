'use strict';
// Kako se strana menja. Posle svakog dodira menja se samo ono što je stvarno drugačije, a ostali elementi ostaju isti:
// zato pločica stigne da se napuni, kartica da promeni boju, a traka da poraste, i dodir ne košta crtanje cele strane.
const kljucCvora = (n) => (n.nodeType !== 1 ? `#${n.nodeType}` : `${n.nodeName}|${n.id || n.dataset.id || n.dataset.deo || n.dataset.dan || n.classList[0] || ''}`);
const ROLA = '.karta-mera b, .tv-poen b, .niz b, .tv td:not(.tv-poen)'; // brojevi koji se zavrte kad se promene
function rolaj(el, smer) {
  el.animate?.([{ transform: `translateY(${smer * 70}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.34, 1.45, .5, 1)' });
}
function uskladiAtribute(m, y) {
  if (m.nodeName === 'CANVAS') return; // veličina platna je njegova slika: menjanje bi je obrisalo
  for (const { name, value } of [...y.attributes]) if (m.getAttribute(name) !== value) m.setAttribute(name, value);
  for (const { name } of [...m.attributes]) {
    if (y.hasAttribute(name) || (name === 'open' && m.nodeName === 'DETAILS') || (m.nodeName === 'IMG' && (name === 'src' || name === 'hidden'))) continue; // razvijen deo ostaje razvijen, a slika iz telefona na mestu
    m.removeAttribute(name);
  }
}
function uskladi(a, b) {
  let x = a.firstChild;
  for (const y of [...b.childNodes]) {
    const k = kljucCvora(y);
    let m = x;
    while (m && kljucCvora(m) !== k) m = m.nextSibling;
    if (!m) {
      const n = a.insertBefore(document.importNode(y, true), x);
      if (!mirno && n.nodeType === 1 && n.matches('li, .pauza-traka, .veza, .vest-dana, .paket-poziv')) n.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.16, 1, .3, 1)' });
      continue;
    }
    if (m === x) x = x.nextSibling; else a.insertBefore(m, x);
    if (m.isEqualNode(y)) continue;
    if (m.nodeType !== 1) {
      const pre = m.data;
      m.data = y.data;
      if (!mirno && a.nodeType === 1 && a.matches(ROLA)) rolaj(a, parseFloat(y.data) < parseFloat(pre) ? -1 : 1);
      continue;
    }
    uskladiAtribute(m, y);
    uskladi(m, y);
  }
  while (x) { const s = x.nextSibling; x.remove(); x = s; }
}
/** Dovede `el` do sadržaja `html` bez pravljenja iznova. Polja dobiju vrednost iz html-a, kao da su nova. */
function obnovi(el, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  const pre = new Set([...el.querySelectorAll('.karta.osvojena')].map((k) => k.dataset.deo));
  uskladi(el, t.content);
  for (const p of el.querySelectorAll('input, textarea')) if (p.type === 'checkbox' || p.type === 'radio') p.checked = p.defaultChecked; else if (p.type !== 'file' && p.value !== p.defaultValue) p.value = p.defaultValue;
  if (!mirno) for (const k of el.querySelectorAll('.karta.osvojena')) if (!pre.has(k.dataset.deo)) { k.classList.add('sjaji'); setTimeout(() => k.classList.remove('sjaji'), 1300); }
}

// List koji se zatvara prvo sklizne dole. Pravi prozor se zatvori odmah (ostatak koda računa na to), a dole klizi njegova slika.
{
  const p = document.getElementById('prozor');
  const zatvori = HTMLDialogElement.prototype.close;
  p.close = function (v) {
    const list = p.open && !mirno && !p.dataset.spusten && typeof p.showPopover === 'function' && !/igra|ceremonija|bos-scena|dodela|paket/.test(p.className);
    if (list) {
      const d = p.cloneNode(true);
      d.removeAttribute('open');
      d.setAttribute('popover', 'manual');
      d.setAttribute('aria-hidden', 'true');
      d.inert = true;
      d.classList.add('duh');
      d.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
      vezba3d?.slikaj(d.querySelector('.vezba-platno')); // platno se ne kopira samo, pa bi lik nestao pre nego što list ode
      const skrol = p.scrollTop;
      document.body.append(d);
      d.showPopover();
      d.scrollTop = skrol;
      d.animate([{ transform: 'none' }, { transform: 'translateY(104%)' }], { duration: 270, easing: 'cubic-bezier(.4, 0, .9, .55)', fill: 'forwards' }).onfinish = () => d.remove();
    }
    delete p.dataset.spusten;
    zatvori.call(p, v);
  };
}

// ---------- tvoja godina: red po mesecu, kvadratić po danu ----------
function deoGodine() {
  const danas = danasKljuc();
  const gemova = Object.keys(S.gemovi || {}).length;
  return `<section class="deo godina"><h2>Tvoja godina <small>${gemova} ${mnozina(gemova, 'gem', 'gema', 'gemova')}</small></h2>
    <canvas id="godina" role="img" aria-label="Osvojenih gemova: ${gemova}, najduži niz ${najduziNiz()}. Svaki kvadratić je jedan dan."></canvas>
    <p class="sivo godina-kljuc"><i style="opacity:.3"></i>nešto urađeno<i></i>osvojen gem<i class="sad"></i>danas, ${kratko(danas)}</p></section>`;
}
let gledaGodinu = null;
function pokreniGodinu() {
  gledaGodinu?.disconnect();
  const c = $('godina');
  if (!c) return;
  let crtana = false;
  const slika = (u) => { // u 0–1: kvadratići se pale od prvog dana ka današnjem
    const w = c.clientWidth;
    if (!w) return;
    const danas = danasKljuc();
    const [g0, m0] = (S.pocetak || danas).split('-').map(Number);
    const [g1, m1] = danas.split('-').map(Number);
    const od = Math.max(g0 * 12 + m0 - 1, g1 * 12 + m1 - 12);
    const k = (w - 32) / 31;
    const red = k + 4;
    const dpr = Math.min(3, devicePixelRatio || 1);
    c.style.height = `${Math.ceil(red * 12)}px`;
    c.width = Math.round(w * dpr);
    c.height = Math.round(red * 12 * dpr);
    const x = c.getContext('2d');
    x.scale(dpr, dpr);
    const st = getComputedStyle(document.documentElement);
    const kreda = st.getPropertyValue('--kreda').trim();
    const lopta = st.getPropertyValue('--loptica').trim();
    const tih = st.getPropertyValue('--tekst2').trim();
    x.font = `700 11.5px ${st.getPropertyValue('--naslovi')}`;
    x.textBaseline = 'middle';
    let n = 0;
    const dana = Math.max(1, razmakDana(S.pocetak || danas, danas));
    for (let r = 0; r < 12; r++) {
      const g = Math.floor((od + r) / 12);
      const m = ((od + r) % 12) + 1;
      x.globalAlpha = g * 12 + m - 1 === g1 * 12 + m1 - 1 ? 1 : 0.8;
      x.fillStyle = g * 12 + m - 1 === g1 * 12 + m1 - 1 ? kreda : tih;
      x.fillText(MESECI[m - 1].slice(0, 3), 0, r * red + k / 2 + 0.5);
      const kraj = new Date(g, m, 0).getDate();
      for (let d = 1; d <= kraj; d++) {
        const dan = `${g}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const X = 32 + (d - 1) * k;
        const Y = r * red;
        const pun = S.gemovi?.[dan] ? 1 : Math.min(3, Math.ceil(Object.keys(S.done[dan] || {}).length / 3)) * 0.15;
        const ide = pun ? Math.min(1, Math.max(0, (u * 1.35 - (n++ / dana)) / 0.35)) : 0;
        x.globalAlpha = 0.07 + (pun - 0.07) * (pun ? ide : 0);
        x.fillStyle = kreda;
        const s = (k - 1.8) * (1 + (pun && ide < 1 ? 0.5 * Math.sin(ide * Math.PI) : 0));
        const p = (k - 1.8 - s) / 2;
        x.beginPath();
        x.roundRect(X + p, Y + p, s, s, 2.2);
        x.fill();
        if (dan === danas) { x.globalAlpha = 1; x.strokeStyle = lopta; x.lineWidth = 1.8; x.beginPath(); x.roundRect(X - 0.6, Y - 0.6, k - 0.6, k - 0.6, 2.6); x.stroke(); }
      }
    }
  };
  slika(mirno ? 1 : 0);
  if (mirno) return;
  gledaGodinu = new IntersectionObserver(([z]) => {
    if (!z.isIntersecting || crtana) return;
    crtana = true;
    const t0 = performance.now();
    const korak = (t) => { if (!c.isConnected) return; const u = Math.min(1, (t - t0) / 1100); slika(u); if (u < 1) requestAnimationFrame(korak); };
    requestAnimationFrame(korak);
  }, { threshold: 0.35 });
  gledaGodinu.observe(c);
}
