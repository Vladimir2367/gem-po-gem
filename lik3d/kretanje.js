// Kretanje po terenu: hod, trčanje, korak u stranu, doskok pred udarac i proklizavanje. Sve je funkcija vremena i pređenog puta, pa isti
// trenutak uvek daje istu sliku (film, usporeni snimak). Hod i trčanje su iz koraci.js, ostalo je izvedeno iz poza u lik3d.js.
import { ZAMASI, izKoraka, izmedju, poza, zamah, traka, ucitajHod } from './lik3d.js';
import { HOD, TRK } from './koraci.js';

export const mek = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
const D = Math.PI / 180, frakc = (x) => x - Math.floor(x);
let tkanina = false; // dok se tkanina za korak ne učita, hoda se u naborima mirnog stajanja
export const spremiHod = async (pun = false) => { const d = await ucitajHod(pun); tkanina = 'h0' in (d.geo.majica.userData.poze || {}); return d; };
const CIKLUS = { hod: ['h', HOD], trk: ['t', TRK] };
const SREDINA = {}; // srednje mesto šaka u ciklusu, da se u kraćem koraku mahanje smanji oko njega
/** Poza u trenutku `f` (0–1) dvokoraka; `nacin` je 'hod' ili 'trk'; `d` je dužina koraka (1 = ceo). */
export function korak(nacin, f, d = 1) {
  const [slovo, C] = CIKLUS[nacin], n = C.p.length, x = frakc(f) * n, i = Math.floor(x) % n, p = izmedju(poza(izKoraka(C, i)), poza(izKoraka(C, (i + 1) % n)), x - Math.floor(x)), y = frakc(f) * 8, j = Math.floor(y); if (d !== 1) skrati(p, nacin, d); p.t = nacin === 'trk' ? { mir: 1 } : tkanina ? { [slovo + j]: 1 - (y - j), [slovo + (j + 1) % 8]: y - j } : { stoji: 1 }; return p;
}
/** Kraći korak: noge manje napred i nazad (tačno koliko i telo pređe, pa stopalo ne klizi), peta i ruke manje mašu. */
function skrati(p, nacin, d) {
  const C = CIKLUS[nacin][1], s = SREDINA[nacin] ||= ['dR', 'dL'].map((k) => [0, 1, 2].map((a) => C.p.reduce((z, _, i) => z + izKoraka(C, i)[k][a], 0) / C.p.length)), h = .35 + .65 * Math.min(1, d);
  for (const n of ['nR', 'nL']) { p[n][2] *= d; if (p[n][1] > .17) p[n][1] = .17 + (p[n][1] - .17) * h; p[n + 'y'][1] *= h; }
  ['dR', 'dL'].forEach((k, i) => { p[k] = p[k].map((v, a) => s[i][a] + (v - s[i][a]) * h); });
}
const PUT = { hod: HOD.put, trk: TRK.put, bok: .62, ukr: 1.16 };
/** Korak u stranu, licem ka mreži: vodeća noga iskorači, druga je sustigne. `smer` 1 = na njegovu levu stranu. */
export function bok(f, smer, osnova = 'spreman', d = 1) {
  const p = poza(osnova), L = PUT.bok * d, a = frakc(f), e = (u) => mek(0, 1, u), vodi = L * (e(a / .5) - a), prati = L * (e((a - .5) / .5) - a), [V, P] = smer > 0 ? ['nL', 'nR'] : ['nR', 'nL'], dV = a < .5 ? Math.sin(Math.PI * a * 2) : 0, dP = a >= .5 ? Math.sin(Math.PI * (a * 2 - 1)) : 0;
  p[V][0] += smer * vodi; p[P][0] += smer * prati; p[V][1] += .085 * dV; p[P][1] += .085 * dP; p[V + 'y'][1] += 16 * dV; p[P + 'y'][1] += 22 * dP; p[P + 'y'][2] += 14 * dP; p.k[0] += smer * .035; p.k[1] += -.030 + .042 * Math.abs(Math.sin(2 * Math.PI * a)); p.kR[2] -= smer * 3.5; p.gr[2] += smer * 2.5; p.dL[1] += .02 * Math.sin(2 * Math.PI * a * 2); p.dR[1] += .02 * Math.sin(2 * Math.PI * a * 2 + 1); return p;
}
/** Ukršteni korak: povratak na sredinu licem ka mreži. Zadnja noga pređe ispred prednje, kukovi se okrenu ka smeru, a grudi ostanu ka protivniku. */
export function ukrsti(f, smer, osnova = 'spreman', d = 1) {
  const p = poza(osnova), a = frakc(f), Q = PUT.ukr * d / 4, e = (u) => mek(0, 1, u), [V, P] = smer > 0 ? ['nL', 'nR'] : ['nR', 'nL'], let_ = (u) => Math.sin(Math.PI * Math.min(1, Math.max(0, u)));
  const xP = a < .5 ? -Q + 2 * Q * e(a / .5) : Q - 2 * Q * (a - .5) / .5, xV = a < .5 ? Q - 2 * Q * a / .5 : -Q + 2 * Q * e((a - .5) / .5), gP = a < .5 ? let_(a / .5) : 0, gV = a >= .5 ? let_((a - .5) / .5) : 0;
  p[P][0] = smer * (xP + .02); p[P][2] = .05 + .13 * gP + .05 * (xP / Q); p[P][1] += .10 * gP; p[V][0] = smer * (xV + .06); p[V][2] = -.05 - .06 * gV; p[V][1] += .085 * gV;
  p[P + 'y'][0] += smer * 38; p[V + 'y'][0] += smer * 26; const odraz = (x) => 34 * mek(.35, 1, -x / Q); p[P + 'y'][1] += 16 * gP + (gP ? 0 : odraz(xP)); p[V + 'y'][1] += 14 * gV + (gV ? 0 : odraz(xV)); for (const [n, x, g] of [[P, xP, gP], [V, xV, gV]]) if (!g) { const o = odraz(x); p[n + 'y'][2] = o * .85; p[n][1] += .118 * Math.sin(o * D); }
  const tr = Math.cos(2 * Math.PI * (a - .06)); p.kR[1] += smer * (34 + 9 * -tr); p.l1[1] -= smer * 8; p.l2[1] -= smer * 9; p.gr[1] -= smer * (11 + 5 * -tr); p.kR[2] -= smer * 5; p.k[1] += -.012 + .030 * Math.abs(Math.sin(2 * Math.PI * a)); p.k[0] += smer * .02; for (const k of ['dR', 'dL']) { p[k][0] += smer * .03 * tr; p[k][1] += .02 * Math.sin(4 * Math.PI * a + 1); } return p;
}
/** Doskok u trenutku protivnikovog udarca: mali skok, pa širok i nizak doček. u 0–1. Menja datu pozu. */
export function doskok(p, u) {
  if (u <= 0 || u >= 1) return p; const g = Math.sin(Math.PI * Math.min(1, u / .52)), d = mek(.46, .62, u) * (1 - mek(.70, 1, u)), s = .055 * mek(.1, .5, u) * (1 - mek(.75, 1, u));
  p.k[1] += .085 * (u < .52 ? g : 0) - .070 * d; p.nR[1] += .075 * (u < .52 ? g : 0); p.nL[1] += .075 * (u < .52 ? g : 0); p.nR[0] -= s; p.nL[0] += s; for (const n of ['nRy', 'nLy']) { p[n][1] += 26 * (u < .52 ? g : 0); p[n][2] += 12 * (u < .52 ? g : 0); } p.dL[1] -= .03 * d; p.dR[1] -= .03 * d; return p;
}
/** Proklizavanje: noga na strani loptice ide daleko u stranu i klizi celim đonom, druga ostaje iza na prstima. `strana` 1 = njegova leva; w = koliko. */
export function kliz(p, strana, w) {
  if (w < .002) return p; const [V, P] = strana > 0 ? ['nL', 'nR'] : ['nR', 'nL'], s = strana, m = (k, a) => { p[k] = p[k].map((v, i) => mix(v, a[i], w)); };
  m(V, [s * .60, .098, .13]); m(V + 'k', [s * .95, 0, .60]); m(V + 'y', [s * 46, 2, 0]); m(P, [-s * .20, .165, -.26]); m(P + 'k', [-s * .02, -.35, 1]); m(P + 'y', [-s * 4, 46, 34]); p.k[0] += s * .085 * w; p.k[1] = mix(p.k[1], -.215, w); p.kR[2] += s * 7 * w; p.l1[2] -= s * 5 * w; p.gr[2] -= s * 5 * w; return p;
}

