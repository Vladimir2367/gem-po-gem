'use strict';
// Snimak nedelje: uspravan video za Instagram, napravljen na samom telefonu; ništa se ne šalje na server.
// Ovde su podaci, raspored kadrova, natpisi, zvuk, MP4 i prozor; 3D slike crta lik3d/snimak3d.js, a MP4 pakuje mediabunny.js.
const SNIMAK = (() => {
  const U_NODE = typeof module !== 'undefined';
  const NAP = () => (U_NODE ? require('./napredak.js') : { jedanPut, istorija });
  const TR = () => (U_NODE ? require('./trener.js') : TRENER);
  // šta korisnik može da izostavi iz snimka
  const STA = [['kilaze', 'Kilaže'], ['rezultat', 'Rezultat'], ['san', 'San'], ['skrol', 'Skrol'], ['tezina', 'Težina']];

  // Vežba nedelje: prvo novi rekord, pa najveći pravi napredak, pa najteža serija. Vežbe bez kilograma se ne računaju.
  // Kriva i napredak su procena trenera (trener.js), ne pojedinačne serije: jedan dobar dan ne sme da se hvali kao napredak.
  function vezbaNedelje(log, pon, telo) {
    const { jedanPut: jp, istorija: ist } = NAP();
    const T = TR();
    const posle = pomeri(pon, 7);
    const imena = new Set(Object.keys(log || {}).filter((d) => d >= pon && d < posle).flatMap((d) => Object.values(log[d]).map((z) => z.ime)));
    let naj = null;
    for (const ime of imena) {
      const z = ist(log, ime, posle);
      const nove = z.filter((x) => x.datum >= pon);
      const set = nove.flatMap((x) => x.sets).reduce((a, b) => (jp(...b) > jp(...a) ? b : a));
      if (!(set[0] > 0)) continue;
      const s = T.snagaVezbe(z, posle, telo);
      if (!s) continue;
      const r = T.rastNedeljno(s, posle, true);
      const t = s.tacke.filter(([d]) => d >= pomeri(posle, -42));
      const nedelja = t.length > 1 ? Math.round((Date.parse(t.at(-1)[0]) - Date.parse(t[0][0])) / 6048e5) : 0;
      const siguran = r && r.b > 1.3 * r.se && r.b < 0.05 ? r.b : 0; // napredak koji se jasno vidi iznad šuma; preko 5% nedeljno je greška u upisu, ne snaga
      const rekord = nove.some((x) => x.rekord);
      const ocena = (rekord ? 1 : 0) + 4 * siguran * nedelja + jp(...set) / 2000;
      if (!naj || ocena > naj.ocena) naj = { ime, set, rekord, nedelja, rast: Math.exp(s.m) * (1 - Math.exp(-siguran * nedelja)), kriva: z.slice(-10).map((x, i, a) => Math.exp(T.snagaVezbe(z.slice(0, z.length - a.length + i + 1), x.datum, telo)?.m ?? s.m)), ocena };
    }
    return naj;
  }
  // Sve što snimak može da pokaže; `st` je statistikaNedelje, `kup` i `rival` dolaze iz sezone.
  function podaci(s, pon, st, { kup = null, rival, sledeci = null, telo = 75 }) {
    const dani = [...Array(7)].map((_, i) => pomeri(pon, i));
    const tona = dani.reduce((a, d) => a + Object.values(s.log?.[d] || {}).reduce((b, z) => b + z.sets.reduce((c, [kg, p]) => c + kg * p, 0), 0), 0);
    const pre = Object.keys(s.tezina || {}).filter((d) => d < pon).sort().at(-1);
    const o = kup?.kola.find((k) => k.pon === pon);
    return { pon, ti: st.ti, pro: st.pro, trening: st.trening, treningPlan: st.treningPlan, kvacice: st.kvacice, tona: Math.round(tona), san: st.san, skrol: st.skrol === null ? null : Math.round(st.skrol / st.skrolDana),
      tezina: st.tezina, razlika: st.tezina && pre ? Math.round((st.tezina - s.tezina[pre]) * 10) / 10 : null, vezba: vezbaNedelje(s.log, pon, telo), rival, sledeci,
      kup: o && o.stanje !== 'preskoceno' ? { ime: kup.ime, m: kup.m, mesec: kup.mesec, kolo: o, sledece: kup.kola[kup.kola.indexOf(o) + 1] || null, borba: kup.borba, medalja: kup.medalja && kup.medalja !== 'nista' && kup.kola.at(-1) === o ? kup.medalja : null } : null };
  }
  // Kadrovi redom; sva trajanja su na pola sekunde, jer je ritam 120 otkucaja.
  function raspored(p, bez = []) {
    const r = [];
    let od = 0;
    const k = (id, kamera, traje, o = {}) => { r.push({ id, kamera, traje, od, ...o }); od += traje; };
    k('uvod', 'uvod', 2.5);
    k('servis', 'odozdo', 3);
    if (p.vezba && !bez.includes('kilaze')) k('forhend', 'bok', 3);
    if (!bez.includes('rezultat')) k('rival', 'preko', 2.5, { gubi: p.ti > p.pro });
    if (p.san && !bez.includes('san')) k('lice', 'kartica', 1);
    if (p.skrol !== null && !bez.includes('skrol')) k('saka', 'kartica', 1);
    if (p.tezina && !bez.includes('tezina')) k('okret', 'kartica', 1);
    if (p.kup) k('kup', 'kartica', 2.5, { slavi: p.kup.kolo.stanje === 'dobijeno' || Boolean(p.kup.medalja) });
    k('kraj', 'odozdo', 2.5);
    return r;
  }
  return { STA, vezbaNedelje, podaci, raspored };
})();

