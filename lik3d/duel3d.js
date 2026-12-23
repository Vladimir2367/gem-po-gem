// Duel dana u 3D-u: ti sa leđa, Stari ja preko mreže, teren je slika iz iste kamere (alati/stadioni, kamera „duel“).
// Pravila su u duel.js; ovde se samo pokazuje ko gde stoji, ko udara i kuda lopta leti.
import * as THREE from './three/three.module.js';
import { izmedju, napravi, poza, studio, ucitajUdarce } from './lik3d.js';
import { napraviPadavine, napraviPubliku, svetloZa } from './tribina.js';

const A = 0.6, FOV = 44, KOL = 3, KOL_TI = 1.42, TI_Z = 0.55, ON_Z = -24.2; // odnos strana slike, ugao kamere, razmak kolona u metrima
const SIVI = { majica: { kroj: 'rukav', tip: 0, boja: '#7d838d', okov: '#6b717b' }, sorc: { boja: '#2b3142', pruga: '#2b3142' }, patike: { osn: '#c9c6bd', boja: '#8f8d86' }, carape: { boja: '#b9b7b0' }, reket: { ram: '#9aa1ad' }, sat: null };
const lagano = (u) => u * u * (3 - 2 * u), pre = (ms) => new Promise((r) => { setTimeout(r, ms); });

