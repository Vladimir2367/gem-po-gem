'use strict';
// Barkod sa slike (EAN-13, EAN-8 i UPC-A, koji je EAN-13 sa nulom napred), na telefonu i bez biblioteka.
// Slika nikud ne ide; Open Food Facts dobija samo broj. Ulaz je osvetljenje piksela (0–255) red po red.
// Prolazi se kroz više vodoravnih i uspravnih linija (barkod može biti i okrenut), svaka linija se deli na
// trake i razmake (prag po Otsu-u), a cifra je najbliži šablon širina; broj važi tek kad se slaže kontrolna cifra.

const BARKOD = (() => {
  const L = [[3, 2, 1, 1], [2, 2, 2, 1], [2, 1, 2, 2], [1, 4, 1, 1], [1, 1, 3, 2], [1, 2, 3, 1], [1, 1, 1, 4], [1, 3, 1, 2], [1, 2, 1, 3], [3, 1, 1, 2]];
  const G = L.map((p) => [...p].reverse());
  const PRVA = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

  // četiri širine → cifra: najbliži šablon kad se širine svedu na 7 modula
  const cifra = (w, saG) => {
    const s = w[0] + w[1] + w[2] + w[3];
    let naj = null;
    for (const [tabela, vrsta] of saG ? [[L, 'L'], [G, 'G']] : [[L, 'L']]) {
      tabela.forEach((p, d) => {
        const g = p.reduce((a, x, i) => a + (x - (w[i] * 7) / s) ** 2, 0);
        if (!naj || g < naj.g) naj = { d, vrsta, g };
      });
    }
    return naj.g < 1.4 ? naj : null;
  };
  const kontrola = (c) => {
    let z = 0;
    for (let i = 0; i < c.length - 1; i++) z += c[i] * ((c.length - 1 - i) % 2 ? 3 : 1);
    return (10 - (z % 10)) % 10 === c[c.length - 1];
  };
  // r: širine naizmenično, r[p] je prva traka početnog čuvara
  const odTrake = (r, p) => {
    for (const [n, pola, moduli] of [[59, 6, 95], [43, 4, 67]]) {
      if (p + n > r.length) continue;
      const deo = r.slice(p, p + n);
      const modul = deo.reduce((a, x) => a + x, 0) / moduli;
      const jedan = (od, k) => deo.slice(od, od + k).every((x) => Math.abs(x / modul - 1) < 0.75);
      const sred = 3 + 4 * pola;
      if (!jedan(0, 3) || !jedan(sred, 5) || !jedan(n - 3, 3)) continue;
      const c = [];
      let parnost = '';
      let dobro = true;
      for (let k = 0; k < 2 * pola && dobro; k++) {
        const od = k < pola ? 3 + 4 * k : sred + 5 + 4 * (k - pola);
        const x = cifra(deo.slice(od, od + 4), n === 59 && k < pola);
        if (!x) dobro = false;
        else { c.push(x.d); if (k < pola) parnost += x.vrsta; }
      }
      if (!dobro) continue;
      if (n === 59) {
        const prva = PRVA.indexOf(parnost);
        if (prva < 0) continue;
        c.unshift(prva);
      }
      if (kontrola(c)) return c.join('');
    }
    return null;
  };
  // prag po Otsu-u: deli osvetljenje linije na tamno i svetlo tako da se dve grupe najviše razlikuju
  const prag = (lin) => {
    const h = new Array(64).fill(0);
    for (const v of lin) h[Math.min(63, v >> 2)]++;
    let ukupno = 0;
    h.forEach((x, i) => { ukupno += x * i; });
    let [w0, z0, naj, t] = [0, 0, -1, 32];
    for (let i = 0; i < 64; i++) {
      w0 += h[i];
      if (!w0 || w0 === lin.length) continue;
      z0 += h[i] * i;
      const w1 = lin.length - w0;
      const raz = w0 * w1 * (z0 / w0 - (ukupno - z0) / w1) ** 2;
      if (raz > naj) { naj = raz; t = i; }
    }
    return t * 4 + 2;
  };
  const izLinije = (lin) => {
    let min = 255;
    let max = 0;
    for (const v of lin) { if (v < min) min = v; if (v > max) max = v; }
    if (max - min < 40) return null; // bez kontrasta nema barkoda
    const t = prag(lin);
    const sirine = [];
    const tamne = [];
    for (let i = 0; i < lin.length; i++) {
      const tamno = lin[i] < t;
      if (i && tamno === tamne[tamne.length - 1]) sirine[sirine.length - 1]++;
      else { sirine.push(1); tamne.push(tamno); }
    }
    for (const [r, boje] of [[sirine, tamne], [[...sirine].reverse(), [...tamne].reverse()]]) {
      for (let p = 0; p < r.length; p++) if (boje[p]) { const kod = odTrake(r, p); if (kod) return kod; }
    }
    return null;
  };
  // lum: osvetljenje (Uint8ClampedArray ili običan niz) sirina × visina; vraća broj sa barkoda ili null
  const citaj = (lum, sirina, visina, linija = 28) => {
    const glasovi = new Map();
    const glas = (kod) => kod && glasovi.set(kod, (glasovi.get(kod) || 0) + 1);
    for (let k = 1; k < linija; k++) {
      const y = Math.round((visina * k) / linija);
      glas(izLinije(Array.from(lum.slice(y * sirina, (y + 1) * sirina))));
      const x = Math.round((sirina * k) / linija);
      const kol = new Array(visina);
      for (let i = 0; i < visina; i++) kol[i] = lum[i * sirina + x];
      glas(izLinije(kol));
      for (const [kod, n] of glasovi) if (n >= 3) return kod;
    }
    return [...glasovi].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  };
  // za probu: moduli (1 traka, 0 razmak) za dati broj, sa tihom zonom od 9 modula sa obe strane
  const moduli = (kod) => {
    const c = [...kod].map(Number);
    const sablon = (w, prvoTamno) => w.flatMap((x, i) => new Array(x).fill(i % 2 === 0 ? +prvoTamno : +!prvoTamno));
    const tiho = new Array(9).fill(0);
    if (c.length === 13) {
      const par = PRVA[c[0]];
      return [...tiho, 1, 0, 1, ...c.slice(1, 7).flatMap((d, i) => sablon(par[i] === 'L' ? L[d] : G[d], false)), 0, 1, 0, 1, 0,
        ...c.slice(7).flatMap((d) => sablon(L[d], true)), 1, 0, 1, ...tiho];
    }
    return [...tiho, 1, 0, 1, ...c.slice(0, 4).flatMap((d) => sablon(L[d], false)), 0, 1, 0, 1, 0, ...c.slice(4).flatMap((d) => sablon(L[d], true)), 1, 0, 1, ...tiho];
  };
  return { citaj, moduli };
})();

if (typeof module !== 'undefined') module.exports = BARKOD;