// ---------- natpisi preko 3D slike (1080×1920); srednjih 1300 px je slobodno od dugmadi Instagrama ----------
function natpisiSnimka(p, ime, bez) {
  const KREDA = '#f4f6f2', LOPTA = '#d9f04a', TAMNA = 'rgba(8,14,28,.88)';
  const mek = (a, b, u) => { const t = Math.min(1, Math.max(0, (u - a) / (b - a))); return 1 - (1 - t) ** 3; };
  const tekst = (x, s, px, X, Y, { boja = KREDA, t = 800, por = 'left', max = 0, senka = 0 } = {}) => {
    const F = (n) => { x.font = `${t} ${n}px "Sofia Sans Condensed", "Arial Narrow", sans-serif`; };
    F(px);
    if (max) { const s0 = x.measureText(s).width; if (s0 > max) { px *= max / s0; F(px); } }
    x.textAlign = por; x.fillStyle = boja; x.shadowColor = senka ? 'rgba(4,8,18,.55)' : 'transparent'; x.shadowBlur = senka; x.fillText(s, X, Y); x.shadowColor = 'transparent';
    return x.measureText(s).width;
  };
  const uMaski = (x, X, Y, w, h, fn) => { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); fn(); x.restore(); };
  const odozdo = (x, u, X, Y, h, fn) => uMaski(x, 0, Y - h * .9, 1080, h * 1.24, () => { x.translate(0, (1 - u) * h * 1.25); fn(X, Y); }); // red teksta izroni iz svoje linije
  const loptica = (x, X, Y, r) => { x.fillStyle = LOPTA; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
  const zasenci = (x, od, jak) => { const g = x.createLinearGradient(0, od, 0, 1920); g.addColorStop(0, 'rgba(6,10,20,0)'); g.addColorStop(1, `rgba(6,10,20,${jak})`); x.fillStyle = g; x.fillRect(0, od, 1080, 1920 - od); };
  const znak = (x) => { loptica(x, 86, 176, 15); tekst(x, 'Gem po gem', 46, 114, 192, { t: 700, senka: 14 }); };
  const hiljade = (n) => Math.round(n).toLocaleString('sr');
  const broj_ = (n) => String(n).replace('.', ',');
  const JA = (ime || 'Ti').toUpperCase();
  const redovi = JA.includes(' ') && JA.length > 8 ? [JA.slice(0, JA.lastIndexOf(' ')), JA.slice(JA.lastIndexOf(' ') + 1)] : [JA];
  const konf = Array.from({ length: 90 }, (_, i) => { const h = (n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }; return { x: h(1) * 1080, v: 520 + h(2) * 620, n: (h(3) - .5) * 260, k: h(4) * 6, r: 10 + h(5) * 13, b: h(6) < .5 ? LOPTA : KREDA, o: h(7) < .35, z: h(8) * .5 }; });
  const veliki = (x, s, px, Y, u, sek) => { const k = 1 + .16 * Math.exp(-Math.max(0, u - sek) * 9) * (u >= sek ? 1 : 0); x.save(); x.translate(540, Y); x.scale(k, k); tekst(x, s, px, 0, 0, { por: 'center', max: 1000 }); x.restore(); }; // poskoči u trenutku udarca

  const PRIKAZ = {
    uvod: { ispred(x, u) { const a = mek(.3, .75, u); x.fillStyle = TAMNA; x.fillRect(0, 250, 1080 * a * .84, 196); odozdo(x, mek(.45, .9, u), 70, 344, 96, (X, Y) => tekst(x, `Nedelja ${rasponNedelje(p.pon)}`, 100, X, Y)); odozdo(x, mek(.6, 1.05, u), 70, 414, 52, (X, Y) => tekst(x, p.kup ? `${p.kup.ime}, ${p.kup.kolo.ime.toLowerCase()}` : 'Gem po gem', 54, X, Y, { t: 600, boja: LOPTA })); } },
    servis: {
      iza(x, u) { const n = p.treningPlan || p.trening; const i = Math.min(p.trening, Math.floor(Math.max(0, u - .5) / 1.5 * p.trening + .001)); if (n) veliki(x, u < .3 ? `0/${n}` : `${u >= 2 ? p.trening : i}/${n}`, 640, 930, u, 2); else veliki(x, String(Math.round(p.kvacice * mek(.2, 2, u))), 640, 930, u, 2); },
      ispred(x, u) { zasenci(x, 1080, .72); odozdo(x, mek(.25, .7, u), 70, 1420, 150, (X, Y) => tekst(x, p.treningPlan || p.trening ? mnozina(p.treningPlan || p.trening, 'trening', 'treninga', 'treninga') : 'kvačica', 168, X, Y, { senka: 24 })); if (p.tona && !bez.includes('kilaze')) odozdo(x, mek(2.05, 2.4, u), 70, 1516, 80, (X, Y) => tekst(x, `${hiljade(p.tona * mek(2.05, 2.7, u))} kg podignuto`, 80, X, Y, { t: 700, boja: LOPTA, senka: 16 })); },
    },
    forhend: {
      iza(x, u) { const [kg] = p.vezba.set; veliki(x, broj_(u >= 1.5 ? kg : Math.round(kg * mek(.2, 1.5, u))), 610, 800, u, 1.5); },
      ispred(x, u) {
        const [, pon] = p.vezba.set; zasenci(x, 1080, .80); odozdo(x, mek(.2, .6, u), 70, 318, 110, (X, Y) => tekst(x, p.vezba.ime, 118, X, Y, { max: 940, senka: 24 }));
        odozdo(x, mek(1.5, 1.85, u), 70, 920, 100, (X, Y) => tekst(x, `kg × ${pon}`, 112, X, Y, { senka: 24 }));
        if (p.vezba.rekord) { const a = mek(1.7, 2.05, u); x.fillStyle = LOPTA; x.fillRect(70, 962, 372 * a, 84); uMaski(x, 70, 962, 372 * a, 84, () => tekst(x, 'novi rekord', 66, 96, 1026, { boja: '#141a06' })); }
        const t = p.vezba.kriva; if (t.length > 1) { // procenjena snaga kroz treninge, kao putanja loptice
          const lo = Math.min(...t), hi = Math.max(...t), X = (i) => 80 + 920 * i / (t.length - 1), Y = (v) => 1440 - 190 * (hi > lo ? (v - lo) / (hi - lo) : .5), a = mek(.9, 2.2, u) * (t.length - 1), j = Math.floor(a), f = a - j, kx = j >= t.length - 1 ? X(t.length - 1) : X(j + f), ky = j >= t.length - 1 ? Y(t.at(-1)) : Y(t[j]) + (Y(t[j + 1]) - Y(t[j])) * f;
          x.lineWidth = 7; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = KREDA; x.beginPath(); t.forEach((v, i) => { if (i <= j) x[i ? 'lineTo' : 'moveTo'](X(i), Y(v)); }); x.lineTo(kx, ky); x.stroke(); loptica(x, kx, ky, 24);
          if (p.vezba.rast >= .5) odozdo(x, mek(2.0, 2.4, u), 70, 1546, 64, (X_, Y_) => tekst(x, `snaga +${broj_(p.vezba.rast.toFixed(1))} kg za ${p.vezba.nedelja} ${mnozina(p.vezba.nedelja, 'nedelju', 'nedelje', 'nedelja')}`, 66, X_, Y_, { t: 700, senka: 16 }));
        }
      },
    },
    rival: { ispred(x, u) { // TV semafor
      const a = mek(.15, .5, u), c = mek(.35, 1.35, u), H = 158, Y0 = 1190, red = (i, n, v, prvi) => { x.fillStyle = TAMNA; x.fillRect(70, Y0 + i * (H + 6), 940 * a, H); uMaski(x, 70, Y0 + i * (H + 6), 940 * a, H, () => { if (prvi) loptica(x, 122, Y0 + i * (H + 6) + H / 2, 20); tekst(x, n, 92, prvi ? 164 : 104, Y0 + i * (H + 6) + 110, { max: 560 }); x.fillStyle = prvi ? KREDA : 'rgba(244,246,242,.80)'; x.fillRect(760, Y0 + i * (H + 6), 250, H); tekst(x, rezultatTekst(Math.round(v * c)), 128, 885, Y0 + i * (H + 6) + 122, { boja: '#0d1b33', por: 'center', max: 226 }); }); };
      red(0, JA, p.ti, p.ti >= p.pro); red(1, p.rival.ime.toUpperCase(), p.pro, p.pro > p.ti); odozdo(x, mek(1.35, 1.75, u), 70, 1130, 70, (X, Y) => tekst(x, p.ti > p.pro ? `Nedelja je moja, ${p.rival.ime} čeka revanš.` : p.ti === p.pro ? 'Nerešeno. Nastavak u ponedeljak.' : `Ovu je uzeo ${p.rival.ime}. Revanš u ponedeljak.`, 60, X, Y, { t: 700, max: 940, senka: 20 })); } },
    lice: { ispred(x, u) { brojka(x, u, trajanje(p.san), 'sna u proseku'); } },
    saka: { ispred(x, u) { brojka(x, u, trajanje(p.skrol), 'skrola dnevno'); } },
    okret: { ispred(x, u) { brojka(x, u, `${broj_(p.tezina)} kg`, p.razlika === null ? 'na vagi' : `${p.razlika > 0 ? '+' : p.razlika < 0 ? '−' : '±'}${broj_(Math.abs(p.razlika))} od prošlog merenja`); } },
    kup: {
      iza(x, u) { if (p.kup.medalja) veliki(x, { zlato: 'ZLATO', srebro: 'SREBRO', bronza: 'BRONZA' }[p.kup.medalja], 560, 860, u, .5); else veliki(x, `${p.kup.kolo.ti}:${p.kup.kolo.pro}`, 600, 870, u, .5); },
      ispred(x, u) { const { kolo: o, sledece, borba, medalja } = p.kup; zasenci(x, 1120, .78); odozdo(x, mek(.1, .5, u), 70, 300, 60, (X, Y) => tekst(x, p.kup.ime, 62, X, Y, { t: 700, boja: LOPTA, senka: 18 })); odozdo(x, mek(.2, .6, u), 70, 404, 110, (X, Y) => tekst(x, o.ime, 118, X, Y, { senka: 24 }));
        const s = medalja ? 'Pehar je moj.' : o.stanje === 'dobijeno' ? (sledece ? `Idem ${sledece.uKolo}.` : 'Kolo je moje.') : o.stanje === 'izgubljeno' ? (borba ? `Sad igram za ${borba === 'bronza' ? 'bronzu' : borba}.` : 'Vraćam se u novom kupu.') : `Još ${o.jos} ${mnozina(o.jos, 'gem', 'gema', 'gemova')} do pobede.`; odozdo(x, mek(.7, 1.1, u), 70, 1500, 130, (X, Y) => tekst(x, s, 132, X, Y, { max: 940, senka: 24 })); },
    },
    kraj: {
      iza(x, u) { redovi.forEach((r, i) => { const h = redovi.length > 1 ? 330 : 430; odozdo(x, mek(.05 + i * .12, .5 + i * .12, u), 540, 560 + i * h * .94, h, (X, Y) => tekst(x, r, h * 1.18, X, Y, { por: 'center', max: 980 })); }); },
      ispred(x, u) { zasenci(x, 1080, .80); for (const k of konf) { const t = u - .5 - k.z * .4; if (t < 0) continue; const y = -60 + k.v * t + 160 * t * t; x.save(); x.translate(k.x + k.n * t + 30 * Math.sin(t * 5 + k.k), y); x.rotate(k.k + t * 6); x.fillStyle = k.b; if (k.o) { x.beginPath(); x.arc(0, 0, k.r * .6, 0, 7); x.fill(); } else x.fillRect(-k.r, -k.r * .45, 2 * k.r * Math.abs(Math.cos(t * 7 + k.k)), k.r * .9); x.restore(); }
        odozdo(x, mek(.7, 1.1, u), 540, 1480, 120, (X, Y) => { const w = (x.font = '800 128px "Sofia Sans Condensed", sans-serif', x.measureText('Gem po gem').width); loptica(x, X - w / 2 - 14, Y - 42, 30); tekst(x, 'Gem po gem', 128, X + 34, Y, { por: 'center', senka: 24 }); }); if (p.sledeci) odozdo(x, mek(.95, 1.35, u), 540, 1560, 60, (X, Y) => tekst(x, `Sledeći protivnik: ${p.sledeci.ime}`, 60, X, Y, { por: 'center', t: 700, senka: 18 })); },
    },
  };
  function brojka(x, u, n, opis) { zasenci(x, 980, .82); odozdo(x, mek(.05, .26, u), 70, 1420, 230, (X, Y) => tekst(x, n, 262, X, Y, { max: 940, senka: 26 })); odozdo(x, mek(.14, .38, u), 70, 1516, 84, (X, Y) => tekst(x, opis, 86, X, Y, { t: 700, max: 940, boja: LOPTA, senka: 18 })); }
  // imena iscrtana kredom na samom terenu, u perspektivi
  const teren_ = document.createElement('canvas'); teren_.width = 1640; teren_.height = 1100;
  { const x = teren_.getContext('2d'); const red = (s, Y, vis) => { x.save(); x.font = '800 400px "Sofia Sans Condensed", "Arial Narrow", sans-serif'; const w = x.measureText(s).width; x.translate(820, Y); x.scale(Math.min(1.5, 1600 / w), vis / 280); tekst(x, s, 400, 0, 0, { por: 'center' }); x.restore(); }; red(JA, 540, 470); red(`PROTIV ${p.rival.protiv.toUpperCase()}`, 1040, 380); } // slova su izdužena, jer ih kamera odozgo spljošti
  return { teren: teren_, natpis(sloj, x, k, u) { x.save(); PRIKAZ[k.id]?.[sloj]?.(x, u); if (sloj === 'ispred' && !['uvod', 'kraj'].includes(k.id)) znak(x); x.restore(); } };
}