/** Udeli nabora zaokruženi na 1/n: kad je igrač daleko, tkanina se ne računa i ne šalje grafici u svakoj slici, a razlika se ne vidi. */
export function grublje(t, n) { const o = {}; let zb = 0, naj = null; for (const k in t) { const v = Math.round(t[k] * n) / n; if (v) o[k] = v; zb += v; if (naj === null || t[k] > t[naj]) naj = k; } o[naj] = (o[naj] || 0) + 1 - zb; return o; }

// ---------- udarci: gusti pokreti iz zamasi.js (alati/pokreti/zamasi.py), u vremenu od pogotka ----------
// [pokret, od, pun, pusta, gotov]: kad zamah preuzme telo i kad ga vrati; pre `pun` i posle `pusta` noge i ruke se mešaju sa korakom ili stavom
const UDARAC = { forhend: ['forhend', -1.02, -.74, .60, .98], bekhend: ['bekhend', -1.02, -.74, .60, .98], servis: ['servis', -1.75, -1.45, .95, 1.4], promasaj: ['forhend', -.92, -.62, .34, .80], promasajL: ['bekhend', -.92, -.62, .34, .80] };
/** Udarac po imenu pokreta: 'forhendV', 'bekhendSlajs'… vladaju se kao njihova osnova. */
const udarac = (v) => UDARAC[v] || [v, ...UDARAC[v.startsWith('bekhend') ? 'bekhend' : 'forhend'].slice(1)];
export const ZAMAH = { forhend: .35, bekhend: .40 }; // koliko pre pogotka reket kreće napred
export const BACA = -.80; // kad kod servisa loptica napusti ruku

