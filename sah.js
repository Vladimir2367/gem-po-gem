'use strict';
// Šah protiv Starog ja: pravila, motor i ekran u jednom fajlu.
// Pravila i motor ne diraju DOM, pa isti fajl učitavaju i radnik (sah-radnik.js) i node (test-sah.js).
// Sve je u jednoj funkciji, da imena ne udare u imena iz index.html; napolje ide samo Sah.
(function (koren) {

// ---------- tabla i potezi ----------
// Polja su 0x88: polje = red * 16 + kolona, red 0 je osmi red (a8 = 0, h1 = 119); (polje & 0x88) znači van table.
// Figura = tip | boja: pešak 1, skakač 2, lovac 3, top 4, dama 5, kralj 6; crne imaju još 8.
const PE = 1, SK = 2, LO = 3, TO = 4, DA = 5, KR = 6, CRNA = 8;
const POCETAK = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const SKOK = [-33, -31, -18, -14, 14, 18, 31, 33];
const OKO = [-17, -16, -15, -1, 1, 15, 16, 17];
const KOSO = [-17, -15, 15, 17];
const PRAVO = [-16, -1, 1, 16];
const SLOVA = ['', '', 'S', 'L', 'T', 'D', 'K']; // SAN na srpskom: skakač, lovac, top, dama, kralj; pešak bez slova
const FEN_ZNAK = ' pnbrqk';
const UCI_ZNAK = ' pnbrqk';
// Potez je broj: od | na << 7 | u šta se pešak pretvara << 14 | oznake.
const DUPLI = 1 << 17, EN_PASAN = 1 << 18, ROKADA = 1 << 19, UZIMA = 1 << 20;
const imePolja = (p) => 'abcdefgh'[p & 7] + (8 - (p >> 4));
const poljeIzImena = (t) => (8 - (t.charCodeAt(1) - 48)) * 16 + (t.charCodeAt(0) - 97);
const daljina = (a, b) => Math.max(Math.abs((a >> 4) - (b >> 4)), Math.abs((a & 7) - (b & 7)));
const sada = typeof performance !== 'undefined' ? () => performance.now() : () => Date.now();

// Ključ položaja (Zobrist) u dve 32-bitne polovine; seme je stalno, pa su ključevi isti u radniku i na strani.
let seme = 0x2545f491;
const sledeci32 = () => { seme ^= seme << 13; seme ^= seme >>> 17; seme ^= seme << 5; return seme | 0; };
const niz32 = (n) => { const a = new Int32Array(n); for (let i = 0; i < n; i++) a[i] = sledeci32(); return a; };
const ZL = niz32(16 * 128), ZH = niz32(16 * 128), ZRL = niz32(16), ZRH = niz32(16), ZEL = niz32(8), ZEH = niz32(8);
const ZSL = sledeci32(), ZSH = sledeci32();
// prava na rokadu: 1 beli kratka, 2 beli duga, 4 crni kratka, 8 crni duga; potez sa ovih polja ih skida
const ROK_MASKA = new Uint8Array(128).fill(15);
ROK_MASKA[0x74] = 12; ROK_MASKA[0x77] = 14; ROK_MASKA[0x70] = 13;
ROK_MASKA[0x04] = 3; ROK_MASKA[0x07] = 11; ROK_MASKA[0x00] = 7;

// ---------- ocena ----------
// Vrednosti polja su izračunate iz nekoliko pravila (centar, napredovanje, zaklon kralja), ne prepisane iz tabela.
const VR_MG = [0, 85, 330, 345, 480, 990, 0];
const VR_EG = [0, 105, 305, 330, 540, 980, 0];
const VR_SEE = [0, 100, 320, 330, 500, 950, 20000];
const FAZA = [0, 0, 1, 1, 2, 4, 0]; // 24 = sve figure na tabli (otvaranje), 0 = samo pešaci (kraj)
const PST_MG = new Int16Array(16 * 128), PST_EG = new Int16Array(16 * 128);
(function () {
  for (let p = 0; p < 128; p++) {
    if (p & 0x88) continue;
    const r = 7 - (p >> 4), k = p & 7; // r: 0 je prvi red iz ugla belog
    const centar = 7 - Math.abs(k - 3.5) - Math.abs(r - 3.5); // 0 u uglu, 6 u sredini
    const ivica = k === 0 || k === 7;
    const sredina = k === 3 || k === 4;
    const v = [
      null,
      [[0, 0, 2, 6, 14, 26, 44, 0][r] + (sredina ? [0, -8, 2, 14, 12, 6, 0, 0][r] : 0) - (ivica ? 4 : 0), [0, 0, 4, 8, 14, 22, 32, 0][r]],
      [Math.round(6 * centar - 21) + (r >= 3 && r <= 5 ? 5 : 0), Math.round(5 * centar - 16)],
      [Math.round(3 * centar - 8) + (k === r || k === 7 - r ? 6 : 0) - (r === 0 ? 8 : 0), Math.round(3 * centar - 8)],
      [(r === 6 ? 16 : 0) + (sredina ? 5 : 0) - (ivica ? 3 : 0), r === 6 ? 10 : 0],
      [Math.round(1.5 * centar - 4.5) - (r === 0 ? 2 : 0), Math.round(4 * centar - 11)],
      [r === 0 ? [8, 18, 12, -4, -4, 2, 20, 10][k] : [-10, -24, -34, -44, -52, -58, -62][r - 1], Math.round(7 * centar - 22)],
    ];
    for (let t = 1; t <= 6; t++) {
      PST_MG[t * 128 + p] = VR_MG[t] + v[t][0];
      PST_EG[t * 128 + p] = VR_EG[t] + v[t][1];
      PST_MG[(t | CRNA) * 128 + (p ^ 0x70)] = -(VR_MG[t] + v[t][0]); // crna figura: isto polje u ogledalu, suprotan znak
      PST_EG[(t | CRNA) * 128 + (p ^ 0x70)] = -(VR_EG[t] + v[t][1]);
    }
  }
})();
const SLOB_MG = [0, 4, 8, 14, 26, 44, 68, 0], SLOB_EG = [0, 12, 18, 32, 56, 94, 148, 0]; // slobodan pešak po redu (iz ugla vlasnika)
// pomoćni nizovi za ocenu (kolona + 1, da susedi ivičnih kolona postoje)
const KOL = [new Int8Array(10), new Int8Array(10)], NAJ = [new Int8Array(10), new Int8Array(10)];
const PESACI = new Int32Array(32), TOPOVI = new Int32Array(32);

// ---------- položaj ----------
const ISTORIJA = 6000;
class Poz {
  constructor(fen = POCETAK) {
    this.b = new Int8Array(128);
    this.kr = new Int32Array(2);
    this.fz = new Int8Array(2); // faza po strani (figure bez pešaka)
    this.uPotez = new Int32Array(ISTORIJA); this.uHvat = new Int8Array(ISTORIJA); this.uRok = new Int8Array(ISTORIJA);
    this.uEp = new Int16Array(ISTORIJA); this.uPolu = new Int16Array(ISTORIJA); this.uLo = new Int32Array(ISTORIJA);
    this.uHi = new Int32Array(ISTORIJA); this.uMg = new Int32Array(ISTORIJA); this.uEg = new Int32Array(ISTORIJA);
    this.postavi(fen);
  }

  postavi(fen) {
    const d = String(fen).trim().split(/\s+/);
    const redovi = (d[0] || '').split('/');
    if (redovi.length !== 8) throw new Error('Neispravan FEN');
    const b = this.b;
    b.fill(0);
    const kraljevi = [0, 0];
    for (let r = 0; r < 8; r++) {
      let k = 0;
      for (const z of redovi[r]) {
        if (z >= '1' && z <= '8') { k += +z; continue; }
        const t = FEN_ZNAK.indexOf(z.toLowerCase());
        if (t < 1 || k > 7) throw new Error('Neispravan FEN');
        const c = z === z.toLowerCase() ? 1 : 0;
        if (t === PE && (r === 0 || r === 7)) throw new Error('Pešak na prvom ili poslednjem redu');
        if (t === KR) { kraljevi[c]++; this.kr[c] = r * 16 + k; }
        b[r * 16 + k] = t | (c << 3);
        k++;
      }
      if (k !== 8) throw new Error('Neispravan FEN');
    }
    if (kraljevi[0] !== 1 || kraljevi[1] !== 1) throw new Error('Svaka strana mora imati jednog kralja');
    if (d[1] && d[1] !== 'w' && d[1] !== 'b') throw new Error('Neispravan FEN');
    this.strana = d[1] === 'b' ? 1 : 0;
    // rokada važi samo ako su kralj i top na svojim poljima
    let rok = 0;
    const pr = d[2] || '-';
    if (!/^(-|K?Q?k?q?)$/.test(pr)) throw new Error('Neispravan FEN');
    if (pr.includes('K') && b[0x74] === KR && b[0x77] === TO) rok |= 1;
    if (pr.includes('Q') && b[0x74] === KR && b[0x70] === TO) rok |= 2;
    if (pr.includes('k') && b[0x04] === (KR | CRNA) && b[0x07] === (TO | CRNA)) rok |= 4;
    if (pr.includes('q') && b[0x04] === (KR | CRNA) && b[0x00] === (TO | CRNA)) rok |= 8;
    this.rok = rok;
    this.ep = -1;
    if (d[3] && d[3] !== '-') {
      if (!/^[a-h][36]$/.test(d[3])) throw new Error('Neispravan FEN');
      const e = poljeIzImena(d[3]);
      const pesak = e + (this.strana ? -16 : 16), ruka = this.strana ? PE : PE | CRNA;
      if ((e >> 4) === (this.strana ? 5 : 2) && b[pesak] === ruka && !b[e]) this.ep = this.mozeEp(e) ? e : -1;
    }
    this.polu = Math.max(0, parseInt(d[4], 10) || 0);
    this.potez = Math.max(1, parseInt(d[5], 10) || 1);
    this.n = 0;
    this.fz[0] = 0; this.fz[1] = 0;
    let mg = 0, eg = 0, lo = 0, hi = 0;
    for (let p = 0; p < 120; p++) {
      if (p & 0x88) { p += 7; continue; }
      const f = b[p];
      if (!f) continue;
      mg += PST_MG[f * 128 + p]; eg += PST_EG[f * 128 + p];
      lo ^= ZL[f * 128 + p]; hi ^= ZH[f * 128 + p];
      this.fz[f >> 3] += FAZA[f & 7];
    }
    lo ^= ZRL[rok]; hi ^= ZRH[rok];
    if (this.ep >= 0) { lo ^= ZEL[this.ep & 7]; hi ^= ZEH[this.ep & 7]; }
    if (this.strana) { lo ^= ZSL; hi ^= ZSH; }
    this.mg = mg; this.eg = eg; this.hLo = lo; this.hHi = hi;
    if (this.napadnuto(this.kr[this.strana ^ 1], this.strana)) throw new Error('Strana koja nije na potezu je u šahu');
  }

  // en passant se pamti samo kad neko stvarno može da uzme, da isti položaj uvek ima isti ključ
  mozeEp(e) {
    const ruka = this.strana ? PE | CRNA : PE, red = e + (this.strana ? -16 : 16);
    return (!((red - 1) & 0x88) && this.b[red - 1] === ruka) || (!((red + 1) & 0x88) && this.b[red + 1] === ruka);
  }

  fen() {
    let s = '';
    for (let r = 0; r < 8; r++) {
      let prazno = 0;
      for (let k = 0; k < 8; k++) {
        const f = this.b[r * 16 + k];
        if (!f) { prazno++; continue; }
        if (prazno) { s += prazno; prazno = 0; }
        const z = FEN_ZNAK[f & 7];
        s += f & CRNA ? z : z.toUpperCase();
      }
      if (prazno) s += prazno;
      if (r < 7) s += '/';
    }
    const rok = (this.rok & 1 ? 'K' : '') + (this.rok & 2 ? 'Q' : '') + (this.rok & 4 ? 'k' : '') + (this.rok & 8 ? 'q' : '');
    return `${s} ${this.strana ? 'b' : 'w'} ${rok || '-'} ${this.ep >= 0 ? imePolja(this.ep) : '-'} ${this.polu} ${this.potez}`;
  }

  // da li boja c (0 beli, 1 crni) napada polje p
  napadnuto(p, c) {
    const b = this.b, boja = c << 3;
    let q;
    if (c === 0) {
      q = p + 15; if (!(q & 0x88) && b[q] === PE) return true;
      q = p + 17; if (!(q & 0x88) && b[q] === PE) return true;
    } else {
      q = p - 15; if (!(q & 0x88) && b[q] === (PE | CRNA)) return true;
      q = p - 17; if (!(q & 0x88) && b[q] === (PE | CRNA)) return true;
    }
    const sk = SK | boja, kr = KR | boja;
    for (let i = 0; i < 8; i++) {
      q = p + SKOK[i]; if (!(q & 0x88) && b[q] === sk) return true;
      q = p + OKO[i]; if (!(q & 0x88) && b[q] === kr) return true;
    }
    const lo = LO | boja, to = TO | boja, da = DA | boja;
    for (let i = 0; i < 4; i++) {
      let d = KOSO[i];
      for (q = p + d; !(q & 0x88); q += d) { const v = b[q]; if (v) { if (v === lo || v === da) return true; break; } }
      d = PRAVO[i];
      for (q = p + d; !(q & 0x88); q += d) { const v = b[q]; if (v) { if (v === to || v === da) return true; break; } }
    }
    return false;
  }

  uSahu() { return this.napadnuto(this.kr[this.strana], this.strana ^ 1); }

  // pseudo-legalni potezi (kralj još može ostati u šahu; igraj to proverava); samoUzimanja za mirnu pretragu
  generisi(lista, k, samoUzimanja) {
    const b = this.b, s = this.strana, boja = s << 3;
    for (let p = 0; p < 120; p++) {
      if (p & 0x88) { p += 7; continue; }
      const f = b[p];
      if (!f || (f & CRNA) !== boja) continue;
      const t = f & 7;
      if (t === PE) {
        const smer = s ? 16 : -16, n1 = p + smer;
        const kraj = (n1 >> 4) === (s ? 7 : 0);
        if (!b[n1]) {
          if (kraj) k = this.pretvaranja(lista, k, p, n1, 0);
          else if (!samoUzimanja) {
            lista[k++] = p | (n1 << 7);
            if ((p >> 4) === (s ? 1 : 6) && !b[n1 + smer]) lista[k++] = p | ((n1 + smer) << 7) | DUPLI;
          }
        }
        for (let c = n1 - 1; c <= n1 + 1; c += 2) {
          if (c & 0x88) continue;
          const v = b[c];
          if (v) { if ((v & CRNA) !== boja) { if (kraj) k = this.pretvaranja(lista, k, p, c, UZIMA); else lista[k++] = p | (c << 7) | UZIMA; } }
          else if (c === this.ep) lista[k++] = p | (c << 7) | EN_PASAN | UZIMA;
        }
      } else if (t === SK || t === KR) {
        const sk = t === SK ? SKOK : OKO;
        for (let i = 0; i < 8; i++) {
          const c = p + sk[i];
          if (c & 0x88) continue;
          const v = b[c];
          if (!v) { if (!samoUzimanja) lista[k++] = p | (c << 7); }
          else if ((v & CRNA) !== boja) lista[k++] = p | (c << 7) | UZIMA;
        }
      } else {
        const smerovi = t === LO ? KOSO : t === TO ? PRAVO : OKO;
        for (let i = 0; i < smerovi.length; i++) {
          const d = smerovi[i];
          for (let c = p + d; !(c & 0x88); c += d) {
            const v = b[c];
            if (!v) { if (!samoUzimanja) lista[k++] = p | (c << 7); continue; }
            if ((v & CRNA) !== boja) lista[k++] = p | (c << 7) | UZIMA;
            break;
          }
        }
      }
    }
    // rokada: kralj nije u šahu i ne prelazi preko napadnutog polja
    if (!samoUzimanja && this.rok) {
      const r = this.rok, e = s ? 0x04 : 0x74, o = s ^ 1;
      if ((r & (s ? 4 : 1)) && !b[e + 1] && !b[e + 2] && !this.napadnuto(e, o) && !this.napadnuto(e + 1, o) && !this.napadnuto(e + 2, o)) lista[k++] = e | ((e + 2) << 7) | ROKADA;
      if ((r & (s ? 8 : 2)) && !b[e - 1] && !b[e - 2] && !b[e - 3] && !this.napadnuto(e, o) && !this.napadnuto(e - 1, o) && !this.napadnuto(e - 2, o)) lista[k++] = e | ((e - 2) << 7) | ROKADA;
    }
    return k;
  }

  pretvaranja(lista, k, p, c, oznaka) {
    for (let t = DA; t >= SK; t--) lista[k++] = p | (c << 7) | (t << 14) | oznaka;
    return k;
  }

  // odigra potez; ako bi sopstveni kralj ostao u šahu, vrati ga i javi false
  igraj(m) {
    const b = this.b, n = this.n, s = this.strana;
    const o = m & 127, c = (m >> 7) & 127, f = b[o];
    let lo = this.hLo, hi = this.hHi, mg = this.mg, eg = this.eg;
    this.uPotez[n] = m; this.uRok[n] = this.rok; this.uEp[n] = this.ep; this.uPolu[n] = this.polu;
    this.uLo[n] = lo; this.uHi[n] = hi; this.uMg[n] = mg; this.uEg[n] = eg;
    if (this.ep >= 0) { lo ^= ZEL[this.ep & 7]; hi ^= ZEH[this.ep & 7]; }
    let hvat = 0;
    if (m & EN_PASAN) {
      const q = c + (s ? -16 : 16);
      hvat = b[q]; b[q] = 0;
      lo ^= ZL[hvat * 128 + q]; hi ^= ZH[hvat * 128 + q]; mg -= PST_MG[hvat * 128 + q]; eg -= PST_EG[hvat * 128 + q];
    } else if (b[c]) {
      hvat = b[c];
      lo ^= ZL[hvat * 128 + c]; hi ^= ZH[hvat * 128 + c]; mg -= PST_MG[hvat * 128 + c]; eg -= PST_EG[hvat * 128 + c];
      this.fz[s ^ 1] -= FAZA[hvat & 7];
    }
    this.uHvat[n] = hvat;
    b[o] = 0;
    lo ^= ZL[f * 128 + o]; hi ^= ZH[f * 128 + o]; mg -= PST_MG[f * 128 + o]; eg -= PST_EG[f * 128 + o];
    const pr = (m >> 14) & 7;
    let nf = f;
    if (pr) { nf = pr | (s << 3); this.fz[s] += FAZA[pr]; }
    b[c] = nf;
    lo ^= ZL[nf * 128 + c]; hi ^= ZH[nf * 128 + c]; mg += PST_MG[nf * 128 + c]; eg += PST_EG[nf * 128 + c];
    if ((f & 7) === KR) {
      this.kr[s] = c;
      if (m & ROKADA) {
        const ro = c > o ? o + 3 : o - 4, rn = c > o ? o + 1 : o - 1, rf = b[ro];
        b[ro] = 0; b[rn] = rf;
        lo ^= ZL[rf * 128 + ro] ^ ZL[rf * 128 + rn]; hi ^= ZH[rf * 128 + ro] ^ ZH[rf * 128 + rn];
        mg += PST_MG[rf * 128 + rn] - PST_MG[rf * 128 + ro]; eg += PST_EG[rf * 128 + rn] - PST_EG[rf * 128 + ro];
      }
    }
    const rok = this.rok & ROK_MASKA[o] & ROK_MASKA[c];
    if (rok !== this.rok) { lo ^= ZRL[this.rok] ^ ZRL[rok]; hi ^= ZRH[this.rok] ^ ZRH[rok]; this.rok = rok; }
    this.strana = s ^ 1;
    this.ep = -1;
    if ((m & DUPLI) && this.mozeEp((o + c) >> 1)) { this.ep = (o + c) >> 1; lo ^= ZEL[this.ep & 7]; hi ^= ZEH[this.ep & 7]; }
    this.polu = (f & 7) === PE || hvat ? 0 : this.polu + 1;
    if (s) this.potez++;
    lo ^= ZSL; hi ^= ZSH;
    this.hLo = lo; this.hHi = hi; this.mg = mg; this.eg = eg;
    this.n = n + 1;
    if (this.napadnuto(this.kr[s], s ^ 1)) { this.vrati(); return false; }
    return true;
  }

  vrati() {
    const n = --this.n, b = this.b;
    const m = this.uPotez[n];
    const s = this.strana ^= 1;
    const o = m & 127, c = (m >> 7) & 127, pr = (m >> 14) & 7;
    const f = pr ? PE | (s << 3) : b[c];
    if (pr) this.fz[s] -= FAZA[pr];
    b[o] = f;
    const hvat = this.uHvat[n];
    if (m & EN_PASAN) { b[c] = 0; b[c + (s ? -16 : 16)] = hvat; } else { b[c] = hvat; if (hvat) this.fz[s ^ 1] += FAZA[hvat & 7]; }
    if ((f & 7) === KR) {
      this.kr[s] = o;
      if (m & ROKADA) {
        const ro = c > o ? o + 3 : o - 4, rn = c > o ? o + 1 : o - 1;
        b[ro] = b[rn]; b[rn] = 0;
      }
    }
    this.rok = this.uRok[n]; this.ep = this.uEp[n]; this.polu = this.uPolu[n];
    this.hLo = this.uLo[n]; this.hHi = this.uHi[n]; this.mg = this.uMg[n]; this.eg = this.uEg[n];
    if (s) this.potez--;
  }

  // prazan potez za pretragu (strana koja je na potezu preskače)
  nulti() {
    const n = this.n;
    this.uPotez[n] = 0; this.uEp[n] = this.ep; this.uPolu[n] = this.polu; this.uLo[n] = this.hLo; this.uHi[n] = this.hHi;
    if (this.ep >= 0) { this.hLo ^= ZEL[this.ep & 7]; this.hHi ^= ZEH[this.ep & 7]; this.ep = -1; }
    this.hLo ^= ZSL; this.hHi ^= ZSH;
    this.strana ^= 1;
    this.polu = 0; // ponavljanje se ne traži preko praznog poteza
    this.n = n + 1;
  }

  vratiNulti() {
    const n = --this.n;
    this.strana ^= 1;
    this.ep = this.uEp[n]; this.polu = this.uPolu[n]; this.hLo = this.uLo[n]; this.hHi = this.uHi[n];
  }

  legalniPotezi() {
    const l = new Int32Array(256), n = this.generisi(l, 0, false), out = [];
    for (let i = 0; i < n; i++) if (this.igraj(l[i])) { this.vrati(); out.push(l[i]); }
    return out;
  }

  // da li se ovaj položaj već javio od poslednjeg uzimanja ili poteza pešakom (pretraga to računa kao remi)
  ponavljanje() {
    const lo = this.hLo, hi = this.hHi, granica = Math.max(0, this.n - this.polu);
    for (let i = this.n - 2; i >= granica; i -= 2) if (this.uLo[i] === lo && this.uHi[i] === hi) return true;
    return false;
  }

  brojPonavljanja() {
    const lo = this.hLo, hi = this.hHi, granica = Math.max(0, this.n - this.polu);
    let k = 1;
    for (let i = this.n - 2; i >= granica; i -= 2) if (this.uLo[i] === lo && this.uHi[i] === hi) k++;
    return k;
  }

  // nijedna strana ne može da matira: samo kraljevi, jedna laka figura, ili samo lovci na poljima iste boje
  nedovoljno() {
    const b = this.b;
    let skakaca = 0, lovaca = 0, boje = 0;
    for (let p = 0; p < 120; p++) {
      if (p & 0x88) { p += 7; continue; }
      const t = b[p] & 7;
      if (t === PE || t === TO || t === DA) return false;
      if (t === SK) skakaca++;
      else if (t === LO) { lovaca++; boje |= 1 << (((p >> 4) + (p & 7)) & 1); }
    }
    return skakaca + lovaca <= 1 || (skakaca === 0 && boje !== 3);
  }

  // stanje partije: 'mat', 'pat', 'pedeset', 'ponavljanje', 'materijal' ili null dok traje
  stanje() {
    if (!this.legalniPotezi().length) return this.uSahu() ? 'mat' : 'pat';
    if (this.polu >= 100) return 'pedeset';
    if (this.brojPonavljanja() >= 3) return 'ponavljanje';
    if (this.nedovoljno()) return 'materijal';
    return null;
  }

  uci(m) {
    const pr = (m >> 14) & 7;
    return imePolja(m & 127) + imePolja((m >> 7) & 127) + (pr ? UCI_ZNAK[pr] : '');
  }

  izUci(t) {
    if (typeof t !== 'string' || !/^[a-h][1-8][a-h][1-8][nbrq]?$/.test(t)) return 0;
    const o = poljeIzImena(t.slice(0, 2)), c = poljeIzImena(t.slice(2, 4)), pr = t[4] ? UCI_ZNAK.indexOf(t[4]) : 0;
    for (const m of this.legalniPotezi()) if ((m & 127) === o && ((m >> 7) & 127) === c && ((m >> 14) & 7) === pr) return m;
    return 0;
  }

  // zapis poteza (SAN) sa srpskim slovima; zove se pre nego što se potez odigra
  san(m) {
    const o = m & 127, c = (m >> 7) & 127, f = this.b[o], t = f & 7, pr = (m >> 14) & 7;
    let s;
    if (m & ROKADA) s = c > o ? 'O-O' : 'O-O-O';
    else if (t === PE) s = (m & UZIMA ? 'abcdefgh'[o & 7] + 'x' : '') + imePolja(c) + (pr ? '=' + SLOVA[pr] : '');
    else {
      let isti = false, istaKolona = false, istiRed = false;
      for (const x of this.legalniPotezi()) {
        const xo = x & 127;
        if (xo === o || ((x >> 7) & 127) !== c || this.b[xo] !== f) continue;
        isti = true;
        if ((xo & 7) === (o & 7)) istaKolona = true;
        if ((xo >> 4) === (o >> 4)) istiRed = true;
      }
      const odakle = !isti ? '' : !istaKolona ? 'abcdefgh'[o & 7] : !istiRed ? String(8 - (o >> 4)) : imePolja(o);
      s = SLOVA[t] + odakle + (m & UZIMA ? 'x' : '') + imePolja(c);
    }
    this.igraj(m);
    if (this.uSahu()) s += this.legalniPotezi().length ? '+' : '#';
    this.vrati();
    return s;
  }

  // statička razmena na polju uzimanja: koliko onaj ko uzima dobija ako obe strane uzimaju najslabijom figurom
  see(m) {
    const b = this.b, o = m & 127, c = (m >> 7) & 127;
    const dobit = SEE_DOBIT, sklonjeno = SEE_POLJA, figure = SEE_FIGURE;
    let ns = 0, d = 0;
    dobit[0] = m & EN_PASAN ? VR_SEE[PE] : VR_SEE[b[c] & 7];
    let napadac = b[o];
    let vrednost = VR_SEE[napadac & 7];
    sklonjeno[ns] = o; figure[ns++] = napadac; b[o] = 0;
    if (m & EN_PASAN) { const q = c + (napadac & CRNA ? -16 : 16); sklonjeno[ns] = q; figure[ns++] = b[q]; b[q] = 0; }
    let strana = ((napadac >> 3) & 1) ^ 1;
    for (;;) {
      d++;
      dobit[d] = vrednost - dobit[d - 1];
      if (Math.max(-dobit[d - 1], dobit[d]) < 0) break;
      const q = this.najslabiji(c, strana);
      if (q < 0) break;
      vrednost = VR_SEE[b[q] & 7];
      sklonjeno[ns] = q; figure[ns++] = b[q]; b[q] = 0;
      strana ^= 1;
    }
    while (--d) dobit[d - 1] = -Math.max(-dobit[d - 1], dobit[d]);
    for (let i = ns - 1; i >= 0; i--) b[sklonjeno[i]] = figure[i];
    return dobit[0];
  }

  // polje najslabije figure boje c koja napada polje p (ili -1)
  najslabiji(p, c) {
    const b = this.b, boja = c << 3;
    let q;
    if (c === 0) {
      q = p + 15; if (!(q & 0x88) && b[q] === PE) return q;
      q = p + 17; if (!(q & 0x88) && b[q] === PE) return q;
    } else {
      q = p - 15; if (!(q & 0x88) && b[q] === (PE | CRNA)) return q;
      q = p - 17; if (!(q & 0x88) && b[q] === (PE | CRNA)) return q;
    }
    for (let i = 0; i < 8; i++) { q = p + SKOK[i]; if (!(q & 0x88) && b[q] === (SK | boja)) return q; }
    let dama = -1;
    for (let i = 0; i < 4; i++) {
      const d = KOSO[i];
      for (q = p + d; !(q & 0x88); q += d) {
        const v = b[q];
        if (!v) continue;
        if (v === (LO | boja)) return q;
        if (v === (DA | boja)) dama = q;
        break;
      }
    }
    for (let i = 0; i < 4; i++) {
      const d = PRAVO[i];
      for (q = p + d; !(q & 0x88); q += d) {
        const v = b[q];
        if (!v) continue;
        if (v === (TO | boja)) return q;
        if (v === (DA | boja)) dama = q;
        break;
      }
    }
    if (dama >= 0) return dama;
    for (let i = 0; i < 8; i++) { q = p + OKO[i]; if (!(q & 0x88) && b[q] === (KR | boja)) return q; }
    return -1;
  }

  // ocena iz ugla strane koja je na potezu (u stotim delovima pešaka)
  oceni() {
    const b = this.b;
    let mg = this.mg, eg = this.eg, np = 0, nt = 0;
    const kb = KOL[0], kc = KOL[1], nb = NAJ[0], nc = NAJ[1];
    for (let i = 0; i < 10; i++) { kb[i] = 0; kc[i] = 0; nb[i] = -1; nc[i] = 8; }
    let lovB = 0, lovC = 0, pb = 0, pc = 0;
    for (let p = 0; p < 120; p++) {
      if (p & 0x88) { p += 7; continue; }
      const f = b[p];
      if (!f) continue;
      const t = f & 7, c = f >> 3, boja = f & CRNA;
      let pokret = 0;
      if (t === PE) {
        PESACI[np++] = p;
        const k = (p & 7) + 1, r = p >> 4;
        if (c) { pc++; kc[k]++; if (r < nc[k]) nc[k] = r; } else { pb++; kb[k]++; if (r > nb[k]) nb[k] = r; }
        continue;
      }
      if (t === SK) {
        for (let i = 0; i < 8; i++) { const q = p + SKOK[i]; if (!(q & 0x88) && (!b[q] || (b[q] & CRNA) !== boja)) pokret++; }
        pokret = (pokret - 4) * 4;
        if (c) { mg -= pokret; eg -= pokret; } else { mg += pokret; eg += pokret; }
      } else if (t === LO || t === TO || t === DA) {
        const smerovi = t === LO ? KOSO : t === TO ? PRAVO : OKO;
        for (let i = 0; i < smerovi.length; i++) {
          const d = smerovi[i];
          for (let q = p + d; !(q & 0x88); q += d) { const v = b[q]; if (!v) { pokret++; continue; } if ((v & CRNA) !== boja) pokret++; break; }
        }
        let pm, pe;
        if (t === LO) { pm = (pokret - 6) * 5; pe = (pokret - 6) * 5; if (c) lovC++; else lovB++; }
        else if (t === TO) { pm = (pokret - 6) * 2; pe = (pokret - 6) * 4; TOPOVI[nt++] = p; }
        else { pm = pokret - 12; pe = (pokret - 12) * 2; }
        if (c) { mg -= pm; eg -= pe; } else { mg += pm; eg += pe; }
      }
    }
    // pešaci: dupli, izolovani, slobodni
    for (let i = 0; i < np; i++) {
      const p = PESACI[i], k = (p & 7) + 1, r = p >> 4;
      if (b[p] & CRNA) {
        if (!kc[k - 1] && !kc[k + 1]) { mg += 10; eg += 14; }
        if (nb[k - 1] <= r && nb[k] <= r && nb[k + 1] <= r) {
          mg -= SLOB_MG[r]; eg -= SLOB_EG[r];
          if (r >= 3) { const q = p + 16; eg -= (daljina(this.kr[0], q) * 5 - daljina(this.kr[1], q) * 2) * (r - 2); }
        }
      } else {
        if (!kb[k - 1] && !kb[k + 1]) { mg -= 10; eg -= 14; }
        if (nc[k - 1] >= r && nc[k] >= r && nc[k + 1] >= r) {
          const rr = 7 - r;
          mg += SLOB_MG[rr]; eg += SLOB_EG[rr];
          if (rr >= 3) { const q = p - 16; eg += (daljina(this.kr[1], q) * 5 - daljina(this.kr[0], q) * 2) * (rr - 2); }
        }
      }
    }
    for (let k = 1; k <= 8; k++) {
      if (kb[k] > 1) { mg -= 10 * (kb[k] - 1); eg -= 20 * (kb[k] - 1); }
      if (kc[k] > 1) { mg += 10 * (kc[k] - 1); eg += 20 * (kc[k] - 1); }
    }
    // topovi na otvorenim i poluotvorenim kolonama
    for (let i = 0; i < nt; i++) {
      const p = TOPOVI[i], k = (p & 7) + 1, crni = b[p] & CRNA;
      const svoji = crni ? kc[k] : kb[k], tudji = crni ? kb[k] : kc[k];
      let m = 0, e = 0;
      if (!svoji) { m = tudji ? 11 : 22; e = tudji ? 5 : 9; }
      if (crni) { mg -= m; eg -= e; } else { mg += m; eg += e; }
    }
    if (lovB >= 2) { mg += 28; eg += 48; }
    if (lovC >= 2) { mg -= 28; eg -= 48; }
    // zaklon kralja (važi dok protivnik ima damu)
    mg += this.zaklon(0, kb) * (this.fz[1] >= 4 ? 1 : 0.4);
    mg -= this.zaklon(1, kc) * (this.fz[0] >= 4 ? 1 : 0.4);
    const faza = Math.min(24, this.fz[0] + this.fz[1]);
    let s = (mg * faza + eg * (24 - faza)) / 24;
    // bez pešaka i sa malom prednošću to je remi; sa velikom: kralja protivnika na ivicu, svog bliže (da ume da matira)
    const jaci = s > 0 ? 0 : 1, slabiji = jaci ^ 1;
    if (!(jaci ? pc : pb) && this.fz[jaci] - this.fz[slabiji] <= 1) s /= 8;
    else if (Math.abs(s) > 200 && !(slabiji ? pc : pb) && this.fz[slabiji] <= 2) {
      const kslab = this.kr[slabiji], kjak = this.kr[jaci];
      const ivica = Math.abs((kslab >> 4) - 3.5) + Math.abs((kslab & 7) - 3.5);
      const blizu = 14 - Math.abs((kslab >> 4) - (kjak >> 4)) - Math.abs((kslab & 7) - (kjak & 7));
      s += (jaci ? -1 : 1) * (ivica * 12 + blizu * 5);
    }
    s = Math.round(s) + (this.strana ? -10 : 10); // ko je na potezu, ima malu prednost
    return this.strana ? -s : s;
  }

  zaklon(c, kol) {
    const k = this.kr[c], red = k >> 4;
    if (c === 0 ? red < 6 : red > 1) return -18; // kralj je izašao iz zaklona
    const napred = c === 0 ? -16 : 16, pesak = PE | (c << 3);
    let z = 0;
    for (let d = -1; d <= 1; d++) {
      const kol0 = (k & 7) + d;
      if (kol0 < 0 || kol0 > 7) continue;
      const q = (k & 0x70) + kol0 + napred;
      if (this.b[q] === pesak) z += 12;
      else if (!((q + napred) & 0x88) && this.b[q + napred] === pesak) z += 6;
      else z -= 14;
      if (!kol[kol0 + 1]) z -= 10;
    }
    return z;
  }
}
const SEE_DOBIT = new Int32Array(40), SEE_POLJA = new Int32Array(40), SEE_FIGURE = new Int32Array(40);

// ---------- pretraga ----------
const MAKS_PLY = 100, MAT = 30000, MAT_GR = 29000, BESK = 32000;
const TT_V = 1 << 19, TT_M = TT_V - 1;
const ttKljuc = new Int32Array(TT_V), ttPotez = new Int32Array(TT_V), ttPod = new Int32Array(TT_V);
const TACNA = 1, DONJA = 2, GORNJA = 3;
const ubice = new Int32Array(MAKS_PLY * 2 + 4);
const istorija = new Int32Array(16 * 128);
const liste = [], ocene = [];
for (let i = 0; i <= MAKS_PLY; i++) { liste.push(new Int32Array(256)); ocene.push(new Int32Array(256)); }
const LMR = new Int8Array(64 * 64);
for (let d = 1; d < 64; d++) for (let i = 1; i < 64; i++) LMR[d * 64 + i] = Math.floor(0.7 + Math.log(d) * Math.log(i) / 2.4);
let cvorovi = 0, rok = Infinity, stani = false, doba = 0, korenPotez = 0, mirnaMaks = 99;
const HES = 2000000000, DOBRO = 1000000000, UBICA1 = 900000000, UBICA2 = 800000000;

function oceniPoteze(p, lista, oc, n, hm, ply) {
  const b = p.b, u1 = ubice[ply * 2], u2 = ubice[ply * 2 + 1];
  for (let i = 0; i < n; i++) {
    const m = lista[i];
    if (m === hm) { oc[i] = HES; continue; }
    const pr = (m >> 14) & 7;
    if (m & UZIMA) {
      const zrtva = m & EN_PASAN ? PE : b[(m >> 7) & 127] & 7, nap = b[m & 127] & 7;
      const mvv = zrtva * 16 - nap + (pr === DA ? 64 : 0);
      oc[i] = VR_SEE[zrtva] >= VR_SEE[nap] || p.see(m) >= 0 ? DOBRO + mvv : -DOBRO + mvv;
    } else if (pr) oc[i] = pr === DA ? DOBRO + 60 : -HES + pr;
    else if (m === u1) oc[i] = UBICA1;
    else if (m === u2) oc[i] = UBICA2;
    else oc[i] = istorija[b[m & 127] * 128 + ((m >> 7) & 127)];
  }
}

// izabere najbolji preostali potez na mesto k (sortiranje izborom, jer se lista često ne pregleda do kraja)
function sledeciPotez(lista, oc, k, n) {
  let bi = k, bo = oc[k];
  for (let j = k + 1; j < n; j++) if (oc[j] > bo) { bo = oc[j]; bi = j; }
  const m = lista[bi];
  lista[bi] = lista[k]; lista[k] = m; oc[bi] = oc[k]; oc[k] = bo;
  return m;
}

function ab(p, dub, alfa, beta, ply, uSahu, nultiDozvoljen) {
  if (dub <= 0) return mirna(p, alfa, beta, ply, 0);
  if ((++cvorovi & 1023) === 0 && sada() > rok) stani = true;
  if (stani) return 0;
  const koren = ply === 0, pv = beta - alfa > 1;
  if (!koren) {
    if (p.polu >= 100 || p.ponavljanje() || (p.fz[0] + p.fz[1] <= 1 && p.nedovoljno())) return 0;
    if (ply >= MAKS_PLY) return p.oceni();
    const a = Math.max(alfa, -MAT + ply), bb = Math.min(beta, MAT - ply - 1); // brži mat od ovoga ne postoji
    if (a >= bb) return a;
    alfa = a; beta = bb;
  }
  const ti = p.hLo & TT_M;
  let hm = 0;
  if (ttKljuc[ti] === p.hHi) {
    hm = ttPotez[ti];
    const pod = ttPod[ti];
    if (!pv && !koren && ((pod >> 16) & 255) >= dub) {
      let s = (pod << 16) >> 16;
      if (s > MAT_GR) s -= ply; else if (s < -MAT_GR) s += ply;
      const z = (pod >> 24) & 3;
      if (z === TACNA || (z === DONJA && s >= beta) || (z === GORNJA && s <= alfa)) return s;
    }
  }
  const staticka = uSahu ? -BESK : p.oceni();
  if (!pv && !uSahu) {
    // pozicija je toliko dobra da ni plitka pretraga ne treba
    if (dub <= 4 && staticka - 100 * dub >= beta && staticka < MAT_GR) return staticka;
    // prazan potez: ako i posle preskakanja ostaje iznad beta, ova grana ne treba
    if (nultiDozvoljen && dub >= 3 && staticka >= beta && p.fz[p.strana] > 0) {
      p.nulti();
      const s = -ab(p, dub - 3 - (dub >= 7 ? 1 : 0), -beta, -beta + 1, ply + 1, false, false);
      p.vratiNulti();
      if (stani) return 0;
      if (s >= beta) return s >= MAT_GR ? beta : s;
    }
  }
  const lista = liste[ply], oc = ocene[ply];
  const n = p.generisi(lista, 0, false);
  oceniPoteze(p, lista, oc, n, hm, ply);
  const uzaludno = !pv && !uSahu && dub <= 2 && staticka + 90 + 140 * dub <= alfa;
  let najbolja = -BESK, najPotez = 0, legalnih = 0, zast = GORNJA;
  for (let k = 0; k < n; k++) {
    const m = sledeciPotez(lista, oc, k, n);
    if (!p.igraj(m)) continue;
    legalnih++;
    const daje = p.uSahu();
    const tih = !(m & UZIMA) && !((m >> 14) & 7);
    if (uzaludno && legalnih > 1 && tih && !daje) { p.vrati(); continue; }
    const nova = dub - 1 + (daje ? 1 : 0);
    let s;
    if (legalnih === 1) s = -ab(p, nova, -beta, -alfa, ply + 1, daje, true);
    else {
      let r = 0;
      if (dub >= 3 && tih && !daje && !uSahu && oc[k] < UBICA2) {
        r = LMR[Math.min(dub, 63) * 64 + Math.min(legalnih, 63)];
        if (pv && r > 0) r--;
        if (r > nova - 1) r = Math.max(0, nova - 1);
      }
      s = -ab(p, nova - r, -alfa - 1, -alfa, ply + 1, daje, true);
      if (s > alfa && r > 0) s = -ab(p, nova, -alfa - 1, -alfa, ply + 1, daje, true);
      if (s > alfa && s < beta) s = -ab(p, nova, -beta, -alfa, ply + 1, daje, true);
    }
    p.vrati();
    if (stani) return 0;
    if (s > najbolja) {
      najbolja = s;
      if (s > alfa) {
        alfa = s; najPotez = m; zast = TACNA;
        if (koren) korenPotez = m;
        if (s >= beta) {
          zast = DONJA;
          if (tih) {
            if (ubice[ply * 2] !== m) { ubice[ply * 2 + 1] = ubice[ply * 2]; ubice[ply * 2] = m; }
            const h = p.b[m & 127] * 128 + ((m >> 7) & 127);
            istorija[h] += dub * dub;
            if (istorija[h] > 700000000) for (let i = 0; i < istorija.length; i++) istorija[i] >>= 1;
          }
          break;
        }
      }
    }
  }
  if (!legalnih) return uSahu ? -MAT + ply : 0;
  let s = najbolja;
  if (s > MAT_GR) s += ply; else if (s < -MAT_GR) s -= ply;
  const stari = ttPod[ti];
  if (ttKljuc[ti] !== p.hHi || dub >= ((stari >> 16) & 255) || (stari >>> 26) !== doba) {
    ttKljuc[ti] = p.hHi; ttPotez[ti] = najPotez || hm;
    ttPod[ti] = (s & 0xffff) | (Math.min(dub, 255) << 16) | (zast << 24) | (doba << 26);
  }
  return najbolja;
}

// mirna pretraga: samo uzimanja (i bekstvo iz šaha), dok se tabla ne smiri
function mirna(p, alfa, beta, ply, md) {
  if ((++cvorovi & 1023) === 0 && sada() > rok) stani = true;
  if (stani) return 0;
  if (ply >= MAKS_PLY) return p.oceni();
  const uSahu = p.uSahu();
  let najbolja;
  if (uSahu) najbolja = -MAT + ply;
  else {
    najbolja = p.oceni();
    if (najbolja >= beta || md >= mirnaMaks) return najbolja;
    if (najbolja > alfa) alfa = najbolja;
  }
  const lista = liste[ply], oc = ocene[ply], b = p.b;
  const n = p.generisi(lista, 0, !uSahu);
  for (let i = 0; i < n; i++) {
    const m = lista[i], pr = (m >> 14) & 7;
    const zrtva = m & EN_PASAN ? PE : b[(m >> 7) & 127] & 7, nap = b[m & 127] & 7;
    oc[i] = zrtva * 16 - nap + (pr === DA ? 64 : pr ? -200 : 0);
  }
  for (let k = 0; k < n; k++) {
    const m = sledeciPotez(lista, oc, k, n);
    if (!uSahu) {
      const pr = (m >> 14) & 7;
      if (pr && pr !== DA) continue;
      const zrtva = m & EN_PASAN ? PE : b[(m >> 7) & 127] & 7, nap = b[m & 127] & 7;
      if (!pr && najbolja + VR_EG[zrtva] + 200 < alfa) continue; // ni ovo uzimanje ne vraća dovoljno
      if (VR_SEE[zrtva] < VR_SEE[nap] && p.see(m) < 0) continue; // gubi materijal
    }
    if (!p.igraj(m)) continue;
    const s = -mirna(p, -beta, -alfa, ply + 1, md + 1);
    p.vrati();
    if (stani) return 0;
    if (s > najbolja) {
      najbolja = s;
      if (s > alfa) { alfa = s; if (s >= beta) break; }
    }
  }
  return najbolja;
}

// iterativno produbljivanje: dubina po dubina dok ima vremena; prva dubina se uvek završi, pa potez uvek postoji
function trazi(p, { vreme = 1000, dubina = 64, mirnaDubina = 99 } = {}) {
  const pocetak = sada();
  const legalni = p.legalniPotezi();
  if (!legalni.length) return null;
  rok = Infinity; stani = false; cvorovi = 0; mirnaMaks = mirnaDubina; doba = (doba + 1) & 63;
  ubice.fill(0);
  for (let i = 0; i < istorija.length; i++) istorija[i] >>= 2;
  korenPotez = legalni[0];
  let najbolji = legalni[0], ocena = 0, dostignuto = 0;
  const uSahu = p.uSahu();
  for (let d = 1; d <= dubina; d++) {
    if (d > 1) rok = pocetak + vreme;
    let delta = 35, a = -BESK, bb = BESK, s = 0;
    if (d >= 4 && Math.abs(ocena) < MAT_GR) { a = ocena - delta; bb = ocena + delta; }
    for (;;) {
      s = ab(p, d, a, bb, 0, uSahu, true);
      if (stani) break;
      if (s <= a) { a = Math.max(-BESK, s - delta); delta *= 2; }
      else if (s >= bb) { bb = Math.min(BESK, s + delta); delta *= 2; }
      else break;
    }
    najbolji = korenPotez; // i iz nedovršene dubine: korenPotez se menja samo posle potpuno pretraženog poteza
    if (stani) break;
    ocena = s; dostignuto = d;
    if (Math.abs(s) >= MAT_GR && MAT - Math.abs(s) <= d) break; // mat je nađen u punoj širini
    if (sada() - pocetak > vreme * 0.5) break; // sledeća dubina ne bi stigla
  }
  rok = Infinity; stani = false;
  return { potez: najbolji, ocena, dubina: dostignuto, cvorovi, ms: Math.round(sada() - pocetak) };
}

// ---------- nivoi ----------
// Slabiji nivoi gledaju pliće i ponekad biraju slabiji potez (šum na oceni i povremena greška među potezima
// koji nisu mnogo lošiji od najboljeg), kao čovek koji ne vidi sve. Najjači nivo igra punom snagom 1,5 s po potezu.
const NIVOI = [
  { ime: 'Početnik', dubina: 1, mirna: 1, vreme: 400, sum: 170, greska: 0.3, prag: 450, knjiga: 2 },
  { ime: 'Rekreativac', dubina: 2, mirna: 2, vreme: 400, sum: 120, greska: 0.18, prag: 320, knjiga: 4 },
  { ime: 'Amater', dubina: 2, mirna: 6, vreme: 500, sum: 80, greska: 0.1, prag: 220, knjiga: 6 },
  { ime: 'Treća kategorija', dubina: 3, mirna: 99, vreme: 500, sum: 50, greska: 0.06, prag: 150, knjiga: 8 },
  { ime: 'Druga kategorija', dubina: 4, mirna: 99, vreme: 600, sum: 30, greska: 0.03, prag: 100, knjiga: 10 },
  { ime: 'Prva kategorija', dubina: 5, mirna: 99, vreme: 700, sum: 14, greska: 0, prag: 50, knjiga: 12 },
  { ime: 'Majstorski kandidat', dubina: 8, mirna: 99, vreme: 900, sum: 0, greska: 0, prag: 0, knjiga: 16 },
  { ime: 'Majstor', dubina: 64, mirna: 99, vreme: 1500, sum: 0, greska: 0, prag: 0, knjiga: 16 },
];

// Mala knjiga otvaranja (glavne linije teorije), da otvaranja budu prirodna i različita od partije do partije.
const KNJIGA = [
  'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7',
  'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6',
  'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6',
  'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5',
  'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6',
  'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5',
  'e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 b8c6 b1c3 d8c7',
  'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7',
  'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6',
  'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c8f5',
  'e2e4 g7g6 d2d4 f8g7 b1c3 d7d6 g1f3 g8f6 f1e2 e8g8',
  'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8',
  'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5',
  'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5',
  'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8',
  'd2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8b7 f1g2 f8e7',
  'd2d4 d7d5 g1f3 g8f6 c1f4 e7e6 e2e3 c7c5 c2c3 b8c6',
  'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5 c4d5 f6d5',
  'g1f3 d7d5 g2g3 g8f6 f1g2 c7c6 e1g1 c8g4 d2d3 b8d7',
  'c2c4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 g1f3 g8f6',
].map((l) => l.split(' '));

function izKnjige(potezi, slucaj) {
  const moguci = [];
  for (const l of KNJIGA) if (l.length > potezi.length && potezi.every((u, i) => l[i] === u)) moguci.push(l[potezi.length]);
  return moguci.length ? moguci[Math.floor(slucaj() * moguci.length)] : null;
}

// potezi koji nisu lošiji od najbolje ocene za više od praga, sa ocenom (pretraga u uskom prozoru)
function kandidati(p, dub, najbolja, prag) {
  const out = [];
  for (const m of p.legalniPotezi()) {
    p.igraj(m);
    const s = -ab(p, dub - 1, -(najbolja + 1), -(najbolja - prag), 1, p.uSahu(), true);
    p.vrati();
    if (stani) return null;
    if (s > najbolja - prag) out.push({ m, s: Math.min(s, najbolja) });
  }
  return out;
}

// Potez za položaj posle datih poteza (UCI) od početnog FEN-a, na nivou 1–8. Ovo zove radnik.
function izaberiPotez(pocetak, potezi, nivo, slucaj = Math.random) {
  const L = NIVOI[Math.min(8, Math.max(1, nivo | 0)) - 1];
  const p = new Poz(pocetak || POCETAK);
  for (const u of potezi || []) {
    const m = p.izUci(u);
    if (!m) throw new Error(`Nedozvoljen potez: ${u}`);
    p.igraj(m);
  }
  const t0 = sada();
  const legalni = p.legalniPotezi();
  if (!legalni.length) return null;
  if ((!pocetak || pocetak === POCETAK) && (potezi || []).length < L.knjiga) {
    const u = izKnjige(potezi || [], slucaj);
    if (u && p.izUci(u)) return { potez: u, izvor: 'knjiga', ocena: 0, dubina: 0, cvorovi: 0, ms: 0 };
  }
  if (legalni.length === 1) return { potez: p.uci(legalni[0]), izvor: 'jedini', ocena: 0, dubina: 0, cvorovi: 0, ms: 0 };
  const r = trazi(p, { vreme: L.vreme, dubina: L.dubina, mirnaDubina: L.mirna });
  let m = r.potez;
  if ((L.sum || L.greska) && Math.abs(r.ocena) < MAT_GR && r.dubina > 0) {
    rok = sada() + L.vreme; stani = false; mirnaMaks = L.mirna;
    const k = kandidati(p, r.dubina, r.ocena, L.prag);
    rok = Infinity; stani = false;
    if (k && k.length > 1) {
      if (slucaj() < L.greska) m = k[Math.floor(slucaj() * k.length)].m;
      else {
        let naj = -Infinity;
        for (const x of k) { const v = x.s + (slucaj() * 2 - 1) * L.sum; if (v > naj) { naj = v; m = x.m; } }
      }
    }
  }
  return { potez: p.uci(m), izvor: 'pretraga', ocena: r.ocena, dubina: r.dubina, cvorovi: r.cvorovi, ms: Math.round(sada() - t0) };
}

function perft(p, d) {
  if (d === 0) return 1;
  const l = new Int32Array(256), n = p.generisi(l, 0, false);
  let ukupno = 0;
  for (let i = 0; i < n; i++) {
    if (!p.igraj(l[i])) continue;
    ukupno += d === 1 ? 1 : perft(p, d - 1);
    p.vrati();
  }
  return ukupno;
}

// ---------- ekran ----------
// Pravi se tek na poziv Sah.pokreni (index.html ga otvara preko celog ekrana kao mini tenis), pa radnik i node ne diraju DOM.
const KLJUC = 'gem-sah';
const SKRIPTA = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
const IME_FIGURE = ['', 'pešak', 'skakač', 'lovac', 'top', 'dama', 'kralj'];
const VREDNOST = [0, 1, 3, 3, 5, 9, 0];
const KOMPLET = [0, 8, 2, 2, 2, 1, 1];
const OPIS_NIVOA = [
  'Gleda jedan potez unapred i često ostavlja figure.',
  'Uzima ono što visi, ali lako previdi pretnju.',
  'Retko ostavlja figuru, a kombinacije mu promaknu.',
  'Računa tri poteza unapred.',
  'Kažnjava grube greške.',
  'Igra solidno i retko greši.',
  'Računa duboko i ne poklanja ništa.',
  'Puna snaga: sekund i po razmišljanja po potezu.',
];
// Figure su nacrtane za ovu aplikaciju (viewBox 40): telo je puna boja sa obrisom, tanke linije su detalji.
const OBLICI = [
  '',
  '<path class="sah-t" d="M16.6 19.6c0 4.6-2.2 8.2-4 11.9h14.8c-1.8-3.7-4-7.3-4-11.9z"/><rect class="sah-t" x="14.8" y="17" width="10.4" height="3.4" rx="1.7"/><circle class="sah-t" cx="20" cy="11.4" r="5.2"/><rect class="sah-t" x="10.5" y="31.5" width="19" height="4.6" rx="1.6"/>',
  '<path class="sah-t" d="M13.4 31.5c.3-4.3 1.6-7.5 4.4-10.3l-.5-1.4c-1.9 1.4-3.9 2.2-6 2.2-1.5 0-2.5-1-2.4-2.4.1-1.1.7-1.9 1.5-2.7l5.7-6.6c.8-.9 1.6-1.6 2.6-2.1l.9-3.4 2.4 2.5c4.5 1 7.4 5.4 7.3 11.4-.1 5-1.3 9-.9 12.8z"/><rect class="sah-t" x="10" y="31.5" width="20" height="4.6" rx="1.6"/><circle class="sah-o" cx="16.9" cy="12.6" r="1.25"/><path class="sah-d" d="M22.4 8.1c3.2 1.8 4.9 5.6 4.7 10.6"/>',
  '<path class="sah-t" d="M14.6 31.5c1.4-2 2.4-4 2.7-6.6h5.4c.3 2.6 1.3 4.6 2.7 6.6z"/><rect class="sah-t" x="14.4" y="22.8" width="11.2" height="2.8" rx="1.4"/><path class="sah-t" d="M20 6.9c4.7 3.4 6.5 7.4 5.7 11.4-.6 3-2.8 4.8-5.7 4.8s-5.1-1.8-5.7-4.8c-.8-4 1-8 5.7-11.4z"/><circle class="sah-t" cx="20" cy="5.4" r="2"/><rect class="sah-t" x="10" y="31.5" width="20" height="4.6" rx="1.6"/><path class="sah-d" d="M22.3 11.4l-3.6 4.6"/>',
  '<path class="sah-t" d="M13.6 31.5 14.6 17h10.8l1 14.5z"/><path class="sah-t" d="M11.4 17V8.2h3.7v3.2h3.1V8.2h3.6v3.2h3.1V8.2h3.7V17z"/><rect class="sah-t" x="10" y="31.5" width="20" height="4.6" rx="1.6"/><path class="sah-d" d="M14.4 20.6h11.2M13.9 28.1h12.2"/>',
  '<path class="sah-t" d="M13.1 31.5c.5-2.4.4-4.4-.3-6.5L10 13.6l4 6 1-8.6 3 7.6 2-8.6 2 8.6 3-7.6 1 8.6 4-6-2.8 11.4c-.7 2.1-.8 4.1-.3 6.5z"/><circle class="sah-t" cx="10" cy="12.4" r="1.8"/><circle class="sah-t" cx="15" cy="10" r="1.8"/><circle class="sah-t" cx="20" cy="9" r="1.8"/><circle class="sah-t" cx="25" cy="10" r="1.8"/><circle class="sah-t" cx="30" cy="12.4" r="1.8"/><rect class="sah-t" x="9.5" y="31.5" width="21" height="4.6" rx="1.6"/><path class="sah-d" d="M12.9 25h14.2M13.3 28.3h13.4"/>',
  '<path class="sah-t" d="M18.8 3.6h2.4v3.2h3v2.4h-3V16h-2.4V9.2h-3V6.8h3z"/><path class="sah-t" d="M13.2 31.5c.4-2.4.2-4.6-.6-7l-1.4-5c2.6-2.9 5.6-4.3 8.8-4.3s6.2 1.4 8.8 4.3l-1.4 5c-.8 2.4-1 4.6-.6 7z"/><rect class="sah-t" x="9.5" y="31.5" width="21" height="4.6" rx="1.6"/><path class="sah-d" d="M11.9 20.6h16.2M13 27.6h14"/>',
];
const svgFigure = (f) => `<svg class="sah-f ${f & CRNA ? 'sah-crna' : 'sah-bela'}" viewBox="0 0 40 40" aria-hidden="true" data-f="${f}">${OBLICI[f & 7]}</svg>`;
const opisFigure = (f) => (f ? `${(f & 7) === DA ? (f & CRNA ? 'crna' : 'bela') : f & CRNA ? 'crni' : 'beli'} ${IME_FIGURE[f & 7]}` : 'prazno');
const mnozina = (n, [a, b, c]) => { const d = n % 10, s = n % 100; return `${n} ${d === 1 && s !== 11 ? a : d >= 2 && d <= 4 && (s < 12 || s > 14) ? b : c}`; };
const broj = (x) => (Number.isInteger(x) && x >= 0 ? x : 0);

const STIL = `
.sah { --sah-sv: color-mix(in oklab, var(--teren, #2457a6) 58%, var(--kreda, #f4f6f2)); --sah-tm: var(--teren, #2457a6); position: relative; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; height: 100%; padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom); color: var(--kreda, #f4f6f2); text-align: left; overflow: hidden; -webkit-user-select: none; user-select: none; }
.sah p, .sah h2, .sah ol { margin: 0; }
.sah button { font: inherit; color: inherit; touch-action: manipulation; }
.sah [hidden] { display: none !important; }
.sah-vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.sah-vrh { grid-row: 1; grid-column: 1; display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; column-gap: 10px; min-height: 58px; padding: 6px 18px 6px 8px; }
.sah .sah-x { width: 44px; min-height: 44px; padding: 0; display: grid; place-items: center; background: none; border: 0; color: var(--kreda); }
.sah-x svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.sah-naslov { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.sah-naslov b { font: 800 1.16rem/1.05 var(--naslovi); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sah-naslov span { font: 600 .82rem/1 var(--naslovi); color: var(--tekst2); }
.sah-stanje { display: flex; align-items: center; gap: 8px; font: 700 1rem/1 var(--naslovi); white-space: nowrap; }
.sah-stanje.sah-ti::before { content: ""; width: 11px; height: 11px; border-radius: 50%; background: var(--loptica); box-shadow: 0 2px 6px rgb(0 0 0 / .4); }
.sah-stanje.sah-misli { color: var(--tekst2); }
.sah-tacke { display: inline-flex; gap: 3px; margin-top: 4px; }
.sah-tacke i { width: 4px; height: 4px; border-radius: 50%; background: currentColor; animation: sah-tacka 1.2s ease-in-out infinite; }
.sah-tacke i:nth-child(2) { animation-delay: .2s; }
.sah-tacke i:nth-child(3) { animation-delay: .4s; }
@keyframes sah-tacka { 0%, 100% { opacity: .25; } 40% { opacity: 1; } }
.sah-sredina { grid-row: 2; grid-column: 1; display: grid; place-items: center; min-height: 0; container-type: size; }
.sah-sto { width: min(calc(100vw - 16px), calc(100dvh - 310px)); width: min(100cqw - 16px, 100cqh - 132px, 620px); display: grid; gap: 6px; }
.sah-igrac { display: flex; align-items: center; gap: 12px; min-height: 30px; padding: 0 1px; }
.sah-ime { flex: none; font: 700 .85rem/1 var(--naslovi); text-transform: uppercase; letter-spacing: .1em; }
.sah-plen { display: flex; align-items: center; gap: 5px; min-width: 0; }
.sah-plen > span { display: flex; }
.sah-plen .sah-f { position: static; width: 19px; height: 19px; margin-right: -8px; }
.sah-plen .sah-f:last-child { margin-right: 0; }
.sah-plen .sah-crna { --sl: rgb(244 246 242 / .7); } /* tamna figura na tamnoj okolini: obris kredom */
.sah-plen b { margin-left: 3px; font: 700 .9rem/1 var(--naslovi); color: var(--tekst2); font-variant-numeric: tabular-nums; }
.sah-tabla { position: relative; aspect-ratio: 1; margin: 5px 0; outline: 2px solid rgb(244 246 242 / .55); outline-offset: 4px; }
.sah-polja { display: grid; grid-template-columns: repeat(8, 1fr); grid-template-rows: repeat(8, 1fr); width: 100%; height: 100%; isolation: isolate; }
.sah .sah-polje { position: relative; display: block; width: auto; min-width: 0; min-height: 0; margin: 0; padding: 0; border: 0; border-radius: 0; background: var(--sah-tm); cursor: pointer; transition: none; transform: none; }
.sah .sah-polje.sah-sv { background: var(--sah-sv); }
.sah .sah-polje.sah-zadnji { background: color-mix(in oklab, var(--sah-tm) 66%, var(--kreda)); }
.sah .sah-polje.sah-sv.sah-zadnji { background: color-mix(in oklab, var(--sah-sv) 60%, var(--kreda)); }
.sah .sah-polje.sah-izabrano { background: color-mix(in oklab, var(--sah-tm) 50%, var(--kreda)); }
.sah .sah-polje.sah-sv.sah-izabrano { background: color-mix(in oklab, var(--sah-sv) 42%, var(--kreda)); }
.sah .sah-polje:focus-visible { outline: 3px solid var(--loptica); outline-offset: -3px; z-index: 5; }
.sah-polje.sah-cilj::after { content: ""; position: absolute; z-index: 2; left: 50%; top: 50%; width: 30%; height: 30%; translate: -50% -50%; border-radius: 50%; background: rgb(244 246 242 / .85); pointer-events: none; }
.sah-polje.sah-cilj.sah-uzima::after { width: 90%; height: 90%; box-sizing: border-box; background: none; border: 3px solid rgb(244 246 242 / .9); }
.sah-polje.sah-sah::before { content: ""; position: absolute; inset: 0; background: repeating-linear-gradient(-45deg, rgb(244 246 242 / .62) 0 2px, transparent 2px 7px); pointer-events: none; }
.sah-red, .sah-kol { position: absolute; font: 700 10px/1 var(--naslovi); pointer-events: none; }
.sah-red { left: 3px; top: 3px; }
.sah-kol { right: 3px; bottom: 3px; }
.sah-sv > .sah-red, .sah-sv > .sah-kol { color: var(--sah-tm); }
.sah-tm > .sah-red, .sah-tm > .sah-kol { color: var(--sah-sv); }
.sah-f { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.sah-f.sah-leti { z-index: 4; }
.sah-bela { --sf: #f4f6f2; --sl: #0d1b33; --sd: #0d1b33; }
.sah-crna { --sf: #15284a; --sl: #060d1a; --sd: rgb(244 246 242 / .62); }
.sah-t { fill: var(--sf); stroke: var(--sl); stroke-width: 1.5; stroke-linejoin: round; }
.sah-d { fill: none; stroke: var(--sd); stroke-width: 1.3; stroke-linecap: round; }
.sah-o { fill: var(--sd); }
.sah-pretvori { position: absolute; inset: 0; z-index: 7; display: grid; place-items: center; background: rgb(0 0 0 / .45); }
.sah-pretvori > div, .sah-kraj { background: rgb(13 27 51 / .86); background: color-mix(in srgb, var(--okolina, #0d1b33) 84%, transparent); -webkit-backdrop-filter: blur(18px) saturate(1.7); backdrop-filter: blur(18px) saturate(1.7); border: 1px solid rgb(255 255 255 / .16); box-shadow: inset 0 1px 0 rgb(255 255 255 / .2), inset 0 -1px 0 rgb(0 0 0 / .2), 0 14px 34px rgb(0 0 0 / .38); }
.sah-pretvori > div { display: flex; gap: 8px; padding: 12px; border-radius: 24px; }
.sah .sah-pretvori button { width: 62px; height: 62px; min-height: 0; padding: 3px; border: 0; border-radius: 14px; background: var(--sah-sv); }
.sah-pretvori .sah-f { position: static; }
.sah-potezi { display: flex; align-items: center; gap: 14px; min-height: 30px; padding: 0 1px; list-style: none; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none; touch-action: pan-x; font: 700 .95rem/1 var(--naslovi); font-variant-numeric: tabular-nums; white-space: nowrap; }
.sah-potezi::-webkit-scrollbar { display: none; }
.sah-potezi li { display: flex; gap: 7px; }
.sah-br { font-weight: 600; color: var(--tekst2); }
.sah-zadnji { text-decoration: underline 2px; text-underline-offset: 5px; }
.sah-prazno { font: 400 .9rem/1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: var(--tekst2); }
.sah-akcije { grid-row: 3; grid-column: 1; display: flex; justify-content: center; min-height: 62px; padding: 4px 12px 14px; }
.sah-osnovne, .sah-potvrda { display: flex; align-items: center; justify-content: center; }
.sah .sah-akcija { min-height: 44px; padding: 0 16px; background: none; border: 0; border-radius: 0; font: 700 1rem/1 var(--naslovi); letter-spacing: .01em; }
.sah .sah-akcija + .sah-akcija { border-left: 1px solid var(--tiho, rgb(244 246 242 / .17)); }
.sah .sah-akcija:disabled { color: var(--tekst2); opacity: .55; cursor: default; }
.sah .sah-jaka { text-decoration: underline 2px; text-underline-offset: 5px; }
.sah-potvrda > span { padding-right: 12px; font-size: .95rem; }
@media (hover: hover) { .sah .sah-akcija:hover:not(:disabled) { background: none; text-decoration: underline 2px; text-underline-offset: 5px; } }
.sah-kraj { grid-row: 2 / 4; grid-column: 1; align-self: end; z-index: 5; display: grid; gap: 6px; margin: 0 10px 10px; padding: 22px 20px 18px; border-radius: 28px; text-align: center; animation: sah-ulaz .34s cubic-bezier(.16, 1, .3, 1); }
.sah-kraj h2:focus { outline: none; }
@keyframes sah-ulaz { from { opacity: 0; transform: translateY(16px) scale(.96); filter: blur(4px); } }
.sah-novi { grid-row: 2 / 4; grid-column: 1; z-index: 6; display: grid; align-content: center; overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; padding: 8px 20px 24px; background: var(--okolina, #0d1b33); }
.sah-novi-in { display: grid; gap: 20px; width: min(100%, 420px); margin: 0 auto; }
.sah-novi h2:focus { outline: none; }
.sah h2 { font: 800 1.6rem/1.08 var(--naslovi); letter-spacing: .005em; }
.sah fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
.sah legend { margin-bottom: 8px; padding: 0; font: 600 .85rem/1 var(--naslovi); color: var(--tekst2); }
.sah-osam, .sah-seg { display: grid; border: 1.5px solid rgb(244 246 242 / .3); border-radius: 12px; overflow: hidden; }
.sah-osam { grid-template-columns: repeat(4, 1fr); }
.sah-seg { grid-auto-flow: column; grid-auto-columns: 1fr; }
.sah-osam label, .sah-seg label { position: relative; display: grid; place-items: center; min-height: 48px; cursor: pointer; }
.sah-osam label { font: 800 1.35rem/1 var(--naslovi); font-variant-numeric: tabular-nums; }
.sah-osam label:nth-child(n + 5) { border-top: 1px solid rgb(244 246 242 / .3); }
.sah-osam label:not(:nth-child(4n + 1)), .sah-seg label + label { border-left: 1px solid rgb(244 246 242 / .3); }
.sah-osam input, .sah-seg input { position: absolute; opacity: 0; pointer-events: none; }
.sah-osam label:has(:checked), .sah-seg label:has(:checked) { background: var(--kreda); color: var(--okolina, #0d1b33); }
.sah-seg label:has(:checked) { font-weight: 700; }
.sah label:has(:focus-visible) { outline: 2px solid var(--loptica); outline-offset: -4px; }
.sah-opis { display: grid; gap: 5px; min-height: 5.2em; }
.sah-opis b { font: 800 1.2rem/1.1 var(--naslovi); }
.sah-sivo { font-size: .9rem; color: var(--tekst2); }
.sah-dugmad { display: flex; gap: 10px; }
.sah .sah-dugmad button { flex: 1; min-height: 48px; padding: 8px 14px; background: rgb(244 246 242 / .07); border: 1.5px solid rgb(244 246 242 / .3); border-radius: 12px; }
.sah .sah-dugmad .sah-glavno { background: var(--kreda); color: var(--okolina, #0d1b33); border-color: var(--kreda); font-weight: 700; }
.sah-kraj .sah-dugmad { margin-top: 12px; }
@media (prefers-reduced-motion: reduce) { .sah *, .sah ::before, .sah ::after { animation: none !important; transition: none !important; } }
`;

function ucitaj() {
  const pod = { v: 1, izbor: { nivo: 1, boja: 'beli' }, mec: null, stat: {} };
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KLJUC)); } catch { /* nema skladišta ili je zapis pokvaren: kreće se iz početka */ }
  if (!d || typeof d !== 'object') return pod;
  const n = Number(d.izbor && d.izbor.nivo);
  if (n >= 1 && n <= 8) pod.izbor.nivo = Math.round(n);
  if (d.izbor && ['beli', 'crni', 'nasumicno'].includes(d.izbor.boja)) pod.izbor.boja = d.izbor.boja;
  for (let i = 1; i <= 8; i++) {
    const s = d.stat && d.stat[i];
    if (s && typeof s === 'object') pod.stat[i] = { pobede: broj(s.pobede), remiji: broj(s.remiji), porazi: broj(s.porazi) };
  }
  if (d.mec && typeof d.mec === 'object') pod.mec = d.mec; // proverava se tek kad se partija odigra ispočetka
  return pod;
}