// ---------- zvuk: ritam od tupkanja i pljeskanja publike, pravi udarci loptice i tribine koje reaguju ----------
async function zvukSnimka(kadrovi) {
  const T = kadrovi.at(-1).od + kadrovi.at(-1).traje;
  const sr = 48000;
  const C = new OfflineAudioContext(2, Math.ceil(T * sr), sr);
  const uc = (ime) => fetch(`zvuci/${ime}.mp3`).then((r) => r.arrayBuffer()).then((b) => C.decodeAudioData(b));
  const [udarac, odskok, povik] = await Promise.all(['udarac', 'odskok', 'povik'].map(uc));
  const sum = C.createBuffer(2, sr * 3, sr);
  const odjek = C.createBuffer(2, Math.round(sr * 1.5), sr);
  for (let c = 0; c < 2; c++) { const a = sum.getChannelData(c); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; const b = odjek.getChannelData(c); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.exp((-4.2 * i) / sr) * (i < 900 ? i / 900 : 1); }
  const izlaz = new DynamicsCompressorNode(C, { threshold: -12, knee: 10, ratio: 6, attack: 0.004, release: 0.14 });
  izlaz.connect(C.destination);
  const eho = new ConvolverNode(C, { buffer: odjek });
  eho.connect(new GainNode(C, { gain: 0.5 })).connect(izlaz);
  const spoji = (cvor, g, e) => { const G = new GainNode(C, { gain: g }); cvor.connect(G).connect(izlaz); if (e) G.connect(new GainNode(C, { gain: e })).connect(eho); return G; };
  const uzorak = (b, t, g, e = 0.25, brz = 1) => { const n = new AudioBufferSourceNode(C, { buffer: b, playbackRate: brz }); spoji(n, g, e); n.start(Math.max(0, t)); };
  const tup = (t, g, f = 118, d = 0.26) => { const o = new OscillatorNode(C, { frequency: f }); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.4, t + d * 0.4); const G = spoji(o, 0, 0.12); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(0.001, t + d); o.start(t); o.stop(t + d + 0.02); };
  const sumak = (t, d, g, f0, f1, Q, e, napad = 0.002) => { const n = new AudioBufferSourceNode(C, { buffer: sum, loop: true }); const f = new BiquadFilterNode(C, { type: 'bandpass', frequency: f0, Q }); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); const G = spoji(n.connect(f), 0, e); G.gain.setValueAtTime(0.0001, t); G.gain.exponentialRampToValueAtTime(g, t + napad); G.gain.exponentialRampToValueAtTime(0.0005, t + d); n.start(t, Math.random() * 2); n.stop(t + d + 0.02); };
  const pljes = (t, g) => { for (let i = 0; i < 7; i++) sumak(t + Math.random() * 0.022, 0.085, g * (0.6 + Math.random() * 0.5), 950 + Math.random() * 1500, 900 + Math.random() * 900, 1.3, 0.5); };
  const bas = (t, d, f, g) => { const o = new OscillatorNode(C, { type: 'sawtooth', frequency: f }); const l = new BiquadFilterNode(C, { type: 'lowpass', frequency: 210, Q: 4 }); const G = spoji(o.connect(l), 0, 0); G.gain.setValueAtTime(0.0001, t); G.gain.exponentialRampToValueAtTime(g, t + 0.012); G.gain.exponentialRampToValueAtTime(0.001, t + d); o.start(t); o.stop(t + d + 0.02); };
  // tribine: stalan žamor koji na velikim trenucima poraste
  const zamor = new GainNode(C, { gain: 0.05 });
  { const n = new AudioBufferSourceNode(C, { buffer: sum, loop: true }); n.connect(new BiquadFilterNode(C, { type: 'bandpass', frequency: 850, Q: 0.6 })).connect(new BiquadFilterNode(C, { type: 'lowpass', frequency: 2600 })).connect(zamor).connect(izlaz); zamor.connect(new GainNode(C, { gain: 0.3 })).connect(eho); n.start(0); }
  const navijaju = (t, g, d) => { zamor.gain.setTargetAtTime(g, t, 0.09); zamor.gain.setTargetAtTime(0.05, t + d, 0.5); };
  const tisina = [];
  const kod = (id) => kadrovi.find((k) => k.id === id);
  { const k = kod('servis'); tisina.push([k.od + 0.7, k.od + 2]); zamor.gain.setTargetAtTime(0.02, k.od + 0.7, 0.15); uzorak(udarac, k.od + 1.99, 2.2, 0.8); tup(k.od + 2, 0.8, 90, 0.8); navijaju(k.od + 2.02, 0.2, 0.9); const n = 4; for (let i = 0; i < n; i++) tup(k.od + 0.75 + i * 0.32, 0.22 + i * 0.05, 70, 0.14); }
  if (kod('forhend')) { const k = kod('forhend'); uzorak(odskok, k.od + 0.95, 0.8, 0.3); uzorak(udarac, k.od + 1.49, 2, 0.6); tup(k.od + 1.5, 0.65, 100, 0.45); navijaju(k.od + 1.55, 0.14, 0.8); }
  if (kod('rival')) { const k = kod('rival'); uzorak(udarac, k.od + 0.1, 1.2, 0.5, 0.94); uzorak(odskok, k.od + 0.5, 1.3, 0.3); navijaju(k.od + 0.6, k.gubi ? 0.24 : 0.08, 1.3); }
  for (const id of ['lice', 'saka', 'okret']) if (kod(id)) { uzorak(odskok, kod(id).od, 1.8, 0.35, id === 'okret' ? 1.06 : 1); tup(kod(id).od, 0.6, 130, 0.2); }
  if (kod('kup')) { const k = kod('kup'); tup(k.od + 0.5, 0.75, 92, 0.6); navijaju(k.od + 0.25, k.slavi ? 0.28 : 0.1, 1.8); }
  { const k = kod('kraj'); uzorak(udarac, k.od, 1.4, 0.5); uzorak(povik, k.od + 0.4, 1, 0.4); tup(k.od + 0.55, 0.75, 96, 0.6); navijaju(k.od + 0.3, 0.32, 1.7); }
  for (const k of kadrovi) if (['uvod', 'servis', 'forhend', 'rival', 'kup', 'kraj'].includes(k.id)) sumak(k.od + k.traje - 0.34, 0.36, 0.16, 380, 3200, 1.1, 0.25, 0.3); // loptica prilazi kameri
  const NOTE = [55, 55, 43.65, 49, 55, 43.65, 49, 55, 55];
  for (let i = 0; i * 0.5 < T - 0.05; i++) {
    const t = i * 0.5;
    if (tisina.some(([a, b]) => t >= a - 0.01 && t < b - 0.01)) continue;
    const f = NOTE[kadrovi.findIndex((k) => t < k.od + k.traje) % NOTE.length];
    if (i % 2) pljes(t, 1.5); else { tup(t, 0.58); bas(t, 0.3, f, 0.3); }
    if (i % 4 === 2) { tup(t + 0.25, 0.36); bas(t + 0.25, 0.2, f, 0.22); }
    sumak(t + 0.25, 0.03, 0.14, 7000, 8000, 1.2, 0);
  }
  const b = await C.startRendering();
  let vrh = 0;
  for (let c = 0; c < 2; c++) for (const v of b.getChannelData(c)) vrh = Math.max(vrh, Math.abs(v));
  if (vrh > 0) for (let c = 0; c < 2; c++) { const a = b.getChannelData(c); for (let i = 0; i < a.length; i++) a[i] = 0.96 * Math.tanh((1.7 * a[i]) / vrh); } // mekan limiter: glasno kao ostali snimci na Instagramu, bez krckanja
  return b;
}