const ZALET = .24;
const RUKE = ['dR', 'dL'], SMEROVI = ['dRe', 'dRo', 'dRn', 'dLe', 'dLd', 'dLn', 'nRk', 'nLk'], obrni = (v, c, s) => [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s];
/** Ista poza gledana iz tela zakrenutog za `a` (radijani): u svetu ruke i grudi ostaju gde su bile. */
function zakreni(q, a) { if (Math.abs(a) < .001) return q; const c = Math.cos(-a), s = Math.sin(-a), g = a / D; for (const k of [...RUKE, ...SMEROVI, 'nR', 'nL', 'k']) q[k] = obrni(q[k], c, s); q.kR[1] -= g; q.nRy[0] -= g; q.nLy[0] -= g; return q; }
/** Udarac preko koraka: grudi, ruke i glava iz `q` (udeo w), noge i kukovi iz `q` samo koliko ne trči (udeo wn). */
function preko(p, q, w, wn) {
  const o = izmedju(p, q, w), n = izmedju(p, q, wn); for (const k of ['k', 'kR', 'nR', 'nRk', 'nRy', 'nL', 'nLk', 'nLy']) o[k] = n[k]; if (wn < w - .01) o.tn = n.t; // šorts i butine prate noge
  // kičma se uvrće meko do granice
  const grudi = q.kR[1] + q.l1[1] + q.l2[1] + q.gr[1], jos = 90 * Math.tanh((grudi - n.kR[1]) / 90); [['l1', .30], ['l2', .30], ['gr', .40]].forEach(([k, d]) => { o[k][1] = mix(p[k][1], jos * d, w); });
  for (const k of RUKE) o[k] = o[k].map((v, i) => v + (n.k[i] - mix(p.k[i], q.k[i], w)) * 1); return o;
}
/** Između dve poze iz zapisa (usporeni snimak), zajedno sa naborima šorca. */
export const medju = (a, b, u) => { const o = izmedju(a, b, u); if (a.tn || b.tn) o.tn = izmedju({ ...a, t: a.tn || a.t }, { ...b, t: b.tn || b.t }, u).t; return o; };

/**
 * Igrač na terenu: gde je, kuda ide i šta radi. `lice` je ugao kojim gleda (0 = ka kameri), `vis` je veličina.
 * Vreme je vreme scene u sekundama; planovi se zadaju unapred, a kadar(t) samo pročita gde je u tom trenutku.
 */
