// Duel dana u 3D-u, kao prenos uživo: ti sa leđa, Stari ja preko mreže, kamera prati lopticu, a dok biraš vreme skoro stane.
// Pravila su u duel.js; ovde se samo pokazuje ko gde stoji, ko udara i kuda lopta leti. Teren, igrači i loptica su u teren3d.js.
import { ON_Z, TI_Z, V3, slucajno, teren3d } from './teren3d.js';

const KOL = 3, KOL_TI = 2.15; // razmak delova terena u metrima, na njegovoj i na tvojoj strani
/** `protiv`: boje majice Starog ja, ili 'isto' kad nosi tvoju odeću. `slikaZa(kamera)` vraća <img> za usporeni snimak. */
export async function duel3d(platno, { slika, slikaZa, zvuk, ...izgled }) {
  const T = await teren3d(platno, slika, { ...izgled, zvuk }); if (!T) return null; const { ti, on } = T;
  let dolazi = null, kodMene = null, ziva = false, pocetakUdarca = 0; // dolazi = loptica ka njemu, kodMene = loptica ka tebi: { t, vrsta, a, lx }
  const x3 = (kol) => kol * KOL, xTi = (kol) => kol * KOL_TI, brzo = (T_) => T_ * .94;
  T.kreni(); ti.x0 = -3.2; on.x0 = 4.2; ti.idi(0, { od: .15, dok: 1.6 }); on.idi(0, { od: .3, dok: 2.1 }); // izlaze na teren trčeći

  /** Kratka razmena bez odluke: `n` udaraca naizmenično, počinje onaj ko je na redu. */
  function razmena(o, u, n) { for (let i = 0; i < n; i++) { const sl = o === ti ? on : ti, lx = (o === ti ? x3 : xTi)((i % 2 ? -1 : 1) * slucajno(.35, .95) * (u.lx > 0 ? -1 : 1)); u = T.ka(o, u.t, u.a, { lx, T: brzo(slucajno(1.05, 1.18)), vrh: slucajno(1.0, 1.5) }); o = sl; } return u; }
  return {
    /** Gde su na ekranu (px) tri dela protivničkog terena, za dugmad. */
    mesta: (kratko) => [-1, 0, 1].map((c) => T.naEkranu(x3(c), 0, kratko ? -14.6 : -20.4)),
    /** Nagneš se na stranu za koju misliš da udara. */
    pomeri(ko, kol) { const o = ko === 'ti' ? ti : on; T.tempo = .5; o.idi(ko === 'ti' ? kol * 1.1 : x3(kol), { od: T.sat, dok: T.sat + .35, nacin: 'bok' }); },
    /** Loptica stiže kod njega i on zamahne (vidi se forhend ili bekhend); posle servisa ili uz `jos` prvo se razigraju. */
    async sprema(forhend, jos = 0) {
      const vrsta = forhend ? 'forhend' : 'bekhend'; T.kamera('lopta', 1.10); T.tempo = 1; T.kapija = Infinity; let u = dolazi;
      if (!ziva) { ziva = true; const [t, a] = T.servis(on, T.sat + .1); u = T.ka(on, t, a, { lx: xTi(slucajno(-.8, .8)), T: .92, prvi: true }); u = T.ka(ti, u.t, u.a, { lx: x3(slucajno(-.8, .8)), T: brzo(1.12) }); u = razmena(on, u, jos * 2); } else if (jos) u = razmena(on, u, jos * 2);
      T.zurba = u.t - T.sat > 2.4 ? 1.12 : 1; await T.doTrena(u.t - 1.0); T.zurba = 1; const od = T.sat + .02, a = T.primi(on, { lx: u.lx, t: u.t, vrsta, od }); // tek sad se vidi čime udara
      u = dolazi = { ...u, a, vrsta }; T.naCilj?.(a); T.kapija = u.t - .20; await T.doTrena(u.t - .46);
    },
    /** Njegov udarac ka tvojoj koloni; vrati se kad je lopta kod tebe. `prosao`: stigneš prekasno. */
    async njegov(kol, prosao) {
      T.tempo = 1; T.kapija = Infinity; const { t, a } = dolazi, lx = xTi(kol) + slucajno(-.2, .2); T.kamera('lopta', 1.12); T.poslednjiPogodak = t; pocetakUdarca = t - .85;
      if (prosao) { const kr = T.kraj(on, t, a, { lx: xTi(kol || (Math.random() < .5 ? -.9 : .9)) * 1.12, T: .98 }); ziva = false; await T.doTrena(kr); return; }
      kodMene = T.ka(on, t, a, { lx, T: 1.12 }); T.kapija = kodMene.t - .20; await T.doTrena(kodMene.t - .62);
    },
    /** Tvoj udarac: ishod 'poen', 'greska', 'vratio'; vrsta karte menja let. Prvi u poenu je servis. */
    async moj(kol, karta, ishod) {
      T.tempo = 1; T.kapija = Infinity; let t, a; const prvi = !ziva; if (prvi) { ziva = true; ti.stoj('spreman'); [t, a] = T.servis(ti, T.sat + .05); } else ({ t, a } = kodMene); T.poslednjiPogodak = t; pocetakUdarca = t - .72;
      { const k = { bomba: 'Bomba', spin: 'Spin', skracena: 'Slajs' }[karta]; if (k && !prvi) ti.karakter(k); }
      const jako = karta === 'bomba', kratko = karta === 'skracena', L = { lx: x3(kol), T: jako ? .62 : kratko ? 1.25 : karta === 'spin' ? 1.14 : prvi ? .86 : .96, vrh: kratko ? 1.9 : jako ? .45 : karta === 'spin' ? 2 : prvi ? .12 : 1.1 }; T.kamera('igrac', prvi ? 1.75 : jako ? 1.95 : 1.8, null, prvi ? 2.2 : 4.6); T.kad(t + (jako ? .30 : .22), () => T.kamera('lopta', jako ? 1.16 : 1.10, null, 3.2)); // kamera priđe za udarac, pa ode za lopticom
      T.kad(t, () => { if (jako) T.trese(.013); T.meta.position.set(x3(kol), .01, kratko ? -14.6 : -21.4); T.meta.material.opacity = ishod === 'greska' ? 0 : .9; });
      if (ishod === 'vratio') { dolazi = T.ka(ti, t, a, { ...L, T: Math.max(.86, L.T), prvi, odskok: kratko ? .82 : prvi ? .60 : .80 }); await T.doTrena(t + .12); return; }
      ziva = false; await T.doTrena(T.kraj(ti, t, a, { ...L, kratko, napolje: ishod === 'greska' ? (jako ? 'aut' : 'mreza') : null }) - .25);
    },
    kraj(ko, poslednji) {
      const o = ko === 'ti' ? ti : on, dr = ko === 'ti' ? on : ti, t = T.sat + .1; T.publika?.reaguj(ko === 'ti' ? (poslednji ? 'talas' : 'slavlje') : 'aplauz', ko === 'ti' ? (poslednji ? 9 : 2.6) : 1.6, ko === 'ti' ? .92 : .35); T.krajPoena = T.sat;
      o.odigraj(poslednji ? [[0, 'spreman'], [.28, 'stisni'], [.55, 'slavi'], [.82, 'stisni'], [1.08, 'slavi'], [3, 'slavi'], [3.4, 'spreman']] : 'pesnica', t, false, o === ti ? 2.2 : 0); if (dr === on) dr.odigraj('razocaran', t + .25); else if (!poslednji) dr.odigraj('razocaran', t + .25);
      T.kamera('tacka', ko === 'ti' ? 1.34 : 1.9, new V3(o.gde(t).x, 1.1, ko === 'ti' ? TI_Z : ON_Z), 2.0);
    },
    /** Usporeni snimak poslednjeg poena, iz druge kamere. */
    snimak: (ko) => T.snimak(pocetakUdarca, (T.krajPoena || T.sat) + (ko === 'ti' ? .1 : .3), ko, slikaZa),
    prekiniSnimak() { T.prekiniSnimak?.(); }, zurba(k) { T.zurba = k; },
    /** Izvlači svoju kartu: raširi ruke ka tribinama, a publika negoduje talasom. */
    njegovaKarta() { T.kapija = Infinity; on.odigraj([[0, 'spreman'], [.45, 'sirom'], [2.2, 'sirom'], [2.8, 'spreman']], T.sat); T.trese(.008); T.kamera('tacka', 1.7, new V3(on.gde(T.sat).x, 1.4, ON_Z), 2.2); T.publika?.reaguj('aplauz', 2.2, .5); },
    /** Novi poen: obojica trče na svoja mesta. */
    vrati(servira = null) { ziva = false; dolazi = kodMene = null; T.kapija = Infinity; T.skloniLoptu(); T.kamera('mirno', 1); T.tempo = 1; const t = T.sat; ti.idi(servira === 'ti' ? .7 : 0, { od: t, dok: t + .8 }); on.idi(servira === 'ti' ? -.9 : servira === 'pro' ? -.7 : 0, { od: t, dok: t + .9 }); ti.stoj(servira === 'ti' ? 'ceka' : 'spreman'); if (servira === 'ti') T.kad(t + .75, () => T.uRuci(ti)); },
    slikaLika: () => [ti.gde(T.sat).x, on.gde(T.sat).x], ugasi: T.ugasi, T,
  };
}