// ---------- MP4 ----------
const FPS = 30;
const mozeVideo = () => typeof VideoEncoder === 'function' && 'DecompressionStream' in window;
async function napraviMp4(sn, platno, kadrovi, { napredak, prekid }) {
  const M = await import('./mediabunny.js');
  const T = kadrovi.at(-1).od + kadrovi.at(-1).traje;
  const n = Math.round(T * FPS);
  const x = platno.getContext('2d');
  const video = { codec: 'avc', bitrate: 10e6 };
  if (!(await M.canEncodeVideo('avc', { width: 1080, height: 1920, bitrate: video.bitrate }))) throw new Error('telefon ne ume da napravi H.264 video');
  const out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
  const v = new M.CanvasSource(platno, video);
  out.addVideoTrack(v, { frameRate: FPS });
  let a = null;
  const zvukSn = await zvukSnimka(kadrovi).catch((g) => { console.warn('snimak je bez zvuka', g); return null; });
  if (zvukSn && await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 160e3 })) { a = new M.AudioBufferSource({ codec: 'aac', bitrate: 160e3 }); out.addAudioTrack(a); } // pre iOS 26 nema AAC kodera: snimak je tada nem, muzika se dodaje na Instagramu
  await out.start();
  if (a) { await a.add(zvukSn); a.close(); }
  for (let i = 0; i < n; i++) {
    if (prekid()) { await out.cancel(); return null; }
    sn.crtaj(x, i / FPS);
    x.getImageData(0, 0, 1, 1); // sačekaj da grafika dovrši sliku; bez ovoga koder ume da pročita poluispisanu (crni kvadratići uz ivicu)
    await v.add(i / FPS, 1 / FPS);
    if (i % 3 === 0) { napredak(i / n); await new Promise((r) => { setTimeout(r, 0); }); }
  }
  await out.finalize();
  return new File([out.target.buffer], `gem-po-gem-${kadrovi.pon}.mp4`, { type: 'video/mp4' });
}

