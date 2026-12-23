'use strict';
// Protivnik nedelje: Stari ja dobije lik po onome što si u prethodne dve nedelje najviše preskakao. U duelu ima kartu koja bije
// baš tu slabost, a pocepaš je ako to danas uradiš. Rečenice gađaju navike, nikad izgled ni druge ljude.
const RIVAL = (() => {
  const DANA = 14;
  const GRANICA = 0.25; // ispod četvrtine preskočenog nema slabosti
  const KARTE = {
    dah: (n) => ({ vrsta: 'dah', n, opis: `Uzima ti ${n} daha, a između poena se sporije oporavljaš.` }),
    zakljucaj: () => ({ vrsta: 'zakljucaj', n: 2, opis: 'Dva poena igraš bez posebnih karata.' }),
    magla: () => ({ vrsta: 'magla', n: 2, opis: 'Dva poena ne vidiš kolika ti je šansa.' }),
    brzina: () => ({ vrsta: 'brzina', n: 6, opis: 'Šest njegovih udaraca imaš upola manje vremena da ga pročitaš.' }),
    uzima: () => ({ vrsta: 'uzima', n: 1, opis: 'Uzima ti najjaču kartu do kraja duela.' }),
    odmoran: () => ({ vrsta: 'odmoran', n: 1, opis: 'Vraća sebi sav dah i igra nivo jače.' }),
  };
  // ime, „protiv koga“, ime karte, šta karta radi, čime se cepa, rečenice; {l} i {o} = preskočeno i od koliko
  const LICA = {
    trening: ['Kauč', 'Kauča', 'Nema kondicije', KARTE.dah(6), 'odradi trening', ['Preskočio si {l} od {o} treninga. Ja ne moram ni da ustanem.', 'Ti skupljaš izgovore, ja skupljam poene. Kauč je i danas slobodan.', 'Teg te nije čekao. Kauč jeste.', 'Kažeš „sutra“. Čuo sam to {l} puta za dve nedelje.']],
    skrol: ['Skroler', 'Skrolera', 'Još jedan video', KARTE.zakljucaj(), 'upiši skrol, najviše sat', ['Preko sat skrola {l} od {o} dana. Palac ti je najtreniraniji mišić.', 'Samo još jedan video. Tako sam te dobio i prošli put.', 'Ne moram ja tebe da pobedim. Dovoljno je da ti telefon bude pri ruci.', 'Dok ti gledaš tuđe treninge, ja uzimam tvoj gem.']],
    san: ['Noćna ptica', 'Noćne ptice', 'Teški kapci', KARTE.magla(), 'spavaj sedam sati', ['Manje od 7 sati sna {l} od {o} noći. Umornog te dobijam bez trčanja.', 'Mišići rastu dok spavaš. Zato ti ja puštam još jednu epizodu.', 'Ponoć je moj termin. Tada si najslabiji.', 'Lezi ti samo kasno. Sutra ujutru ja biram ko vodi.']],
    jutro: ['Pidžama', 'Pidžame', 'Još pet minuta', KARTE.brzina(), 'završi jutarnju listu', ['Jutro ti je propalo {l} od {o} puta. Do podneva sam već servirao za gem.', 'Još pet minuta. Pa još pet. Pa je ručak.', 'Tri sitnice ujutru, i na njima vodim.', 'Ko izgubi jutro, ceo dan juri. Ti juriš, ja sedim.']],
    plan: ['Odlagač', 'Odlagača', 'Od ponedeljka', KARTE.uzima(), 'završi plan dana', ['Plan dana nisi završio {l} od {o} puta. Lepo pišeš, slabo precrtavaš.', 'Od ponedeljka, jel da? Kod tebe je uvek neki ponedeljak.', 'Spisak je dugačak, a dan kratak. Na to računam.', 'Obećao si sebi. Dobro, i ranije si.']],
    ogledalo: ['Ogledalo', 'Ogledala', 'Isti kao ti', KARTE.odmoran(), 'osvoji gem dana', ['Dve nedelje ne nalazim rupu. Zato čekam da se opustiš.', 'Dobar si. Jedan loš dan mi je dovoljan.', 'Nemam više čime da te gađam. Osim tobom.']],
    nov: ['Stari ja', 'Starog ja', 'Stara navika', KARTE.dah(3), 'osvoji gem dana', ['Još te učim. Daj mi koji dan pa ćemo da vidimo.', 'Svi krenu jako. Zanima me druga nedelja.']],
  };
  // navika sa liste: lik po ikonici stavke (pocetna.js, ikonaStavke)
  const NAVIKE = {
    voda: ['Suvo grlo', 'Suvog grla', 'Prazna čaša', KARTE.dah(5), 'Čaša ti je na pola metra. I opet ništa.'], kap: ['Krmeljko', 'Krmeljka', 'Hladna voda? Ne hvala', KARTE.brzina(), 'Voda je hladna, krevet topao. Znam šta biraš.'],
    knjiga: ['Nečitko', 'Nečitka', 'Samo naslovi', KARTE.uzima(), 'Pročitao si naslov. I to se računa, jel da?'], koraci: ['Lift', 'Lifta', 'Dva sprata liftom', KARTE.dah(5), 'Dva sprata, a ti čekaš lift.'],
    pilula: ['Zaboravko', 'Zaboravka', 'Ups', KARTE.dah(5), 'Stoji na stolu, gledaš u nju i prođeš.'], krevet: ['Haos', 'Haosa', 'Nenamešten krevet', KARTE.uzima(), 'Krevet ostavljaš spreman da se vratiš u njega.'],
    olovka: ['Prazan list', 'Praznog lista', 'Zapamtiću ja to', KARTE.uzima(), 'Zapamtićeš, naravno. Kao i juče.'], sijalica: ['Ponavljač', 'Ponavljača', 'Učiću sutra', KARTE.uzima(), 'Učićeš sutra. Sutra ću te čekati i ja.'],
    trening: ['Kauč', 'Kauča', 'Preskočena serija', KARTE.dah(5), 'Dva minuta posla, a ti ga zaobilaziš ceo dan.'], jabuka: ['Pekara', 'Pekare', 'Samo jedan burek', KARTE.dah(5), 'Plan ishrane ti piše pekara na ćošku.'],
    nota: ['Tišina', 'Tišine', 'Druga pesma', KARTE.dah(3), 'Tiho je. Meni to odgovara.'], slusalica: ['Nedostupan', 'Nedostupnog', 'Javiću se posle', KARTE.uzima(), 'Javićeš se posle. Svi znamo kad je posle.'],
    metla: ['Haos', 'Haosa', 'Srediću vikendom', KARTE.uzima(), 'Nered raste i bez tvoje pomoći. Vežbam ga svaki dan.'], telefon: ['Skroler', 'Skrolera', 'Još jedan video', KARTE.zakljucaj(), 'Telefon ti je bliži od svega na spisku.'],
    vetar: ['Nervoza', 'Nervoze', 'Plitak dah', KARTE.dah(5), 'Nemaš minut da udahneš. Imaš sat za skrol.'], mec: ['Lenjivac', 'Lenjivca', 'Mrzi me', KARTE.dah(5), 'Mrzi te. Ne brini, mene ne mrzi da te pobedim.'],
  };
  // šta nosi u duelu: kauč ima tapaciran dezen, noćna ptica zvezde, pidžama pruge; ogledalo nosi isto što i ti
  const ODELA = { trening: { tip: 16, boja: '#7a5a44', b1: '#5b3f2e', b2: '#c9ad86', okov: '#5b3f2e' }, skrol: { tip: 1, boja: '#23272f', b1: '#4aa3ff', b2: '#4aa3ff', okov: '#4aa3ff' }, san: { tip: 10, boja: '#1c2442', b1: '#d6defc', okov: '#d6defc' }, jutro: { tip: 2, boja: '#9db9dd', b1: '#f4f7fb', okov: '#f4f7fb' }, plan: { tip: 12, boja: '#b9a46a', b1: '#8f7d4c', okov: '#6d5f38' } };
  const VODIS = ['Vodiš. Uživaj dok traje.', 'Dobar početak. Znam ja kako ti se to završi.', 'Ne slavi. Isto ovo treba i sutra.'];
  const TEZINA = { trening: 1.2, skrol: 1.1, san: 1.05, jutro: 1, plan: 0.95, navika: 0.9 }; // pri sličnom udelu prednost ima krupnija stvar

  // Šta je preskakano u `DANA` dana pre `do_`: [{ vrsta, lose, od, udeo, tekst }], najgore prvo. Tajm-aut se ne računa.
  function slabosti(s, do_) {
    const z = {};
    const upisi = (kljuc, vrsta, lose, tekst) => { const x = (z[kljuc] ??= { vrsta, lose: 0, od: 0, tekst }); x.od++; if (lose) x.lose++; };
    for (let i = 1; i <= DANA; i++) {
      const k = pomeri(do_, -i);
      if (k < (s.pocetak || '') || s.tajmaut?.includes(k)) continue;
      const [jutro, trening, , plan] = deloviDana(s, k);
      const u = s.done[k] || {};
      const v = s.time[k] || {};
      if (jutro.od) upisi('jutro', 'jutro', !jutro.ima);
      if (trening.id === 'trening') upisi('trening', 'trening', !trening.ima);
      if (plan.od) upisi('plan', 'plan', !plan.ima);
      if (v.san) upisi('san', 'san', v.san < 420);
      if ('skrol' in v || skrolFali(s, k)) upisi('skrol', 'skrol', !('skrol' in v) || v.skrol > 60);
      for (const h of stavkeZa(s, k).habits) if (!h.jutro) upisi(`n:${h.id}`, 'navika', !(h.id in u), h.text);
    }
    const najmanje = { trening: 3, navika: 6 };
    return Object.entries(z).filter(([, x]) => x.od >= (najmanje[x.vrsta] || 4)).map(([kljuc, x]) => ({ ...x, id: kljuc.replace(/^n:/, ''), udeo: x.lose / x.od }))
      .sort((a, b) => b.udeo * TEZINA[b.vrsta] - a.udeo * TEZINA[a.vrsta]);
  }
  // Ko igra protiv tebe u nedelji koja počinje u ponedeljak `pon`. Zavisi samo od dana pre nje, pa se tokom nedelje ne menja.
  function ko(s, pon, ikona = () => 'mec') {
    const [x] = slabosti(s, pon);
    const vrsta = !x ? 'nov' : x.udeo >= GRANICA ? x.vrsta : 'ogledalo';
    const n = vrsta === 'navika' ? NAVIKE[ikona(x.tekst)] || NAVIKE.mec : null;
    const [ime, protiv, karta, dejstvo, cepa, fraze] = n ? [n[0], n[1], n[2], n[3], `uradi „${x.tekst}“`, [`„${x.tekst}“: preskočeno {l} od {o} puta. To više nije zaborav, to je navika.`, n[4], `„${x.tekst}“ držiš na spisku kao ukras.`]] : LICA[vrsta];
    return { vrsta, id: vrsta === 'navika' ? x.id : vrsta, ime, protiv, karta: { ime: karta, ...dejstvo }, cepa, lose: x?.lose || 0, od: x?.od || 0, odelo: vrsta === 'ogledalo' ? 'isto' : ODELA[vrsta] || null, fraze: fraze.map((f) => f.replace('{l}', x?.lose).replace('{o}', x?.od)) };
  }
  // Da li je njegova karta za dan `k` pocepana: uradio si baš ono što inače preskačeš.
  function pocepana(s, k, r) {
    const [jutro, drugi, , plan] = deloviDana(s, k);
    const v = s.time[k] || {};
    return { trening: drugi.ima, skrol: 'skrol' in v && v.skrol <= 60, san: (v.san || 0) >= 420, jutro: jutro.ima, plan: plan.ima, navika: r.id in (s.done[k] || {}) }[r.vrsta] ?? Boolean(s.gemovi?.[k]);
  }
  const fraza = (r, dan, vodis) => { const f = vodis ? [...VODIS, r.fraze[0]] : r.fraze; return f[dan % f.length]; };
  return { slabosti, ko, pocepana, fraza, LICA, NAVIKE, KARTE };
})();

if (typeof module !== 'undefined') module.exports = RIVAL;