export class Igrac {
  constructor(lik, { x = 0, z = 0, lice = 0, vis = 1, osnova = 'spreman', ziva = true } = {}) {
    Object.assign(this, { lik, x, z, x0: x, z0: z, lice, vis, osnova, ziva, v: 0, putevi: [], udarci: [], skokovi: [], pokret: null, klizi: 0, nemir: Math.random() * 6 }); lik.grupa.scale.setScalar(vis);
    this.reket = {}; this.stope = null; for (const v of Object.keys(ZAMASI).filter((k) => /^(forhend|bekhend|servis)/.test(k))) { const q = zamah(v, 0); lik.postavi(q, true); lik.grupa.updateMatrixWorld(true); this.reket[v] = lik.vrhReketa(.44).multiplyScalar(vis); } // gde je glava reketa u trenutku pogotka
  }
  /** Mesto pogotka u svetu kad stoji na `x`: [x, y, z]. */
  mesto(vrsta, x, z = this.z) { const r = this.reket[vrsta], c = Math.cos(this.lice), s = Math.sin(this.lice); return [x + r.x * c + r.z * s, r.y, z - r.x * s + r.z * c]; }
  /** Gde treba da stane da bi lopticu na `lx` pogodio tim udarcem. */
  stani(vrsta, lx) { const [a] = this.mesto(vrsta, 0); return lx - a; }
  /** Idi do (x, z) od trenutka `od` do `dok`. Način se bira po putu i brzini ('bok', 'trk', 'hod'); `ka` = kojom fazom koraka stiže; `ubrza` i `uspori` su delovi puta. */
  idi(x, { od, dok, z = this.z, nacin = null, ka = 0, ubrza = .30, uspori = .36 }) {
    this.putevi = this.putevi.filter((p) => p.od < od); const g = this.gde(od), dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz); this.x = x; this.z = z; dok = Math.max(dok, od + .12);
    const v = d / (dok - od); nacin ??= v > 1.7 || d > 1.7 ? 'trk' : 'bok'; const vis = this.vis, k = nacin === 'trk' ? Math.min(1.05, Math.max(.5, v / (3.87 * vis))) : nacin === 'hod' ? Math.min(1.12, Math.max(.8, v / vis)) : nacin === 'ukr' ? Math.min(1.35, Math.max(.7, v / (2.5 * vis))) : Math.min(1.6, Math.max(.6, v / (1.9 * vis))), n = d / (PUT[nacin] * vis * k); // u sporijem trku korak je kraći, a ne samo ređi; uvećan lik ima i veći korak
    this.putevi.push({ od, dok, x0: g.x, z0: g.z, dx, dz, d, k, nacin, n, f0: ka - n, a: g.v > .6 ? .05 : ubrza, b: uspori, smer: Math.atan2(dx, dz) }); if (this.putevi.length > 24) this.putevi.shift(); return this;
  }
  /** Gde je u trenutku t. Kad promeni pravac usred trka, stari put se još `ZALET` sekundi pretače u novi: telo ima zalet, ne skoči. */
  gde(t, n = this.putevi.length) {
    let i = n - 1; while (i >= 0 && this.putevi[i].od > t) i--; if (i < 0) { const q = this.putevi[0]; return { x: q ? q.x0 : this.x0, z: q ? q.z0 : this.z0, v: 0, s: 1, p: null }; }
    const p = this.putevi[i], u = Math.min(1, Math.max(0, (t - p.od) / (p.dok - p.od))), { a, b } = p, V = 1 / (1 - (a + b) / 2), s = u < a ? V * u * u / (2 * a) : u < 1 - b ? V * (u - a / 2) : 1 - V * (1 - u) ** 2 / (2 * b), ds = u < a ? V * u / a : u < 1 - b ? V : V * (1 - u) / b;
    const g = { x: p.x0 + p.dx * s, z: p.z0 + p.dz * s, s, v: t < p.dok ? ds * p.d / (p.dok - p.od) : 0, p }; if (!i || t >= p.od + ZALET || this.putevi[i - 1].dok <= p.od) return g;
    const pre = this.gde(t, i), w = mek(p.od, p.od + ZALET, t); return { ...g, x: mix(pre.x, g.x, w), z: mix(pre.z, g.z, w), v: mix(pre.v, g.v, w), sv: g.v, pre, w };
  }
  /** Noge i telo u kretanju, preko poze `p`: { p, skret, trci } (koliko je telo zakrenuto kuda trči i koliko uopšte trči). */
  hoda(t, g, p0) {
    const put = g.p; if (!put) return { p: p0, skret: 0, trci: 0 }; if (g.pre) { const a = this.hoda(t, g.pre, p0), b = this.hoda(t, { ...g, pre: null, v: g.sv }, p0), y = mix(a.skret, b.skret, g.w); return { p: izmedju(zakreni(izmedju(a.p, a.p, 0), y - a.skret), zakreni(izmedju(b.p, b.p, 0), y - b.skret), g.w), skret: y, trci: mix(a.trci, b.trci, g.w) }; }
    if (t >= put.dok) return { p: p0, skret: 0, trci: 0 };
    let p, skret = 0; const f = put.f0 + put.n * g.s, lok = Math.atan2(Math.sin(put.smer - this.lice), Math.cos(put.smer - this.lice)), w = Math.min(1, g.v / (put.nacin === 'hod' ? .45 : 1.1)) * mek(put.od, put.od + .24, t);
    if (put.nacin === 'bok' || put.nacin === 'ukr') p = izmedju(p0, (put.nacin === 'ukr' ? ukrsti : bok)(f, Math.sin(lok) >= 0 ? 1 : -1, p0, put.k), w);
    else { p = izmedju(p0, korak(put.nacin, f, put.k), w); skret = lok * mek(put.od, put.od + .26, t) * (1 - mek(put.dok - .30, put.dok - .02, t)); const gl = Math.max(-75, Math.min(75, -skret / D)) * (this.gleda ?? 1); p.gl[1] += gl * .46; p.vr[1] += gl * .20; p.gr[1] += gl * .13; } // telo gleda kuda trči, a glava prati lopticu
    const brz = (x) => { const u = (x - put.od) / (put.dok - put.od), { a, b } = put, V = 1 / (1 - (a + b) / 2); return u <= 0 || u >= 1 ? 0 : (u < a ? V * u / a : u < 1 - b ? V : V * (1 - u) / b) * put.d / (put.dok - put.od); }, nag = Math.max(-9, Math.min(13, (brz(t + .06) - brz(t - .06)) / .12 * 1.1)) * mek(put.od, put.od + .15, t) * (1 - mek(put.dok - .12, put.dok, t)); if (put.nacin === 'bok' || put.nacin === 'ukr') p.kR[2] -= Math.sign(Math.sin(lok)) * nag * .6; else p.kR[0] += nag; // nagne se kad kreće, a zavali kad koči
    return { p, skret, trci: mek(put.od, put.od + .24, t) * (1 - mek(put.dok - .34, put.dok, t)) }; // noge prelaze u udarac dok koči, ne u jednoj slici kad stane
  }
  /** Pogodak u trenutku `kad` udarcem `vrsta`; klizi 0–1 koliko proklizi do loptice. 'promasaj' = ispruži se, a ne stigne. */
  udari(vrsta, kad, { klizi = 0, strana = vrsta.startsWith('bekhend') ? 1 : -1 } = {}) { this.udarci = this.udarci.filter((u) => u.kad < kad - 1.2); this.udarci.push({ vrsta: vrsta === 'promasaj' && strana > 0 ? 'promasajL' : vrsta, kad, klizi, strana }); return this; }
  /** Predomisli se u zamahu: poslednji udarac dobije drugi karakter ('Spin', 'Bomba', 'Slajs'), a reket i dalje stiže na isto mesto. Niska i visoka loptica ostaju kakve su. */
  karakter(k) { const u = this.udarci.at(-1), osn = u?.vrsta.replace(/O$/, ''); if (u && ZAMASI[osn + k]) { const a = this.reket[u.vrsta], b = this.reket[osn + k]; u.novi = { ime: osn + k, d: [a.x - b.x, a.y - b.y, a.z - b.z].map((v) => v / this.vis) }; } return this; }
  stoj(osnova) { this.osnova = osnova; return this; }
  /** Pokret od početka do kraja (slavlje…): ime iz zamasi.js ili [[sekunda, poza], …], od trenutka `od`. */
  odigraj(k, od, drzi = false, okret = 0) { this.pokret = { k, od, drzi, okret }; return this; } // okret: koliko se pri tom okrene (radijani), npr. ka tribinama
  doskoci(kad) { this.skokovi = [...this.skokovi.filter((s) => s > kad - 6 && s < kad), kad]; return this; }
  postavi0(x, z = this.z) { Object.assign(this, { x, z, x0: x, z0: z, putevi: [], udarci: [], skokovi: [], pokret: null }); return this; }
  /** Poza i mesto u trenutku t. */
  kadar(t) {
    const { pokret } = this, g = this.gde(t); let { p, skret, trci } = this.hoda(t, g, this.miruje(t)); this.v = g.v; this.klizi = 0;
    for (const s of this.skokovi) doskok(p, (t - s + .16) / .50); // pre udarca, pa ga udarac polako preuzme
    for (const u of this.udarci) {
      const r = t - u.kad, [ime, od, pun, pusta, gotov] = udarac(u.vrsta); if (r < od || r > gotov) continue; const w = mek(od, pun, r) * (1 - mek(pusta, gotov, r)), wn = w * (1 - trci);
      const rr = ime === 'servis' ? r : r * (1 + (r < 0 ? .07 : .10) * Math.sin(u.kad * (r < 0 ? 12.9 : 31.7))); let q = zamah(ime, rr); if (u.novi) { const n = zamah(u.novi.ime, rr), m = mek(-.42, -.10, r), g = Math.exp(-((r / .13) ** 2)); for (const k of ['dR', 'dL']) n[k] = n[k].map((v, i) => v + u.novi.d[i] * g); q = izmedju(q, n, m); } p = preko(p, zakreni(q, skret), w, wn); // nijedan udarac nije isti: priprema i izmah traju malo kraće ili duže, a pogodak je uvek u istom trenutku
      if (u.klizi) { const k = u.klizi * mek(-.42, -.12, r) * (1 - mek(.24, .62, r)); kliz(p, u.strana, k * .75); this.klizi = r > -.32 && r < .26 ? k : 0; }
    }
    if (pokret) { const ime = typeof pokret.k === 'string' && pokret.k, r = t - pokret.od, kr = ime ? ZAMASI[ime].od + (ZAMASI[ime].p.length - 1) / ZAMASI[ime].fps : pokret.k.at(-1)[0]; if (r > kr && !pokret.drzi) this.pokret = null; else if (r >= 0) p = izmedju(p, ime ? zamah(ime, Math.min(r, kr)) : traka(pokret.k, Math.min(r, kr)), mek(0, .16, r) * (pokret.drzi ? 1 : 1 - mek(kr - .16, kr, r))); if (r > 0 && r < kr && pokret.okret) skret += pokret.okret * mek(0, .46, r) * (1 - mek(kr - .55, kr, r)); }
    const k = { p, x: g.x, z: g.z, y: this.lice + skret }; if (this.meta && !this.pokret) this.gledaj_(k, t); this.stani_(k, t, g.p?.nacin === 'trk' && !g.pre && trci > .97 && t < g.p.dok); this.dt = this.pre_ === undefined || t < this.pre_ ? 0 : t - this.pre_; this.pre_ = t; return k;
  }
  /** Glava i oči prate lopticu (`meta`, mesto u svetu): vrat stigne za desetinku, oči odmah; do granica vrata. */
  gledaj_(k, t) {
    const { p } = k, m = this.meta, dx = m.x - k.x, dz = m.z - k.z, d = Math.hypot(dx, dz), grudi = k.y / D + p.kR[1] + p.l1[1] + p.l2[1] + p.gr[1], nagib = p.kR[0] + p.l1[0] + p.l2[0] + p.gr[0], h = 1.66 * this.vis + p.k[1] * this.vis, o = ((Math.atan2(dx, dz) / D - grudi + 540) % 360 + 360) % 360 - 180, blizu = mek(.25, .9, d), zelja = [Math.max(-72, Math.min(72, o)), Math.max(-34, Math.min(30, Math.atan2(h - m.y, Math.max(.6, d)) / D)) - nagib * .85];
    const g = this.glava ||= { t, a: p.vr[1] + p.gl[1], b: p.vr[0] + p.gl[0] }, dt = t - g.t; g.t = t; const e = dt < 0 || dt > .2 ? 1 : 1 - Math.exp(-dt * 9), sad = [p.vr[1] + p.gl[1], p.vr[0] + p.gl[0]], cilj = zelja.map((v, i) => mix(sad[i], v, .8 * blizu * (Math.abs(o) > 110 ? 0 : 1))); g.a += (cilj[0] - g.a) * e; g.b += (cilj[1] - g.b) * e;
    p.vr[1] = g.a * .42; p.gl[1] = g.a * .58; p.vr[0] = g.b * .40; p.gl[0] = g.b * .60; p.oc = [Math.max(-22, Math.min(22, cilj[0] - g.a)), Math.max(-14, Math.min(14, g.b - cilj[1])), p.oc?.[2] || 0];
  }
  /**
   * Stopala: dok nosi težinu, stopalo stoji zakucano na svom mestu u svetu, ma šta se mešalo iznad njega. Kad mu mesto pobegne, zakorači za njim.
   * Pamti prethodnu sliku, pa posle skoka kroz vreme kreće ispočetka.
   */
  stani_(k, t, trci) { // u punom trku se stopalo samo kotrlja po zemlji (trk.html), tu nema šta da se zakucava
    const { p } = k, m = this.vis, c = Math.cos(k.y), s = Math.sin(k.y), pre = this.stope, dt = pre ? t - pre.t : 9, novo = !pre || dt < -1e-6 || dt > .12, st = this.stope = novo ? { t, R: null, L: null } : pre; st.t = t;
    for (const S of ['R', 'L']) {
      const n = p['n' + S], y = p['n' + S + 'y'], X = k.x + (n[0] * c + n[2] * s) * m, Z = k.z + (n[2] * c - n[0] * s) * m, U = y[0] + k.y / D, stoji = !trci && n[1] < .128 && y[1] < 24 && !this.klizi, o = st[S] ||= { X, Z, U, na: stoji, dx: 0, dz: 0, du: 0, kor: 0, T: .01 };
      let du = 0; if (o.na) { du = ((o.U - U + 540) % 360) - 180; const beg = Math.hypot(o.X - X, o.Z - Z) / m; if (!stoji || beg > .15 || Math.abs(du) > 38) { Object.assign(o, { na: false, dx: o.X - X, dz: o.Z - Z, du, kor: 0, T: stoji ? .20 : .16, dize: stoji ? .055 : 0 }); } }
      if (!o.na) { o.kor += Math.max(0, dt > 1 ? 1 : dt); const u = Math.min(1, o.kor / o.T), w = 1 - u * u * (3 - 2 * u); o.X = X + o.dx * w; o.Z = Z + o.dz * w; o.U = U + o.du * w; n[1] += (o.dize || 0) * Math.sin(Math.PI * u); if (u >= 1 && stoji) Object.assign(o, { na: true, X, Z, U }); }
      const a = (o.X - k.x) / m, b = (o.Z - k.z) / m; n[0] = a * c - b * s; n[2] = b * c + a * s; y[0] = o.U - k.y / D;
    }
  }
  miruje(t) { if (this.osnova === 'spreman') return zamah('cekanje', t + this.nemir); const p = poza(this.osnova), s = Math.sin(t * 4.6 + this.nemir), d = Math.sin(t * 1.6 + this.nemir), sp = this.osnova === 'spreman'; p.k[1] += (sp ? .013 : .003) * s; p.k[0] += (sp ? .022 : .010) * Math.sin(t * 2.3 + this.nemir); p.kR[2] -= (sp ? 1.8 : 1) * Math.sin(t * 2.3 + this.nemir); p.gr[0] -= .8 * d; p.gl[1] += 2 * Math.sin(t * .7 + this.nemir); return p; }
  /** Postavi 3D lika prema kadru iz kadar(). */
  postavi(k, koraka = 0, dt = this.dt) { const g = this.lik.grupa; g.position.set(k.x, 0, k.z); g.rotation.y = k.y; this.lik.postavi(koraka ? { ...k.p, t: grublje(k.p.t, koraka), tn: k.p.tn && grublje(k.p.tn, koraka) } : k.p, false, this.ziva); if (this.ziva) this.lik.tkaj?.(dt); }
}