export async function duel3d(platno, { odelo, misici, kosa, aura = '#d9f04a', stadion = null, protiv = null }) { // protiv: boje majice Starog ja, ili 'isto' kad nosi tvoju odeću
  const d = await ucitajUdarce(), st = studio(platno, { senke: 1024, svetlo: stadion && svetloZa(stadion.koji, stadion.doba) }), { r, s, pod, kadar } = st, k = new THREE.PerspectiveCamera(FOV, A, .1, 90);
  pod.scale.setScalar(4); kadar(.95, 3.4);
  const ti = napravi(d, { odelo: { ...odelo, torba: null }, misici, kosa }), on = napravi(d, { odelo: protiv === 'isto' ? { ...odelo, torba: null } : { ...SIVI, majica: { ...SIVI.majica, ...protiv } }, misici: { grudi: 0, ledja: 0, ramena: 0, ruke: 0, noge: 0 }, kosa: .85, nered: 1 }); s.add(ti.grupa, on.grupa);
  // oba gledaju jedan u drugog; na daljini je Stari ja malo veći nego u stvarnosti, da se vidi šta radi
  ti.grupa.rotation.y = Math.PI; on.grupa.scale.setScalar(1.35); ti.grupa.position.set(0, 0, TI_Z); on.grupa.position.set(0, 0, ON_Z);
  const lopta = new THREE.Mesh(new THREE.SphereGeometry(.085, 20, 14), new THREE.MeshBasicMaterial({ color: '#e4fb55', toneMapped: false })), senka = new THREE.Mesh(new THREE.CircleGeometry(.12, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .35, depthWrite: false })); senka.rotation.x = -Math.PI / 2; s.add(lopta, senka); lopta.visible = senka.visible = false;
  const N = 26, tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); tg.setAttribute('a', new THREE.BufferAttribute(Float32Array.from({ length: N * 2 }, (_, i) => 1 - (i >> 1) / (N - 1)), 1)); tg.setIndex(Array.from({ length: N - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
  const trag = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { b: { value: new THREE.Color(aura) } }, vertexShader: 'attribute float a; varying float v; void main(){ v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 b; varying float v; void main(){ gl_FragColor = vec4(b, v * v * .75); }' })); trag.frustumCulled = false; s.add(trag); const istorija = [];
  const meta = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 40), new THREE.MeshBasicMaterial({ color: '#f4f6f2', transparent: true, opacity: 0, depthWrite: false })); meta.rotation.x = -Math.PI / 2; meta.position.y = .01; s.add(meta);
  let publika = null, padavine = null; if (stadion) { napraviPubliku({ ...stadion, mutno: -.3, sirina: 12.5 }).then((p) => { if (!ziv) return p.otpusti(); publika = p; p.odmah(); s.add(p.o); p.reaguj('aplauz', 2.4, .7); }, () => {}); if (stadion.pada) { padavine = napraviPadavine(stadion.pada, { dubina: 22, mrak: /noc$/.test(stadion.doba) }); s.add(padavine.o); } }
  const stanje = { ti: { l: ti, x: 0, cx: 0, traka: null, od: 0, osnova: 'spreman' }, on: { l: on, x: 0, cx: 0, traka: null, od: 0, osnova: 'spreman' } }; let let_ = null, trese = 0, radi = 0, ziv = true, w = 0, h = 0, spor = 1, sat = 0, pret = 0;

  function mera() { const b = platno.parentElement.clientWidth, c = platno.parentElement.clientHeight; if (b === w && c === h) return; w = b; h = c; r.setSize(w, h, false); const a = w / h, puno = a > A ? w / A : h; k.aspect = w / puno; if (puno > h) k.setViewOffset(w, puno, 0, (puno - h) / 2, w, h); else k.clearViewOffset(); k.position.set(0, 6.4, 12.5); k.lookAt(0, .25, -7); k.updateProjectionMatrix(); k.updateMatrixWorld(); }
  function igrac(o, dt) {
    const dx = o.cx - o.x, brz = 5.4 * dt; let p;
    if (Math.abs(dx) > .02) o.x += Math.sign(dx) * Math.min(Math.abs(dx), brz * (.45 + Math.min(1, Math.abs(dx)))); else o.x = o.cx;
    if (o.traka) { const u = sat - o.od, z = o.traka; let i = 1; while (i < z.length && u >= z[i][0]) i++; if (i >= z.length) { o.traka = null; p = poza(o.osnova); } else { const [a, q] = z[i - 1], [b, m] = z[i], e = lagano((u - a) / (b - a)); p = izmedju(poza(q), poza(m), e); } } else p = poza(o.osnova);
    // sitan korak u stranu dok se pomera, i živost dok stoji
    const kor = Math.abs(dx) > .06 && !o.traka ? 1 : 0, f = sat * 15; p.k[1] += kor * .045 * Math.abs(Math.sin(f)) - (kor ? .02 : 0) + (kor ? 0 : .012 * Math.sin(sat * 5.2 + (o === stanje.on ? 1 : 0))); p.nR[0] += kor * .10 * Math.sin(f); p.nL[0] += kor * .10 * Math.sin(f); p.nR[1] += kor * .07 * Math.max(0, Math.sin(f)); p.nL[1] += kor * .07 * Math.max(0, -Math.sin(f)); p.kR[2] += (o === stanje.ti ? 1 : -1) * Math.max(-9, Math.min(9, dx * 7)) * kor;
    o.l.postavi(p); o.l.grupa.position.x = o.x;
  }
  function petlja(ms) {
    radi = 0; if (!ziv) return; const dt = Math.min(.05, (ms - (pret || ms)) / 1000) * spor; pret = ms; sat += dt; publika?.korak(dt); padavine?.korak(dt); mera(); igrac(stanje.ti, dt); igrac(stanje.on, dt);
    if (let_) {
      const u = Math.min(1, (sat - let_.od) / let_.traje); let_.put(u, lopta.position); senka.position.set(lopta.position.x, .006, lopta.position.z); senka.material.opacity = .38 * Math.max(.15, 1 - lopta.position.y / 4); istorija.unshift(lopta.position.clone()); if (istorija.length > N) istorija.pop();
      if (u >= 1) { const g = let_.gotovo; let_ = null; g(); }
    } else if (istorija.length) istorija.pop();
    { const P = tg.attributes.position.array, v = new THREE.Vector3(), c = k.position; for (let i = 0; i < N; i++) { const q = istorija[Math.min(i, istorija.length - 1)] || lopta.position, n = istorija[Math.min(i + 1, istorija.length - 1)] || q; v.subVectors(q, n).cross(new THREE.Vector3().subVectors(c, q)).normalize().multiplyScalar(.075 * (1 - i / N)); P.set([q.x + v.x, q.y + v.y, q.z + v.z, q.x - v.x, q.y - v.y, q.z - v.z], i * 6); } tg.attributes.position.needsUpdate = true; trag.visible = istorija.length > 1; }
    if (trese > .001) { k.position.x = Math.sin(sat * 90) * trese; trese *= Math.exp(-dt * 9); } else k.position.x = 0;
    meta.material.opacity *= Math.exp(-dt * 1.6); r.render(s, k); radi = requestAnimationFrame(petlja);
  }
  /** Lopta od a do b za `traje` sekundi, sa odskokom na delu `odskok` puta (0–1) ili bez njega. */
  function leti(a, b, traje, { odskok = 0, vrh = 1.2, kraj = b.y } = {}) {
    return new Promise((gotovo) => { lopta.visible = senka.visible = true; const g1 = vrh, put = (u, p) => { p.lerpVectors(a, b, u); if (!odskok) { p.y = a.y + (b.y - a.y) * u + 4 * g1 * u * (1 - u); return; } if (u < odskok) { const v = u / odskok; p.y = a.y * (1 - v) + .08 * v + 4 * g1 * v * (1 - v); } else { const v = (u - odskok) / (1 - odskok); p.y = .08 + (kraj - .08) * v + 4 * .55 * v * (1 - v); } }; let_ = { od: sat, traje, put, gotovo }; });
  }
  const svet = (l, v) => l.grupa.localToWorld(v), reket = (o) => svet(o.l, o.l.vrhReketa()), ruka = (o, kolLopte) => (kolLopte >= o.x - .05 ? 1 : -1);
  // udarac: zamah, pa u trenutku pogotka vrati mesto reketa; forhend je na strani desne ruke
  async function udarac(o, forhend, brzina = 1) {
    const [a, b, c] = forhend ? ['fpri', 'fudar', 'fkraj'] : ['bpri', 'budar', 'bkraj'], t = .34 / brzina; o.traka = [[0, o.osnova], [t, a], [t + .13, b], [t + .36, c], [t + .60, c], [t + 1.05, o.osnova]]; o.od = sat; const kad = (t + .13) / spor * 1000; await pre(kad); return reket(o);
  }
  const x3 = (kol) => kol * KOL, xTi = (kol) => kol * KOL_TI; // blizu kamere se vidi uži deo terena, pa su tvoji koraci kraći
  mera(); await r.compileAsync(s, k); for (const n of ['spreman', 'fpri', 'fudar', 'fkraj', 'bpri', 'budar', 'bkraj', 'ceka', 'stisni', 'slavi']) { ti.pripremi(n); } ti.postavi(poza('spreman')); on.postavi(poza('spreman')); radi = requestAnimationFrame(petlja);

  return {
    /** Gde su na ekranu (px) tri dela protivničkog terena, za dugmad. */
    mesta: (kratko) => [-1, 0, 1].map((c) => { const v = new THREE.Vector3(x3(c), 0, kratko ? -14.6 : -20.4).project(k); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }),
    pomeri(ko, kol) { stanje[ko].cx = ko === 'ti' ? xTi(kol) : x3(kol); },
    /** Stari ja zamahne (vidi se forhend ili bekhend); `forhend` je strana na kojoj mu je lopta. */
    async sprema(forhend) { const o = stanje.on; o.traka = [[0, 'spreman'], [.5, forhend ? 'fpri' : 'bpri'], [9, forhend ? 'fpri' : 'bpri']]; o.od = sat; if (!lopta.visible) { lopta.visible = true; } const b = reket(o); lopta.position.set(o.x, 1.1, ON_Z + 1.5); b.z += .4; },
    /** Njegov udarac ka tvojoj koloni; vrati se kad je lopta kod tebe. `prosao`: stigneš prekasno. */
    async njegov(kol, prosao, forhend) {
      const o = stanje.on, a = await (async () => { const [z, u, q] = forhend ? ['fpri', 'fudar', 'fkraj'] : ['bpri', 'budar', 'bkraj']; o.traka = [[0, z], [.12, u], [.36, q], [.6, q], [1.05, o.osnova]]; o.od = sat; await pre(120); return reket(o); })();
      stanje.ti.cx = xTi(kol) * (prosao ? .35 : 1); const strana = kol >= 0 ? .55 : -.55; const b = new THREE.Vector3(xTi(kol) + (prosao ? strana * 1.6 : strana), prosao ? .9 : .95, prosao ? 4.5 : TI_Z - .5);
      await leti(a, b, prosao ? 1.02 : .98, { odskok: .78, vrh: 1.1, kraj: b.y }); if (prosao) { lopta.visible = senka.visible = false; istorija.length = 0; }
    },
    /** Tvoj udarac: ishod 'poen', 'greska', 'vratio'; vrsta karte menja let. */
    async moj(kol, karta, ishod) {
      const o = stanje.ti, desno = lopta.position.x >= o.x; spor = 1; const a = await udarac(o, desno, karta === 'bomba' ? 1.15 : 1); lopta.position.copy(a);
      const jako = karta === 'bomba', kratko = karta === 'skracena'; if (jako) trese = .16; const z = kratko ? -14.6 : -21.4; meta.position.set(x3(kol), .01, z); meta.material.opacity = ishod === 'greska' ? 0 : .9; const brz = jako ? .62 : kratko ? 1.25 : karta === 'spin' ? 1.12 : .88;
      o.cx = 0;
      if (ishod === 'greska') { const umrezu = karta !== 'bomba'; const b = umrezu ? new THREE.Vector3(x3(kol) * .5, .5, -11.3) : new THREE.Vector3(x3(kol) * 1.7, .08, -26.5); await leti(a, b, brz * (umrezu ? .6 : 1), { vrh: umrezu ? .5 : 1.1 }); await leti(b, new THREE.Vector3(b.x, .08, b.z + (umrezu ? .5 : -2)), .3, { vrh: .1 }); lopta.visible = senka.visible = false; istorija.length = 0; return; }
      const on_ = stanje.on; if (ishod === 'vratio') on_.cx = x3(kol); else on_.cx = on_.x + (x3(kol) - on_.x) * .35;
      const b = ishod === 'vratio' ? new THREE.Vector3(x3(kol) - .5, 1.05, ON_Z + 1) : new THREE.Vector3(x3(kol) * (kratko ? 1 : 1.12), kratko ? .1 : .8, kratko ? -16 : -30);
      await leti(a, b, brz, { odskok: kratko ? .82 : ishod === 'vratio' ? .84 : .7, vrh: kratko ? 1.9 : jako ? .45 : karta === 'spin' ? 2 : 1.2, kraj: b.y }); if (ishod !== 'vratio') { lopta.visible = senka.visible = false; istorija.length = 0; }
    },
    kraj(ko, poslednji) { publika?.reaguj(ko === 'ti' ? (poslednji ? 'talas' : 'slavlje') : 'aplauz', ko === 'ti' ? (poslednji ? 9 : 2.6) : 1.6, ko === 'ti' ? .92 : .35); const o = ko === 'ti' ? stanje.ti : stanje.on; o.osnova = 'spreman'; o.traka = ko === 'ti' ? [[0, 'spreman'], [.24, 'stisni'], [.5, 'slavi'], [.75, 'stisni'], [1, 'slavi'], [poslednji ? 3 : 1.3, 'slavi'], [poslednji ? 3.4 : 1.7, 'spreman']] : [[0, 'spreman'], [.3, 'stisni'], [1.1, 'stisni'], [1.5, 'spreman']]; o.od = sat; },
    /** Izvlači svoju kartu: raširi ruke ka tribinama, a publika negoduje talasom. */
    njegovaKarta() { const o = stanje.on; o.traka = [[0, 'spreman'], [.45, 'sirom'], [2.2, 'sirom'], [2.8, 'spreman']]; o.od = sat; trese = .10; publika?.reaguj('aplauz', 2.2, .5); },
    vrati() { stanje.ti.cx = stanje.on.cx = 0; lopta.visible = senka.visible = false; istorija.length = 0; },
    slikaLika() { return [stanje.ti.x, stanje.on.x]; },
    ugasi() { ziv = false; cancelAnimationFrame(radi); ti.otpusti(); on.otpusti(); publika?.otpusti(); r.dispose(); r.forceContextLoss(); },
  };
}
