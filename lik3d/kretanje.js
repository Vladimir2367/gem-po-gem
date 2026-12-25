// Kretanje po terenu: hod, trčanje, korak u stranu, doskok pred udarac i proklizavanje. Sve je funkcija vremena i pređenog puta, pa isti
// trenutak uvek daje istu sliku (film, usporeni snimak). Hod i trčanje su iz koraci.js, ostalo je izvedeno iz poza u lik3d.js.
import { izKoraka, izmedju, poza, traka, ucitajHod } from './lik3d.js';
import { HOD, TRK } from './koraci.js';

export const mek = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
const D = Math.PI / 180, frakc = (x) => x - Math.floor(x);
let tkanina = false; // dok se tkanina za korak ne učita, hoda se u naborima mirnog stajanja
export const spremiHod = async (pun = false) => { const d = await ucitajHod(pun); tkanina = 'h0' in (d.geo.majica.userData.poze || {}); return d; };
const CIKLUS = { hod: ['h', HOD], trk: ['t', TRK] };
const SREDINA = {}; // srednje mesto šaka u ciklusu, da se u kraćem koraku mahanje smanji oko njega
/** Poza u trenutku `f` (0–1) dvokoraka; `nacin` je 'hod' ili 'trk'; `d` je dužina koraka (1 = ceo). */
export function korak(nacin, f, d = 1) {
  const [slovo, C] = CIKLUS[nacin], x = frakc(f) * 16, i = Math.floor(x), p = izmedju(poza(izKoraka(C, i)), poza(izKoraka(C, (i + 1) % 16)), x - i), y = frakc(f) * 8, j = Math.floor(y); if (d !== 1) skrati(p, nacin, d); p.t = tkanina ? { [slovo + j]: 1 - (y - j), [slovo + (j + 1) % 8]: y - j } : { stoji: 1 }; return p;
}
/** Kraći korak: noge manje napred i nazad (tačno koliko i telo pređe, pa stopalo ne klizi), peta i ruke manje mašu. */
function skrati(p, nacin, d) {
  const C = CIKLUS[nacin][1], s = SREDINA[nacin] ||= ['dR', 'dL'].map((k) => [0, 1, 2].map((a) => C.p.reduce((z, _, i) => z + izKoraka(C, i)[k][a], 0) / C.p.length)), h = .35 + .65 * Math.min(1, d);
  for (const n of ['nR', 'nL']) { p[n][2] *= d; if (p[n][1] > .17) p[n][1] = .17 + (p[n][1] - .17) * h; }
  ['dR', 'dL'].forEach((k, i) => { p[k] = p[k].map((v, a) => s[i][a] + (v - s[i][a]) * h); });
}
const PUT = { hod: HOD.put, trk: TRK.put, bok: .62 };
/** Korak u stranu, licem ka mreži: vodeća noga iskorači, druga je sustigne. `smer` 1 = na njegovu levu stranu. */
export function bok(f, smer, osnova = 'spreman') {
  const p = poza(osnova), L = PUT.bok, a = frakc(f), e = (u) => mek(0, 1, u), vodi = L * (e(a / .5) - a), prati = L * (e((a - .5) / .5) - a), [V, P] = smer > 0 ? ['nL', 'nR'] : ['nR', 'nL'], dV = a < .5 ? Math.sin(Math.PI * a * 2) : 0, dP = a >= .5 ? Math.sin(Math.PI * (a * 2 - 1)) : 0;
  p[V][0] += smer * vodi; p[P][0] += smer * prati; p[V][1] += .085 * dV; p[P][1] += .085 * dP; p[V + 'y'][1] += 16 * dV; p[P + 'y'][1] += 22 * dP; p[P + 'y'][2] += 14 * dP; p.k[0] += smer * .035; p.k[1] += -.030 + .042 * Math.abs(Math.sin(2 * Math.PI * a)); p.kR[2] -= smer * 3.5; p.gr[2] += smer * 2.5; p.dL[1] += .02 * Math.sin(2 * Math.PI * a * 2); p.dR[1] += .02 * Math.sin(2 * Math.PI * a * 2 + 1); return p;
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

// ---------- udarci, u vremenu od pogotka ----------
// Mere su sa snimaka pravih tenisera (alati/pokreti/teniseri.py): od najdaljeg zamaha do pogotka 0,36 s kod forhenda i 0,42 s kod bekhenda, izmah oko 0,3 s.
const UDARAC = {
  forhend: [[-.62, 'fpri'], [-.35, 'fpri'], [0, 'fudar'], [.27, 'fkraj'], [.42, 'fkraj'], [.92, 'spreman']],
  bekhend: [[-.66, 'bpri'], [-.40, 'bpri'], [0, 'budar'], [.25, 'bkraj'], [.40, 'bkraj'], [.92, 'spreman']],
  promasaj: [[-.46, 'spreman'], [-.34, 'spreman'], [0, 'zakasni'], [.30, 'zakasni'], [.95, 'spreman']], promasajL: [[-.56, 'bpri'], [-.34, 'bpri'], [0, 'budar'], [.22, 'budar'], [.95, 'spreman']],
};
export const ZAMAH = { forhend: .35, bekhend: .40 }; // koliko pre pogotka reket kreće napred

/**
 * Igrač na terenu: gde je, kuda ide i šta radi. `lice` je ugao kojim gleda (0 = ka kameri), `vis` je veličina.
 * Vreme je vreme scene u sekundama; planovi se zadaju unapred, a kadar(t) samo pročita gde je u tom trenutku.
 */
export class Igrac {
  constructor(lik, { x = 0, z = 0, lice = 0, vis = 1, osnova = 'spreman' } = {}) {
    Object.assign(this, { lik, x, z, x0: x, z0: z, lice, vis, osnova, v: 0, putevi: [], udarci: [], skokovi: [], pokret: null, klizi: 0, nemir: Math.random() * 6 }); lik.grupa.scale.setScalar(vis);
    this.reket = {}; for (const [v, p] of [['forhend', 'fudar'], ['bekhend', 'budar'], ['servis', 'udar']]) { const q = poza(p); lik.postavi(q, true); lik.grupa.updateMatrixWorld(true); this.reket[v] = lik.vrhReketa(.44).multiplyScalar(vis); } // gde je glava reketa u trenutku pogotka
  }
  /** Mesto pogotka u svetu kad stoji na `x`: [x, y, z]. */
  mesto(vrsta, x, z = this.z) { const r = this.reket[vrsta], c = Math.cos(this.lice), s = Math.sin(this.lice); return [x + r.x * c + r.z * s, r.y, z - r.x * s + r.z * c]; }
  /** Gde treba da stane da bi lopticu na `lx` pogodio tim udarcem. */
  stani(vrsta, lx) { const [a] = this.mesto(vrsta, 0); return lx - a; }
  /** Idi do (x, z) od trenutka `od` do `dok`. Način se bira po putu i brzini ('bok', 'trk', 'hod'); `ka` = kojom fazom koraka stiže; `ubrza` i `uspori` su delovi puta. */
  idi(x, { od, dok, z = this.z, nacin = null, ka = 0, ubrza = .30, uspori = .36 }) {
    this.putevi = this.putevi.filter((p) => p.od < od); const g = this.gde(od), dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz); this.x = x; this.z = z; dok = Math.max(dok, od + .12);
    const v = d / (dok - od); nacin ??= v > 1.7 || d > 1.7 ? 'trk' : 'bok'; const vis = this.vis, k = nacin === 'trk' ? Math.min(1.05, Math.max(.5, v / (4.1 * vis))) : nacin === 'hod' ? Math.min(1.12, Math.max(.8, v / vis)) : 1, n = d / (PUT[nacin] * vis * k); // u sporijem trku korak je kraći, a ne samo ređi; uvećan lik ima i veći korak
    this.putevi.push({ od, dok, x0: g.x, z0: g.z, dx, dz, d, k, nacin, n, f0: ka - n, a: g.v > .6 ? .05 : ubrza, b: uspori, smer: Math.atan2(dx, dz) }); if (this.putevi.length > 8) this.putevi.shift(); return this;
  }
  gde(t) {
    const p = this.putevi.findLast((q) => q.od <= t); if (!p) { const q = this.putevi[0]; return { x: q ? q.x0 : this.x0, z: q ? q.z0 : this.z0, v: 0, s: 1, p: null }; }
    const u = Math.min(1, Math.max(0, (t - p.od) / (p.dok - p.od))), { a, b } = p, V = 1 / (1 - (a + b) / 2), s = u < a ? V * u * u / (2 * a) : u < 1 - b ? V * (u - a / 2) : 1 - V * (1 - u) ** 2 / (2 * b), ds = u < a ? V * u / a : u < 1 - b ? V : V * (1 - u) / b;
    return { x: p.x0 + p.dx * s, z: p.z0 + p.dz * s, s, v: t < p.dok ? ds * p.d / (p.dok - p.od) : 0, p };
  }
  /** Pogodak u trenutku `kad` udarcem `vrsta`; klizi 0–1 koliko proklizi do loptice. 'promasaj' = ispruži se, a ne stigne. */
  udari(vrsta, kad, { klizi = 0, strana = vrsta === 'bekhend' ? 1 : -1 } = {}) { this.udarci = this.udarci.filter((u) => u.kad < kad - 1.2); this.udarci.push({ vrsta: vrsta === 'promasaj' && strana > 0 ? 'promasajL' : vrsta, kad, klizi, strana }); return this; }
  stoj(osnova) { this.osnova = osnova; return this; }
  /** Pokret od početka do kraja (slavlje, servis…): [[sekunda, poza], …] od trenutka `od`. */
  odigraj(k, od, drzi = false) { this.pokret = { k, od, drzi }; return this; }
  doskoci(kad) { this.skokovi = [...this.skokovi.filter((s) => s > kad - 6 && s < kad), kad]; return this; }
  postavi0(x, z = this.z) { Object.assign(this, { x, z, x0: x, z0: z, putevi: [], udarci: [], skokovi: [], pokret: null }); return this; }
  /** Poza i mesto u trenutku t. */
  kadar(t) {
    const { pokret } = this, g = this.gde(t), put = g.p; let p = this.miruje(t), skret = 0; this.v = g.v; this.klizi = 0;
    if (put && t < put.dok) {
      const f = put.f0 + put.n * g.s, lok = Math.atan2(Math.sin(put.smer - this.lice), Math.cos(put.smer - this.lice)), w = Math.min(1, g.v / (put.nacin === 'hod' ? .45 : 1.1));
      if (put.nacin === 'bok') p = izmedju(p, bok(f, Math.sin(lok) >= 0 ? 1 : -1, this.osnova === 'spreman' ? 'spreman' : this.osnova), w);
      else { p = izmedju(p, korak(put.nacin, f, put.k), w); skret = lok * mek(put.od - .02, put.od + .24, t) * (1 - mek(put.dok - .30, put.dok - .02, t)); const gl = Math.max(-75, Math.min(75, -skret / D)) * (this.gleda ?? 1); p.gl[1] += gl * .46; p.vr[1] += gl * .20; p.gr[1] += gl * .13; } // telo gleda kuda trči, a glava prati lopticu
    }
    for (const u of this.udarci) {
      const r = t - u.kad, T = UDARAC[u.vrsta], a = T[0][0], w = mek(a - .06, T[1][0] - .04, r) * (1 - mek(.44, .88, r)); if (r > 1 || w < .001) continue;
      const q = traka(T, r); if (u.klizi) { const k = u.klizi * mek(-.42, -.12, r) * (1 - mek(.24, .62, r)); kliz(q, u.strana, k); this.klizi = r > -.32 && r < .26 ? k : 0; } p = izmedju(p, q, w); skret *= 1 - w;
    }
    if (pokret) { const r = t - pokret.od, kr = pokret.k.at(-1)[0]; if (r > kr && !pokret.drzi) this.pokret = null; else if (r >= 0) p = izmedju(p, traka(pokret.k, Math.min(r, kr)), mek(0, .16, r)); }
    for (const s of this.skokovi) doskok(p, (t - s + .16) / .50);
    return { p, x: g.x, z: g.z, y: this.lice + skret };
  }
  miruje(t) { const p = poza(this.osnova), s = Math.sin(t * 4.6 + this.nemir), d = Math.sin(t * 1.6 + this.nemir), sp = this.osnova === 'spreman'; p.k[1] += (sp ? .013 : .003) * s; p.k[0] += (sp ? .022 : .010) * Math.sin(t * 2.3 + this.nemir); p.kR[2] -= (sp ? 1.8 : 1) * Math.sin(t * 2.3 + this.nemir); p.gr[0] -= .8 * d; p.gl[1] += 2 * Math.sin(t * .7 + this.nemir); return p; }
  /** Postavi 3D lika prema kadru iz kadar(). */
  postavi(k, koraka = 0) { const g = this.lik.grupa; g.position.set(k.x, 0, k.z); g.rotation.y = k.y; this.lik.postavi(koraka ? { ...k.p, t: grublje(k.p.t, koraka) } : k.p); }
}