// ---------- prozor ----------
let radiSnimak = null; // { pon, sn, zivo } dok je prozor otvoren
let gotovSnimak = null;
const podaciSnimka = (pon) => {
  const danas = danasKljuc();
  const st = statistikaNedelje(S, pon, danas);
  if (!st) return null;
  const sledeci = pomeri(pon, 7) <= danas ? rivalZa(pomeri(pon, 7)) : null;
  return SNIMAK.podaci(S, pon, st, { kup: S.sezonaOd ? SEZONA.kup(S, SEZONA.mesecZa(pon), danas) : null, rival: rivalZa(pon), sledeci, telo: telesna() });
};
async function otvoriSnimak(pon) {
  const el = $('snimak');
  if (el.open) return;
  if (!mozeVideo()) return poruka('Ovaj telefon ne ume da pravi video. Podeli sliku nedelje.');
  const p = podaciSnimka(pon);
  if (!p) return poruka('Za tu nedelju još nema podataka.');
  const pod = (S.snimak ??= { ime: '', bez: [] });
  gotovSnimak = null;
  el.innerHTML = `<div class="snimak-okvir"><canvas id="snimak-platno" width="1080" height="1920" role="img" aria-label="Pregled snimka nedelje"></canvas><p class="snimak-ceka" id="snimak-ceka">Izlazimo na teren…</p></div>
    <button class="okruglo snimak-x" data-akcija="zatvoriSnimak" aria-label="Zatvori">${ik('x')}</button>
    <form class="snimak-dole" id="snimak-dole" data-forma="snimak"><label class="snimak-ime"><span>Ime na semaforu</span><input id="snimak-ime" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="npr. nadimak" value="${esc(pod.ime || '')}"></label>
      <div class="snimak-sta" role="group" aria-label="Šta se vidi">${SNIMAK.STA.map(([id, ime]) => `<button type="button" data-akcija="snimakSta" data-v="${id}" aria-pressed="${!pod.bez.includes(id)}">${ime}</button>`).join('')}</div>
      <button class="glavno siroko" type="button" data-akcija="praviSnimak" id="snimak-pravi" disabled>Napravi snimak</button></form>`;
  el.showModal();
  el.focus();
  const radi = radiSnimak = { pon, p, sn: null, prekid: false };
  try {
    await Promise.all([600, 700, 800].map((t) => document.fonts.load(`${t} 60px "Sofia Sans Condensed"`, 'Nedelja čćšžđČĆŠŽĐ 0123456789')));
    const { napraviSnimak } = await import('./lik3d/snimak3d.js');
    if (radi.prekid) return;
    const koji = kojiStadion();
    osveziNatpise(radi);
    const m = p.kup?.medalja;
    radi.sn = await napraviSnimak({ izgled: izgledLika(), stadion: { ...stadionZaScenu(), doba: koji === 'dvorana' ? 'dan' : koji === 'noc' ? 'noc' : 'zalazak', puno: Math.max(0.35, publikaPuna(S, danasKljuc())) }, rival: p.rival.odelo, pehar: m ? { medalja: m, natpis: [MESECI[p.kup.m - 1].toUpperCase(), p.kup.mesec.slice(0, 4)] } : null, kadrovi: radi.kadrovi, natpis: (...a) => radi.n.natpis(...a), teren: radi.n.teren });
    if (radi.prekid) return radi.sn.otpusti();
    pregledSnimka();
    $('snimak-ceka').remove();
    $('snimak-pravi').disabled = false;
  } catch (g) {
    console.warn('snimak nije spreman', g);
    if (!radi.prekid) { el.close(); poruka('Snimak nije mogao da se spremi. Proveri internet, pa probaj ponovo.'); }
  }
}
function osveziNatpise(radi) {
  radi.kadrovi = SNIMAK.raspored(radi.p, S.snimak.bez);
  radi.kadrovi.pon = radi.pon;
  radi.n = natpisiSnimka(radi.p, S.snimak.ime.trim(), S.snimak.bez);
  radi.sn?.postavi(radi.kadrovi, radi.n.teren);
}
// Mirna slika iz snimka: servis u trenutku pogotka, ili kadar koji se upravo menja.
function pregledSnimka(id = 'servis') {
  const r = radiSnimak;
  if (!r?.sn) return;
  const k = r.kadrovi.find((q) => q.id === id) || r.kadrovi[1];
  r.sn.crtaj($('snimak-platno').getContext('2d'), k.od + { servis: 2.02, forhend: 2.2, rival: 1.7, lice: 0.55, saka: 0.55, okret: 0.92, kup: 1.4, uvod: 1.6, kraj: 1.55 }[k.id]);
}
async function praviSnimak() {
  const r = radiSnimak;
  if (!r?.sn || r.pravi) return;
  r.pravi = true;
  const dole = $('snimak-dole');
  dole.innerHTML = '<div class="snimak-traka" role="progressbar" aria-label="Pravljenje snimka" aria-valuemin="0" aria-valuemax="100"><i></i></div><p id="snimak-stanje">Snimam. Ostavi aplikaciju otvorenu.</p>';
  const traka = dole.querySelector('.snimak-traka');
  let budno = null;
  navigator.wakeLock?.request('screen').then((b) => { budno = b; }, () => {});
  const t0 = performance.now();
  try {
    const f = await napraviMp4(r.sn, $('snimak-platno'), r.kadrovi, { prekid: () => r.prekid, napredak: (u) => {
      traka.style.setProperty('--p', `${u * 100}%`);
      traka.setAttribute('aria-valuenow', Math.round(u * 100));
      const jos = Math.round(((performance.now() - t0) / 1000) * (1 / Math.max(u, 0.02) - 1));
      if (u > 0.08) $('snimak-stanje').textContent = `Snimam, još oko ${jos} s. Ostavi aplikaciju otvorenu.`;
    } });
    if (!f || r.prekid) return;
    gotovSnimak = f;
    const url = r.url = URL.createObjectURL(f);
    document.querySelector('.snimak-okvir').innerHTML = `<video src="${url}" playsinline loop controls></video>`;
    const v = document.querySelector('.snimak-okvir video');
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); // bez svežeg dodira iPhone pušta samo nem snimak; zvuk se uključi na zvučniku
    dole.innerHTML = `<button class="glavno siroko" type="button" data-akcija="podeliSnimak">${ik('podeli')}Podeli</button><button class="akcija" type="button" data-akcija="snimakIzNova">Promeni i napravi ponovo</button>`;
    pusti('nivo');
    haptika();
  } catch (g) {
    console.warn('snimak nije napravljen', g);
    if (r.prekid) return;
    $('snimak').close();
    poruka('Snimak nije uspeo na ovom telefonu. Podeli sliku nedelje umesto njega.');
  } finally { budno?.release?.(); r.pravi = false; }
}
function podeliSnimak() {
  const f = gotovSnimak;
  if (!f) return;
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {}); // otkazano deljenje nije greška
  const a = document.createElement('a');
  a.href = radiSnimak.url;
  a.download = f.name;
  a.click();
}
function ugasiSnimak() {
  const r = radiSnimak;
  if (!r) return;
  r.prekid = true;
  const gasi = () => { r.sn?.otpusti(); if (r.url) URL.revokeObjectURL(r.url); };
  if (r.pravi) setTimeout(gasi, 400); else gasi();
  radiSnimak = gotovSnimak = null;
  $('snimak').innerHTML = '';
  sacuvaj();
  kljucScene = '';
  osveziScenu();
}

if (typeof module !== 'undefined') module.exports = SNIMAK;
