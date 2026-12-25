// Živ teren na strani Meč: ti i Stari ja odigrate svaki poen, a između poena odbijaš lopticu i čekaš. Isti teren i isti pokreti kao u duelu (teren3d.js).
import { ODBIJANJE, POKRETI, odbijena } from './lik3d.js';
import { ON_Z, TI_Z, V3, slucajno, teren3d } from './teren3d.js';

const STAV = { nervozan: 'nervozan', zavaljen: 'zavaljen' }; // kako Stari ja čeka: po rezultatu, vidi raspolozenjeStarog()
export async function mec3d(platno, { slika, slikaZa, zvuk, raspolozenje = 'miran', ...izgled }) {
  const T = await teren3d(platno, slika, { ...izgled, zvuk, sredina: [.5, .41] }); if (!T) return null; const { ti, on } = T;
  let igra = false, servira = Math.random() < .5 ? ti : on, odmor = 0, poslednji = null, tajmer = 0; const stav = (r) => { on.stoj(STAV[r] || 'stoji'); };
  function miruj() { // loptica je u ruci, povremeno je dvaput odbije
    igra = false; T.kamera('mirno', 1, null, 1.6); T.uRuci(ti); ti.stoj('ceka'); stav(raspolozenje); T.stedi = true; clearTimeout(tajmer); tajmer = setTimeout(odbij, slucajno(2600, 6500));
  }
  function odbij() {
    clearTimeout(tajmer); if (igra || !T.vidi || document.hidden) { tajmer = setTimeout(odbij, 4000); return; } const od = T.sat, k = POKRETI.odbija.map(([t, p, ...z]) => [t, p === 'stoji' ? 'ceka' : p, ...z]), v = new V3(); let iz = null;
    ti.odigraj(k, od); T.poseban({ od, T: 3.7, put: (u, p) => { const r = ODBIJANJE.find(([a, b]) => u >= a && u < b), g = ti.lik.grupa; g.updateMatrixWorld(true); const c = ti.lik.uSaci('l', .0551, .0550, .0140); if (!r) { iz = null; p.copy(g.localToWorld(c)); return; } iz ??= c.clone(); const o = { position: v }; odbijena(o, (u - r[0]) / (r[1] - r[0]), iz, c); p.copy(g.localToWorld(v)); } });
    T.kad(od + 3.7, () => { if (!igra) T.uRuci(ti); }); for (const [a, b] of ODBIJANJE) T.kad(od + a + (b - a) * .45, () => zvuk?.('odskok')); tajmer = setTimeout(odbij, slucajno(8000, 14000));
  }
  /** Odigra ceo poen koji osvaja `ko`; `udaraca` je dužina razmene. Obećanje se ispuni kad loptica padne, slavlje traje još malo. */
  async function poen(ko, { udaraca = 3 + Math.floor(Math.random() * 3), pao = () => {} } = {}) {
    igra = true; clearTimeout(tajmer); T.stedi = false; ti.stoj('spreman'); on.stoj('spreman'); const dobija = ko === 'ti' ? ti : on, S = servira, o0 = S === ti ? on : ti; servira = o0; const n = (udaraca % 2 === 1) === (S === dobija) ? udaraca : udaraca + 1; // poslednji udarac je onoga ko osvaja poen
    let t = T.sat + .1; if (Math.abs(ti.gde(T.sat).x - (S === ti ? .7 : 0)) > .2) { ti.idi(S === ti ? .7 : -.3, { od: t, dok: t + .6 }); t += .35; } on.idi(S === on ? -.7 : -.6, { od: t - .3, dok: t + .4 }); if (S === on) T.skloniLoptu();
    T.kamera('lopta', 1.10); let [c, a] = T.servis(S, t), o = S, lx, u; const xZa = (k) => (k === ti ? 2.3 : 3) * (Math.sign(lx || slucajno(-1, 1)) * -1) * slucajno(.45, 1);
    for (let i = 1; i < n; i++) { const sl = o === ti ? on : ti; lx = i === 1 ? slucajno(-1, 1) * (sl === ti ? 1.3 : 1.7) : xZa(sl); u = T.ka(o, c, a, { lx, T: i === 1 ? .88 : slucajno(1.02, 1.16), vrh: slucajno(.95, 1.5), prvi: i === 1 }); c = u.t; a = u.a; o = sl; }
    lx = xZa(o === ti ? on : ti); const pad = o === ti ? on : ti; poslednji = { ko, od: c - .72, pogodak: c }; T.poslednjiPogodak = c; const kr = T.kraj(o, c, a, { lx: lx * 1.05, T: .92 }); poslednji.dok = kr; poslednji.mesto = new V3(a.x + (lx * 1.12 - a.x) * .7, .01, a.z + ((pad.z + (o === ti ? -4.5 : 4.5)) - a.z) * .7);
    await T.doTrena(kr); pao(); T.publika?.reaguj(ko === 'ti' ? 'slavlje' : 'aplauz', ko === 'ti' ? 2.6 : 1.4, ko === 'ti' ? .9 : .3); const s = T.sat;
    dobija.odigraj([[0, 'spreman'], [.28, 'stisni'], [.55, 'slavi'], [.82, 'stisni'], [1.08, 'slavi'], [1.5, 'slavi'], [2.0, 'spreman']], s); if (dobija === ti) on.odigraj([[0, 'spreman'], [.5, 'nervozan'], [1.5, 'nervozan'], [2.0, 'spreman']], s + .15); T.kamera('tacka', ko === 'ti' ? 1.30 : 1.7, new V3(dobija.gde(s).x, 1.1, dobija.z), 2.0); await T.doTrena(s + 1.7);
  }
  const natrag = () => { const t = T.sat; ti.idi(0, { od: t, dok: t + 1.1, z: TI_Z }); on.idi(0, { od: t, dok: t + 1.2, z: ON_Z }); T.kamera('mirno', 1, null, 1.6); igra = false; T.kad(t + 1.15, () => { if (!igra) miruj(); }); }; // dok se vraćaju već može novi poen ili snimak
  T.kreni(); ti.x0 = -3.4; on.x0 = 4.4; ti.idi(0, { od: .1, dok: 1.6 }); on.idi(0, { od: .2, dok: 2.0 }); T.kad(1.7, () => { if (!igra) miruj(); });
  return {
    T, get igra() { return igra; }, get odigran() { return Boolean(poslednji); }, async poen(ko, o) { await poen(ko, o); natrag(); },
    /** Usporeni snimak poslednjeg poena. */
    async snimak() { if (!poslednji || igra) return; igra = true; clearTimeout(tajmer); T.stedi = false; T.poslednjiPogodak = poslednji.pogodak; await T.snimak(poslednji.od, poslednji.dok, poslednji.ko, slikaZa); natrag(); }, prekiniSnimak() { T.prekiniSnimak?.(); },
    /** Jastrebovo oko: kamera priđe tragu loptice; `presuda` se zove kad stane, a obećanje se ispuni kad se kamera vrati. */
    async oko(presuda) { if (!poslednji) return; igra = true; clearTimeout(tajmer); T.znak(poslednji.mesto, 3.4); T.kamera('tacka', 3.1, poslednji.mesto, 3.0); await T.doTrena(T.sat + 1.05); presuda(); await T.doTrena(T.sat + 1.5); natrag(); await T.doTrena(T.sat + .25); },
    raspolozenje(r) { raspolozenje = r; if (!igra) stav(r); }, vidi(da) { T.vidi = da; }, ugasi() { clearTimeout(tajmer); T.ugasi(); },
  };
}