function pokreni(kontejner, opcije = {}) {
  if (!document.getElementById('sah-stil')) {
    const s = document.createElement('style');
    s.id = 'sah-stil';
    s.textContent = STIL;
    document.head.append(s);
  }
  const naKraj = typeof opcije.naKraj === 'function' ? opcije.naKraj : () => {};
  const mirno = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pod = ucitaj();
  const polja = new Array(128).fill(null), figure = new Array(128).fill(null);
  const cekaju = new Map(), tajmeri = new Set();
  let mec = null, poz = new Poz(), san = [], legalni = [], izabrano = -1, okrenuto = null, fokus = -1;
  let prvaStrana = 0, prviBroj = 1, razmislja = false, zahtev = 0, poruka = 0, radnik, ugaseno = false;
  const tajmer = (fn, ms) => { const t = setTimeout(() => { tajmeri.delete(t); fn(); }, ms); tajmeri.add(t); };

  kontejner.classList.add('sah');
  kontejner.innerHTML = `
    <header class="sah-vrh">
      <button type="button" class="sah-x" data-sah="zatvori" aria-label="Zatvori šah"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button>
      <p class="sah-naslov"><b></b><span></span></p>
      <p class="sah-stanje"></p>
    </header>
    <div class="sah-sredina">
      <div class="sah-sto">
        <div class="sah-igrac sah-on"><span class="sah-ime">Stari ja</span><span class="sah-plen" role="img"></span></div>
        <div class="sah-tabla">
          <div class="sah-polja" role="group" aria-label="Tabla"></div>
          <div class="sah-pretvori" hidden><div role="group" aria-label="Pešak postaje"></div></div>
        </div>
        <div class="sah-igrac sah-ti"><span class="sah-ime">Ti</span><span class="sah-plen" role="img"></span></div>
        <ol class="sah-potezi" aria-label="Potezi"></ol>
      </div>
    </div>
    <div class="sah-akcije">
      <div class="sah-osnovne">
        <button type="button" class="sah-akcija" data-sah="vrati">Vrati potez</button><button type="button" class="sah-akcija" data-sah="predaj">Predaj</button><button type="button" class="sah-akcija" data-sah="novi">Novi meč</button>
      </div>
      <div class="sah-potvrda" hidden>
        <span>Predaješ meč?</span><button type="button" class="sah-akcija" data-sah="ne">Ne</button><button type="button" class="sah-akcija sah-jaka" data-sah="predajem">Predajem</button>
      </div>
    </div>
    <section class="sah-kraj" hidden aria-labelledby="sah-kraj-n">
      <h2 id="sah-kraj-n" tabindex="-1"></h2>
      <p class="sah-razlog"></p>
      <p class="sah-sivo sah-skor"></p>
      <div class="sah-dugmad"><button type="button" data-sah="novi">Novi meč</button><button type="button" class="sah-glavno"></button></div>
    </section>
    <section class="sah-novi" hidden aria-labelledby="sah-novi-n">
      <div class="sah-novi-in">
        <h2 id="sah-novi-n" tabindex="-1">Novi meč</h2>
        <fieldset><legend>Nivo</legend><div class="sah-osam">${NIVOI.map((_, i) => `<label><input type="radio" name="sah-nivo" value="${i + 1}" aria-label="Nivo ${i + 1}, ${NIVOI[i].ime}">${i + 1}</label>`).join('')}</div></fieldset>
        <p class="sah-opis"><b></b><span></span><span class="sah-sivo"></span></p>
        <fieldset><legend>Tvoja boja</legend><div class="sah-seg">${[['beli', 'Beli'], ['crni', 'Crni'], ['nasumicno', 'Nasumično']].map(([v, t]) => `<label><input type="radio" name="sah-boja" value="${v}">${t}</label>`).join('')}</div></fieldset>
        <p class="sah-sivo sah-upozorenje" hidden>Meč u toku se računa kao predat.</p>
        <div class="sah-dugmad"><button type="button" data-sah="nazad">Nazad</button><button type="button" class="sah-glavno" data-sah="igraj">Igraj</button></div>
      </div>
    </section>
    <p class="sah-vh" aria-live="polite"></p>`;
  const $ = (s) => kontejner.querySelector(s);
  const mreza = $('.sah-polja'), pretvori = $('.sah-pretvori'), sablon = document.createElement('template');
  const najavi = (t) => { $('.sah-vh').textContent = t; };
  const sacuvaj = () => { try { localStorage.setItem(KLJUC, JSON.stringify(pod)); } catch { /* pun ili zabranjen: partija i dalje teče */ } };
  const uToku = () => mec && !mec.kraj && mec.potezi.length >= (mec.ti ? 2 : 1); // ti si već odigrao potez
  const mozeVratiti = () => mec && !mec.kraj && mec.potezi.length >= (poz.strana === mec.ti ? 2 : 1);

  // ---- tabla ----
  function nacrtajPolja() {
    okrenuto = mec ? mec.ti === 1 : false;
    let h = '';
    for (let i = 0; i < 64; i++) {
      const vr = i >> 3, vk = i & 7, r = okrenuto ? 7 - vr : vr, k = okrenuto ? 7 - vk : vk;
      h += `<button type="button" class="sah-polje ${(r + k) & 1 ? 'sah-tm' : 'sah-sv'}" data-p="${r * 16 + k}" tabindex="-1">${vk === 0 ? `<span class="sah-red" aria-hidden="true">${8 - r}</span>` : ''}${vr === 7 ? `<span class="sah-kol" aria-hidden="true">${'abcdefgh'[k]}</span>` : ''}</button>`;
    }
    mreza.innerHTML = h;
    figure.fill(null);
    for (const el of mreza.children) polja[+el.dataset.p] = el;
    fokusiraj(poz.kr[mec ? mec.ti : 0], false);
  }

  function napraviFiguru(f) {
    sablon.innerHTML = svgFigure(f);
    return sablon.content.firstElementChild;
  }

  // Figure su elementi koji putuju sa polja na polje: ista figura se pomeri (FLIP), uzeta izbledi, nova se pojavi.
  // Tako jedan postupak pokriva potez, rokadu, en passant, pretvaranje, vraćanje poteza i novu partiju.
  function postaviFigure(animiraj) {
    const b = poz.b, anim = animiraj && !mirno, slobodni = [], potrebni = [], putuju = [];
    for (let p = 0; p < 120; p++) {
      if (p & 0x88) { p += 7; continue; }
      const el = figure[p];
      if (el && +el.dataset.f === b[p]) continue;
      if (el) { slobodni.push({ p, el, f: +el.dataset.f }); figure[p] = null; }
      if (b[p]) potrebni.push({ p, f: b[p] });
    }
    for (const n of potrebni) {
      let izvor = null, d = 9;
      for (const s of slobodni) if (s.el && s.f === n.f && daljina(s.p, n.p) < d) { d = daljina(s.p, n.p); izvor = s; }
      // pešak na poslednjem redu postaje figura (i obrnuto kad se potez vrati)
      if (!izvor) izvor = slobodni.find((s) => s.el && (s.f & CRNA) === (n.f & CRNA) && ((s.f & 7) === PE) !== ((n.f & 7) === PE) && Math.abs((s.p >> 4) - (n.p >> 4)) === 1 && Math.abs((s.p & 7) - (n.p & 7)) <= 1);
      if (izvor) { putuju.push({ el: izvor.el, na: n.p, f: n.f, r: izvor.el.getBoundingClientRect() }); izvor.el = null; continue; }
      const el = napraviFiguru(n.f);
      polja[n.p].append(el);
      figure[n.p] = el;
      if (anim) el.animate([{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    }
    for (const x of putuju) {
      x.el.getAnimations().forEach((a) => a.cancel());
      if (+x.el.dataset.f !== x.f) { x.el.innerHTML = OBLICI[x.f & 7]; x.el.dataset.f = x.f; }
      polja[x.na].append(x.el);
      figure[x.na] = x.el;
      const r = x.el.getBoundingClientRect(), dx = x.r.left - r.left, dy = x.r.top - r.top;
      if (!anim || (!dx && !dy)) continue;
      x.el.classList.add('sah-leti');
      const a = x.el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2, .7, .2, 1)' });
      a.onfinish = a.oncancel = () => x.el.classList.remove('sah-leti');
    }
    for (const s of slobodni) {
      if (!s.el) continue;
      const el = s.el;
      if (anim) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: 90, fill: 'forwards' }).onfinish = () => el.remove();
      else el.remove();
    }
  }

  function osveziOznake() {
    const ciljevi = new Map(), zadnji = poz.n ? poz.uPotez[poz.n - 1] : 0, sah = poz.uSahu() ? poz.kr[poz.strana] : -1;
    if (izabrano >= 0) for (const m of legalni) if ((m & 127) === izabrano) ciljevi.set((m >> 7) & 127, !!(m & UZIMA));
    for (let p = 0; p < 120; p++) {
      if (p & 0x88) { p += 7; continue; }
      const el = polja[p], cilj = ciljevi.has(p);
      el.classList.toggle('sah-izabrano', p === izabrano);
      el.classList.toggle('sah-cilj', cilj);
      el.classList.toggle('sah-uzima', cilj && ciljevi.get(p));
      el.classList.toggle('sah-zadnji', !!zadnji && (p === (zadnji & 127) || p === ((zadnji >> 7) & 127)));
      el.classList.toggle('sah-sah', p === sah);
      el.setAttribute('aria-label', `${imePolja(p)}, ${opisFigure(poz.b[p])}${p === izabrano ? ', izabrano' : cilj ? ', možeš ovde' : ''}${p === sah ? ', šah' : ''}`);
    }
  }

  function fokusiraj(p, pomeri = true) {
    if (!polja[p]) return;
    if (fokus >= 0 && polja[fokus]) polja[fokus].tabIndex = -1;
    fokus = p;
    polja[p].tabIndex = 0;
    if (pomeri) polja[p].focus();
  }

  // ---- stanje na ekranu ----
  function osvezi() {
    const L = mec && NIVOI[mec.nivo - 1];
    $('.sah-naslov b').textContent = L ? L.ime : 'Šah';
    $('.sah-naslov span').textContent = L ? `Nivo ${mec.nivo} od 8` : 'Stari ja igra šah';
    const st = $('.sah-stanje');
    let klasa = '', tekst = '';
    if (!mec) tekst = '';
    else if (mec.kraj) tekst = { pobeda: 'Pobeda', poraz: 'Poraz', remi: 'Remi' }[mec.kraj.ishod];
    else if (razmislja) { klasa = 'sah-misli'; tekst = 'Razmišlja<span class="sah-tacke" aria-hidden="true"><i></i><i></i><i></i></span>'; }
    else if (poz.strana === mec.ti) { klasa = 'sah-ti'; tekst = poz.uSahu() ? 'Šah, tvoj potez' : 'Tvoj potez'; }
    st.className = `sah-stanje ${klasa}`;
    st.innerHTML = tekst;
    plen();
    ispisiPoteze();
    $('[data-sah="vrati"]').disabled = !mozeVratiti();
    $('[data-sah="predaj"]').disabled = !mec || !!mec.kraj;
    const kraj = !!(mec && mec.kraj) && $('.sah-novi').hidden;
    $('.sah-kraj').hidden = !kraj;
    $('.sah-akcije').style.visibility = $('.sah-potezi').style.visibility = kraj ? 'hidden' : ''; // ispod lista sa rezultatom
    if (kraj) prikaziKraj();
    osveziOznake();
  }

  function plen() {
    const br = [new Int8Array(7), new Int8Array(7)];
    let materijal = 0;
    for (let p = 0; p < 120; p++) {
      if (p & 0x88) { p += 7; continue; }
      const f = poz.b[p];
      if (f) { br[f >> 3][f & 7]++; materijal += (f & CRNA ? -1 : 1) * VREDNOST[f & 7]; }
    }
    const ti = mec ? mec.ti : 0;
    for (const [kl, c] of [['.sah-ti', ti], ['.sah-on', ti ^ 1]]) {
      const o = c ^ 1, imena = [];
      let h = '';
      for (const t of [PE, SK, LO, TO, DA]) {
        const n = Math.max(0, KOMPLET[t] - br[o][t]);
        if (!n) continue;
        h += `<span>${svgFigure(t | (o << 3)).repeat(n)}</span>`;
        imena.push(`${n} × ${IME_FIGURE[t]}`);
      }
      const prednost = c ? -materijal : materijal;
      if (prednost > 0) h += `<b>+${prednost}</b>`;
      const el = $(`${kl} .sah-plen`);
      el.innerHTML = h;
      el.setAttribute('aria-label', imena.length ? `Uzeto: ${imena.join(', ')}${prednost > 0 ? `, prednost ${prednost}` : ''}` : 'Ništa nije uzeto');
    }
  }

  function ispisiPoteze() {
    const ol = $('.sah-potezi');
    if (!san.length) { ol.innerHTML = `<li class="sah-prazno">${mec && !mec.kraj && mec.pocetak === POCETAK ? (mec.ti ? 'Stari ja igra belim i počinje.' : 'Igraš belim, ti počinješ.') : ''}</li>`; return; }
    let h = '';
    san.forEach((s, i) => {
      const ply = i + prvaStrana;
      if (ply % 2 === 0 || i === 0) h += `${i ? '</li>' : ''}<li><span class="sah-br">${prviBroj + (ply >> 1)}.${ply % 2 ? '..' : ''}</span>`;
      h += `<span${i === san.length - 1 ? ' class="sah-zadnji"' : ''}>${s}</span>`;
    });
    ol.innerHTML = `${h}</li>`;
    ol.scrollLeft = ol.scrollWidth;
  }

  function prikaziKraj() {
    const k = mec.kraj, L = NIVOI[mec.nivo - 1], s = pod.stat[mec.nivo] || { pobede: 0, remiji: 0, porazi: 0 };
    const br = poz.strana ? poz.potez : poz.potez - 1; // broj poteza u kome je partija završena
    $('#sah-kraj-n').textContent = { pobeda: 'Pobeda', poraz: 'Poraz', remi: 'Remi' }[k.ishod];
    $('.sah-razlog').textContent = {
      mat: k.ishod === 'pobeda' ? `Mat u ${br}. potezu.` : `Stari ja te je matirao u ${br}. potezu.`,
      predaja: 'Predao si meč.',
      pat: 'Pat: nema dozvoljenog poteza, a kralj nije u šahu.',
      ponavljanje: 'Isti položaj se ponovio tri puta.',
      pedeset: '50 poteza bez uzimanja i bez poteza pešakom.',
      materijal: 'Nijedna strana nema dovoljno figura za mat.',
    }[k.razlog] || '';
    $('.sah-skor').textContent = `${L.ime}: ${mnozina(s.pobede, ['pobeda', 'pobede', 'pobeda'])}, ${mnozina(s.remiji, ['remi', 'remija', 'remija'])}, ${mnozina(s.porazi, ['poraz', 'poraza', 'poraza'])}.`;
    const dalje = $('.sah-kraj .sah-glavno');
    const sledeci = k.ishod === 'pobeda' && mec.nivo < 8;
    dalje.dataset.sah = sledeci ? 'sledeci' : 'ponovo';
    dalje.textContent = sledeci ? `Igraj nivo ${mec.nivo + 1}` : 'Ponovo';
  }

  // ---- tok partije ----
  function posle(animiraj) {
    legalni = poz.legalniPotezi();
    mec.fen = poz.fen();
    sacuvaj();
    postaviFigure(animiraj);
    if (!mec.kraj) {
      const st = poz.stanje();
      if (st) { zavrsi(st); return; }
      if (poz.strana !== mec.ti) potezMotora();
    }
    osvezi();
  }

  function odigraj(m) {
    san.push(poz.san(m));
    mec.potezi.push(poz.uci(m));
    poz.igraj(m);
    izabrano = -1;
    posle(true);
  }

  function zavrsi(razlog, tiho = false) {
    const pobednik = razlog === 'mat' ? poz.strana ^ 1 : razlog === 'predaja' ? mec.ti ^ 1 : -1;
    const ishod = pobednik < 0 ? 'remi' : pobednik === mec.ti ? 'pobeda' : 'poraz';
    mec.kraj = { ishod, razlog };
    razmislja = false;
    const s = pod.stat[mec.nivo] || (pod.stat[mec.nivo] = { pobede: 0, remiji: 0, porazi: 0 });
    s[ishod === 'pobeda' ? 'pobede' : ishod === 'remi' ? 'remiji' : 'porazi']++;
    sacuvaj();
    try { naKraj({ ishod, nivo: mec.nivo, potezi: Math.ceil(mec.potezi.length / 2) }); } catch (g) { console.error(g); }
    if (tiho) return;
    izabrano = -1;
    osvezi();
    najavi(`${$('#sah-kraj-n').textContent}. ${$('.sah-razlog').textContent}`);
    $('#sah-kraj-n').focus({ preventScroll: true });
  }

  function noviMec(nivo, boja) {
    prekiniMotor();
    potvrda(false);
    pod.izbor = { nivo, boja };
    const ti = boja === 'crni' ? 1 : boja === 'beli' ? 0 : Math.random() < 0.5 ? 0 : 1;
    mec = pod.mec = { pocetak: POCETAK, potezi: [], fen: POCETAK, nivo, ti, kraj: null };
    poz = new Poz(); san = []; izabrano = -1; prvaStrana = 0; prviBroj = 1;
    $('.sah-novi').hidden = true;
    const okreni = okrenuto !== (ti === 1);
    if (okreni) nacrtajPolja();
    posle(!okreni); // ista strana table: figure se vrate na početna polja
    fokusiraj(fokus, true);
  }

  // partija iz skladišta: potezi se odigraju ispočetka (to je i provera); ako ne prođu, ostaje bar FEN
  function obnovi() {
    const m = pod.mec;
    if (!m) return false;
    try {
      if (!Array.isArray(m.potezi) || m.potezi.length > 5000 || !(m.nivo >= 1 && m.nivo <= 8) || (m.ti !== 0 && m.ti !== 1)) throw new Error('zapis');
      const p = new Poz(typeof m.pocetak === 'string' ? m.pocetak : POCETAK), s = [];
      for (const u of m.potezi) { const x = p.izUci(u); if (!x) throw new Error(u); s.push(p.san(x)); p.igraj(x); }
      poz = p; san = s;
    } catch {
      try { poz = new Poz(m.fen); san = []; m.pocetak = m.fen; m.potezi = []; } catch { pod.mec = null; return false; }
    }
    m.nivo = Math.round(m.nivo);
    if (m.kraj && !(m.kraj && ['pobeda', 'poraz', 'remi'].includes(m.kraj.ishod))) m.kraj = null;
    mec = m;
    const p0 = new Poz(mec.pocetak || POCETAK);
    prvaStrana = p0.strana; prviBroj = p0.potez;
    return true;
  }

  // ---- motor: u radniku (sah-radnik.js), a ako radnik ne može da se napravi, na glavnoj niti posle kratke pauze ----
  function motor(pocetak, potezi, nivo) {
    return new Promise((resolve) => {
      const naGlavnoj = () => tajmer(() => {
        let r = null;
        try { r = izaberiPotez(pocetak, potezi, nivo); } catch (g) { console.error(g); }
        resolve(r);
      }, 40);
      if (radnik === undefined) {
        try {
          radnik = new Worker(new URL('sah-radnik.js', SKRIPTA || location.href));
          radnik.onmessage = (e) => {
            const c = cekaju.get(e.data && e.data.id);
            if (!c) return;
            cekaju.delete(e.data.id);
            if ('greska' in e.data) c.naGlavnoj(); else c.resolve(e.data.rezultat);
          };
          radnik.onerror = (e) => { // radnik se nije učitao: ova i sledeće pretrage idu na glavnoj niti
            e.preventDefault();
            if (radnik) radnik.terminate();
            radnik = null;
            for (const c of cekaju.values()) c.naGlavnoj();
            cekaju.clear();
          };
        } catch { radnik = null; }
      }
      if (!radnik) { naGlavnoj(); return; }
      const id = ++poruka;
      cekaju.set(id, { resolve, naGlavnoj });
      radnik.postMessage({ id, pocetak, potezi, nivo });
    });
  }

  function potezMotora() {
    const id = ++zahtev, pocetak = Date.now();
    razmislja = true;
    motor(mec.pocetak || POCETAK, mec.potezi.slice(), mec.nivo).then((r) => {
      if (id !== zahtev || ugaseno) return;
      if (!kontejner.isConnected) { zaustavi(); return; }
      const m = (r && r.potez && poz.izUci(r.potez)) || legalni[0];
      // i brz odgovor sačeka malo, da se tvoj potez vidi pre odgovora
      const pauza = r && r.izvor === 'knjiga' ? 650 + Math.random() * 450 : 420;
      tajmer(() => {
        if (id !== zahtev || ugaseno) return;
        razmislja = false;
        const zapis = poz.san(m);
        odigraj(m);
        if (!mec.kraj) najavi(`Stari ja: ${zapis}.${poz.uSahu() ? ' Šah.' : ''}`);
      }, Math.max(0, pauza - (Date.now() - pocetak)));
    });
  }

  function prekiniMotor() {
    zahtev++;
    razmislja = false;
    if (cekaju.size && radnik) { radnik.terminate(); radnik = undefined; } // usred računa: sledeći potez dobija novog radnika
    cekaju.clear();
    tajmeri.forEach((t) => clearTimeout(t));
    tajmeri.clear();
  }

  function zaustavi() {
    if (ugaseno) return;
    prekiniMotor();
    ugaseno = true;
    if (radnik) radnik.terminate();
    radnik = null;
  }

  // ---- dodir na tablu ----
  function klik(p) {
    fokusiraj(p, false);
    if (!mec || mec.kraj || razmislja || poz.strana !== mec.ti || !pretvori.hidden) return;
    if (izabrano >= 0) {
      const mm = legalni.filter((m) => (m & 127) === izabrano && ((m >> 7) & 127) === p);
      if (mm.length > 1) { ponudiPretvaranje(mm); return; }
      if (mm.length) { potvrda(false); odigraj(mm[0]); return; }
    }
    const f = poz.b[p];
    izabrano = f && f >> 3 === mec.ti && izabrano !== p ? p : -1;
    osveziOznake();
  }

  function ponudiPretvaranje(mm) {
    const red = pretvori.firstElementChild;
    red.innerHTML = [DA, TO, LO, SK].map((t) => `<button type="button" data-pr="${t}" aria-label="${IME_FIGURE[t][0].toUpperCase()}${IME_FIGURE[t].slice(1)}">${svgFigure(t | (mec.ti << 3))}</button>`).join('');
    pretvori.hidden = false;
    pretvori.onclick = (e) => {
      const b = e.target.closest('[data-pr]');
      pretvori.hidden = true;
      if (b) { potvrda(false); odigraj(mm.find((m) => ((m >> 14) & 7) === +b.dataset.pr)); } else if (polja[izabrano]) polja[izabrano].focus();
    };
    red.firstElementChild.focus();
  }

  function potvrda(da) {
    $('.sah-osnovne').hidden = da;
    $('.sah-potvrda').hidden = !da;
    if (da) $('[data-sah="ne"]').focus();
  }

  function otvoriNovi() {
    potvrda(false);
    const n = pod.izbor.nivo;
    $(`input[name="sah-nivo"][value="${n}"]`).checked = true;
    $(`input[name="sah-boja"][value="${pod.izbor.boja}"]`).checked = true;
    opisNivoa();
    $('.sah-upozorenje').hidden = !uToku();
    $('[data-sah="nazad"]').hidden = !mec;
    $('.sah-novi').hidden = false;
    osvezi();
    $('#sah-novi-n').focus({ preventScroll: true });
  }

  function opisNivoa() {
    const n = +$('input[name="sah-nivo"]:checked').value, s = pod.stat[n];
    const [ime, opis, skor] = $('.sah-opis').children;
    ime.textContent = NIVOI[n - 1].ime;
    opis.textContent = OPIS_NIVOA[n - 1];
    skor.textContent = s && s.pobede + s.remiji + s.porazi ? `Do sada: ${mnozina(s.pobede, ['pobeda', 'pobede', 'pobeda'])}, ${mnozina(s.remiji, ['remi', 'remija', 'remija'])}, ${mnozina(s.porazi, ['poraz', 'poraza', 'poraza'])}.` : 'Na ovom nivou još nisi igrao.';
  }

  const AKCIJE = {
    zatvori: () => { const d = kontejner.closest('dialog'); if (d) d.close(); else zaustavi(); },
    vrati: () => {
      if (!mozeVratiti()) return;
      const koliko = poz.strana === mec.ti ? 2 : 1; // tvoj potez i odgovor Starog ja, ili samo tvoj dok on razmišlja
      prekiniMotor();
      potvrda(false);
      for (let i = 0; i < koliko; i++) { poz.vrati(); mec.potezi.pop(); san.pop(); }
      izabrano = -1;
      posle(true);
    },
    predaj: () => { if (mec && !mec.kraj) potvrda(true); },
    ne: () => potvrda(false),
    predajem: () => { potvrda(false); if (mec && !mec.kraj) { prekiniMotor(); zavrsi('predaja'); } },
    novi: otvoriNovi,
    nazad: () => { $('.sah-novi').hidden = true; osvezi(); fokusiraj(fokus); },
    igraj: () => {
      const nivo = +$('input[name="sah-nivo"]:checked').value, boja = $('input[name="sah-boja"]:checked').value;
      if (uToku()) { prekiniMotor(); zavrsi('predaja', true); }
      noviMec(nivo, boja);
    },
    ponovo: () => noviMec(mec.nivo, pod.izbor.boja),
    sledeci: () => noviMec(Math.min(8, mec.nivo + 1), pod.izbor.boja),
  };

  kontejner.addEventListener('click', (e) => {
    const el = e.target.closest('[data-sah]');
    if (el && !el.disabled && AKCIJE[el.dataset.sah]) AKCIJE[el.dataset.sah]();
  });
  kontejner.addEventListener('change', (e) => { if (e.target.name === 'sah-nivo') opisNivoa(); });
  mreza.addEventListener('click', (e) => { const el = e.target.closest('.sah-polje'); if (el) klik(+el.dataset.p); });
  mreza.addEventListener('keydown', (e) => {
    const smer = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    const el = e.target.closest('.sah-polje');
    if (!smer || !el) return;
    e.preventDefault();
    const p = +el.dataset.p, o = okrenuto ? 7 : 0;
    const vr = Math.min(7, Math.max(0, Math.abs(o - (p >> 4)) + smer[0])), vk = Math.min(7, Math.max(0, Math.abs(o - (p & 7)) + smer[1]));
    fokusiraj(Math.abs(o - vr) * 16 + Math.abs(o - vk));
  });
  kontejner.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!pretvori.hidden) { pretvori.hidden = true; if (polja[izabrano]) polja[izabrano].focus(); }
    else if (!$('.sah-potvrda').hidden) potvrda(false);
    else if (izabrano >= 0) { izabrano = -1; osveziOznake(); }
    else return;
    e.preventDefault(); // Escape ovde ne zatvara ceo prozor
  });

  if (obnovi()) {
    nacrtajPolja();
    postaviFigure(false);
    legalni = poz.legalniPotezi();
    if (!mec.kraj) {
      const st = poz.stanje();
      if (st) zavrsi(st, true);
      else if (poz.strana !== mec.ti) potezMotora();
    }
    osvezi();
  } else {
    nacrtajPolja();
    postaviFigure(false);
    otvoriNovi();
  }
  return { zaustavi };
}

// Za node (testovi) i radnik: pravila i motor; za stranu još i ekran (Sah.pokreni).
const Sah = { Poz, POCETAK, NIVOI, KNJIGA, izaberiPotez, trazi, perft, imePolja, MAT, MAT_GR, pokreni };
if (typeof module !== 'undefined') module.exports = Sah;
koren.Sah = Sah;
})(typeof self !== 'undefined' ? self : globalThis);
