'use strict';
// Ishrana: dnevni cilj (kcal i makronutrijenti), procena obroka bez interneta i provera sačuvanih obroka.
// Lični podaci (pol, godine, visina, težina) nisu ovde: stižu iz profila koji aplikacija čuva na telefonu.
// U pregledaču je sve pod jednim imenom, ISHRANA, jer napredak.js već ima `broj` i `mera` na vrhu.

const ISHRANA = (() => {
  const MAKRO = ['kcal', 'proteini', 'ugljeni', 'masti'];
  // Više od ovoga ne može biti jedan obrok, pa je to sigurno greška.
  const NAJVISE_OBROK = { kcal: 10000, proteini: 600, ugljeni: 1500, masti: 800 };
  const naDecimalu = (x) => Math.round(x * 10) / 10;
  const uOpsegu = (x, max) => Math.min(max, Math.max(0, Number.isFinite(x) ? x : 0));
  const jeObjekat = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const ocistiTekst = (x) => String(x ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  // kcal na ceo broj, grami na jednu decimalu, sve u granicama jednog obroka
  const makroi = (o) => Object.fromEntries(MAKRO.map((k) => [k, (k === 'kcal' ? Math.round : naDecimalu)(uOpsegu(o?.[k], NAJVISE_OBROK[k]))]));

  // ---------- dnevni cilj ----------
  // Izvori: Mifflin i sar. 1990 (AJCN, potrošnja u mirovanju); Jäger i sar. 2017 (ISSN, proteini 1,4–2 g/kg); Morton i sar. 2018 (BJSM, proteini do oko 2,2 g/kg); Helms i sar. 2014 (JISSN, manjak i masti na definiciji).
  const CILJEVI_ISHRANE = {
    odrzavanje: { puta: 1, proteini: 1.8, masti: 1 },
    rekompozicija: { puta: 1, proteini: 2.2, masti: 0.9 }, // ista težina, više proteina
    masa: { puta: 1.1, proteini: 2, masti: 1 }, // +10 %, da raste mišić, a ne salo
    definicija: { puta: 0.8, proteini: 2.2, masti: 0.8 }, // −20 %
  };
  // profil = { pol: 'm' | 'z', godine, visina (cm), aktivnost (1,2 sedi … 1,9 težak rad i trening), cilj }
  const ispravanProfil = (p) => jeObjekat(p) && Object.keys(p).sort().join() === 'aktivnost,cilj,godine,pol,visina' &&
    ['m', 'z'].includes(p.pol) && Number.isInteger(p.godine) && p.godine >= 14 && p.godine <= 99 &&
    Number.isFinite(p.visina) && p.visina >= 120 && p.visina <= 230 &&
    Number.isFinite(p.aktivnost) && p.aktivnost >= 1.2 && p.aktivnost <= 1.9 && Object.keys(CILJEVI_ISHRANE).includes(p.cilj);
  // { kcal, proteini, ugljeni, masti } za ceo dan; null dok profil ili težina nisu potpuni.
  // shortcut: proteini i masti idu po ukupnoj težini; kod velike gojaznosti bolje po ciljanoj, inače ugljeni padnu na nulu.
  // potrosnja: izmereno iz vage i obroka (izVage); bez nje se računa po formuli.
  const ciljevi = (profil, tezinaKg, potrosnja) => {
    if (!ispravanProfil(profil) || !(Number.isFinite(tezinaKg) && tezinaKg >= 30 && tezinaKg <= 300)) return null;
    const c = CILJEVI_ISHRANE[profil.cilj];
    const mirovanje = 10 * tezinaKg + 6.25 * profil.visina - 5 * profil.godine + (profil.pol === 'm' ? 5 : -161);
    const kcal = Math.round(((potrosnja || mirovanje * profil.aktivnost) * c.puta) / 10) * 10;
    const proteini = Math.round(c.proteini * tezinaKg);
    const masti = Math.round(c.masti * tezinaKg);
    return { kcal, proteini, ugljeni: Math.max(0, Math.round((kcal - 4 * proteini - 9 * masti) / 4)), masti };
  };

  // Dnevna potrošnja po formuli, bez cilja.
  const poFormuli = (profil, kg) => { const c = ciljevi({ ...profil, cilj: 'odrzavanje' }, kg); return c && c.kcal; };

  // ---------- stvarna potrošnja, iz vage ----------
  // Telo je najbolji merač: potrošeno = pojedeno − (promena težine × 7700 kcal/kg). Težina od dana do dana skače i po kilo zbog vode, pa se gleda
  // prava kroz četiri nedelje, a rezultat se meša sa formulom: što je manje merenja, to se više veruje formuli.
  const KG_KCAL = 7700;
  const ZELJENO = { odrzavanje: 0, rekompozicija: 0, masa: 0.0025, definicija: -0.006 }; // promena težine nedeljno, kao deo telesne težine
  // merenja: [[datum, kg], …] po redu; uneto: { datum: kcal }; formula: poFormuli(); danas: do kog dana se gleda.
  // → { spremno: false, merenja } dok nema bar četiri merenja u deset dana, inače { spremno, nedeljno, sigurno, nacin, potrosnja?, razlika }:
  //   'obroci' = potrošnja je izmerena; 'vaga' = obroka je premalo, pa se zna samo koliko kcal dnevno više (+) ili manje (−) nego do sada treba.
  function izVage(merenja, uneto, formula, cilj, danas) {
    const dan = (k) => Math.round(Date.parse(k) / 864e5);
    const d0 = dan(danas);
    const t = merenja.filter(([k]) => dan(k) <= d0 && d0 - dan(k) <= 28).map(([k, kg]) => [dan(k) - d0, kg]);
    const raspon = t.length ? t.at(-1)[0] - t[0][0] : 0;
    if (t.length < 4 || raspon < 10 || !(formula > 0)) return { spremno: false, merenja: t.length, raspon };
    const n = t.length;
    const sx = t.reduce((a, [x]) => a + x, 0) / n;
    const sy = t.reduce((a, [, y]) => a + y, 0) / n;
    const xx = t.reduce((a, [x]) => a + (x - sx) ** 2, 0);
    const b = t.reduce((a, [x, y]) => a + (x - sx) * (y - sy), 0) / xx; // kg na dan
    const rasip = Math.max(0.4, Math.sqrt(t.reduce((a, [x, y]) => a + (y - sy - b * (x - sx)) ** 2, 0) / Math.max(1, n - 2)));
    const se = rasip / Math.sqrt(xx);
    const zeljeno = ((ZELJENO[cilj] ?? 0) * sy) / 7;
    const osnova = { spremno: true, merenja: n, nedeljno: b * 7, sigurno: Math.abs(b) > se };
    const od = t[0][0];
    const obroci = Object.entries(uneto || {}).filter(([k, v]) => dan(k) - d0 >= od && dan(k) < d0 && v >= 0.7 * formula).map(([, v]) => v); // polovično upisan dan nije merenje, i cilj ne sme da padne zbog njega
    if (obroci.length >= 8 && obroci.length >= 0.4 * raspon) {
      const s = obroci.reduce((a, v) => a + v, 0) / obroci.length;
      const vs = obroci.reduce((a, v) => a + (v - s) ** 2, 0) / (obroci.length - 1) / obroci.length;
      const v = (KG_KCAL * se) ** 2 + vs + (0.06 * s) ** 2;
      const v0 = 280 ** 2;
      const potrosnja = Math.min(1.25 * formula, Math.max(0.85 * formula, ((s - b * KG_KCAL) / v + formula / v0) / (1 / v + 1 / v0)));
      return { ...osnova, nacin: 'obroci', dana: obroci.length, potrosnja: Math.round(potrosnja / 10) * 10 };
    }
    const verujem = 0.04 ** 2 / (0.04 ** 2 + se ** 2);
    return { ...osnova, nacin: 'vaga', razlika: Math.round((Math.max(-600, Math.min(600, (zeljeno - b) * KG_KCAL * verujem)) / 50)) * 50 };
  }

  // ---------- procena bez interneta ----------
  // Reči se porede bez kvačica (č ć š ž đ → c c s z dj). "*" prima padežne nastavke (jaje, jaja, jajeta, jajima),
  // "?" bilo koju reč, "#" nadev, pa je "pita sa sirom" jedna stavka, a "burek sa jogurtom" dve.
  const NASTAVAK = '(?:a|e|i|o|u|om|em|ima|ama|og|oga|oj|im|ih|eg|ega|ovi|ova|ove|ovima|evi|eva|eve|evima|eta|etu|etom|etima)?';
  const NADEV = 'sir mes krompir spanac pecurk jabuk visnj sljiv kajsij tikv kupus zelj sunk piletin cokolad dzem pekmez vanil krem nutel eurokrem kajmak jaj tunjevin kulen salam virsl kobasic orah oras mak bundev luk pavlak kackavalj paradajz paprik lesnik lesnic plazm keks banan jagod malin borovnic';
  const uzorak = (rec) => new RegExp(rec === '?' ? '^[a-z]+$'
    : rec === '#' ? `^(?:${NADEV.replace(/ /g, '|')})${NASTAVAK}$`
      : rec.endsWith('*') ? `^${rec.slice(0, -1)}${NASTAVAK}$` : `^${rec}$`);
  const reci = (s) => s.split(' ').map(uzorak);
  const ima = (lista, t) => lista.some((r) => r.test(t));
  const bezKvacica = (t) => t.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/\p{M}/gu, '');

  // Namirnica; reči po kojima se prepoznaje; kcal, proteini, ugljeni hidrati, masti na 100 g (ml);
  // porcija u g kad količina nije navedena, pa po potrebi kom (jedan komad), parce (parče, šnita) i casa (čaša tog pića).
  // Vrednosti su zaokružene, po USDA FoodData Central (javno dobro); domaća jela kojih tamo nema su približna, iz sastojaka.
  const TABELA = `
jaje; jaj*; 143 12.6 0.7 9.5; 110 kom55
omlet; omlet*; 154 10.6 0.6 11.7; 150
kajgana; kajgan*; 149 10 1.6 11; 150
mleko; mlek*, kravlj* mlek*; 57 3.2 4.7 2.8; 250
kiselo mleko; kisel* mlek*; 58 3.2 4.3 2.8; 200
biljno mleko; biljn* mlek*, ovsen* mlek*, sojin* mlek*, bademov* mlek*, kokosov* mlek*; 45 1.5 6.5 1.5; 250
jogurt; jogurt*, kefir*; 60 3.3 4.5 3; 250
grčki jogurt; grck* jogurt*, skyr*; 97 9 4 5; 150 kasika20
beli sir; sir*, bel* sir*, kravlj* sir*, fet*, fet* sir*; 264 14 4 21; 60 parce50
mladi sir; mlad* sir*, svez* sir*, posn* sir*, krem sir*, cottage*, cottage sir*; 98 11 3.4 4.3; 100 kasika20
kačkavalj; kackavalj*, gaud*, trapist*, edamer*, ementaler*, zut* sir*, tvrd* sir*; 356 25 2 27; 40 parce20
kajmak; kajmak*; 390 4.5 2.5 40; 30
pavlaka; pavlak*, kisel* pavlak*, mileram*; 198 2.4 4.6 19; 30 kasika15
puter; puter*, maslac*; 717 0.9 0.1 81; 10 kasika10
hleb; hleb*; 266 7.6 51 3.3; 80 kom40 parce40
integralni hleb; integraln* hleb*, crn* hleb*, raz* hleb*, integraln* tost*; 252 12.5 43 3.5; 80 kom40 parce40
tost; tost*; 266 7.6 51 3.3; 50 kom25 parce25
pecivo; peciv*, kifl*, kiflic*, zemick*, perec*, pogac*, pogacic*, baget*; 300 10 52 6; 80 kom80 parce80
lepinja; lepinj*, somun*, tortilj*; 275 9 55 1.2; 120 kom120
kroasan; kroasan*, kroasan* sa #, kroasan* s #; 406 8 46 21; 60 kom60
burek; burek*, burek* sa #, burek* s #; 290 9 24 18; 250 kom250 parce250
gibanica; gibanic*, pit* sa sir*, pit* s sir*, sirnic*; 280 10 22 17; 200 parce200
pita; pit*, pit* sa #, pit* s #, pit* od #, zeljanic*, krompirus*, savijac*, strudl*; 250 6 30 12; 200 kom200 parce150
pica; pic*, pizz*, pic* sa #, pic* s #; 266 11.4 33 9.7; 300 kom600 parce110
proja; proj*, kukuruzn* hleb*; 300 7 45 10; 150 parce100
kačamak; kacamak*, palent*; 60 1.4 13 0.2; 300
krofna; krofn*, krofn* sa #, krofn* s #, ustipak, ustipc*, mekik*, priganic*; 400 6 48 21; 70 kom70
palačinke; palacink*; 227 6.4 28 9.7; 150 kom60
sendvič; sendvic*, sendvic* sa #, sendvic* s #; 250 12 27 10; 200 kom200
hamburger; hamburger*, burger*, cizburger*; 250 13 24 12; 220 kom220
giros; giros*, gyros*, doner*, kebab*, kebap*; 220 11 20 11; 350 kom350
pirinač; pirinac, pirinc*, basmati*; 130 2.7 28 0.3; 200 casa180
rižoto; rizot*; 140 4 20 5; 300
testenina; testenin*, spaget*, makaron*, pene, fusil*, rezanc*, njok*; 158 5.8 31 0.9; 250 casa140
špagete bolonjeze; spaget* bolonjez*, bolonjez*, makaron* sa mleven* mes*, testenin* sa mleven* mes*, makaron* sa mes*; 150 8 18 5; 350
lazanje; lazanj*; 150 9 14 6; 300
ovsene pahuljice; ovsen* pahuljic*, ovsen* kas*, ovsen*, zob*; 380 13 68 6.5; 50 kasika8 casa90
musli; musli*, granol*, zitaric*, pahuljic*, kornfleks*, kukuruzn* pahuljic*; 370 9 70 6; 50 casa45
kukuruz; kukuruz*; 96 3.4 21 1.5; 150
kokice; kokic*; 500 9 57 28; 50 saka10
krekeri; kreker*, stapic*, slan* stapic*, grisin*, perecic*; 410 10 75 8; 50
čips; cips*; 536 7 53 35; 50 saka15
piletina; piletin*, pilec* prs*, pilec* fil*, pilec* file*, pilec* mes*, bel* mes*; 165 31 0 3.6; 150 kom150
pileći batak; batak*, batac*, karabatak*, zabatak*, pilec* batak*, pilec* batac*, krilc*, pilec* krilc*; 229 23 0 15; 200 kom100
pohovana piletina; pohovan*, pohovan* piletin*, snicl*, beck* snicl*, karadjordjev* snicl*, pilec* snicl*, nagets*; 260 25 9 13; 200 kom150
ćuretina; curetin*, curec* prs*, curec* fil*, curec* file*, curk*; 147 30 0 2; 150
svinjetina; svinjetin*, svinjsk* vrat*, vratin*, krmenadl*, kremenadl*, svinjsk* snicl*, svinjsk* mes*, kare*; 242 27 0 14; 200 kom200
pečenje; pecenj*, prasetin*, jagnjetin*, jagnj*, prase, praset*; 280 25 0 20; 200
junetina; junetin*, govedin*, junec* mes*, govedj* mes*, biftek*, stek*, ramstek*, rozbif*, teletin*; 220 26 0 12; 200 kom200
meso; mes*; 250 26 0 16; 150
mleveno meso; mleven* mes*, mleven*; 270 25 0 18; 150
ćevapi; cevap*, cevapcic*; 260 18 2 20; 250 kom25
pljeskavica; pljeskavic*, gurmansk* pljeskavic*, punjen* pljeskavic*; 260 18 2 20; 200 kom200
kobasica; kobasic*, virsl*, hrenovk*, kranjsk*; 300 14 2 26; 100 kom60
šunka; sunk*, pecenic*, pilec* sunk*, curec* sunk*; 145 17 2 8; 50 kom20 parce20
pršut; prsut*; 250 26 0 16; 50 parce15
salama; salam*, kulen*, cajn* kobasic*, suv* vrat*, suvomesnat*; 400 22 1.5 34; 50 parce10
slanina; slanin*; 541 37 1.4 42; 30
gulaš; gulas*, paprikas*, perkelt*; 140 10 6 8; 350
sarma; sarm*; 150 8 8 9; 300 kom100
musaka; musak*; 160 8 11 9; 350
punjene paprike; punjen* paprik*; 120 6 9 6; 300 kom150
riba; rib*, oslic*, pastrmk*, saran*, smudj*, skus*, riblj* fil*, riblj* file*; 120 21 0 4; 200 kom200
losos; losos*; 206 22 0 12.4; 150
tunjevina; tunjevin*, tun*; 198 29 0 8.2; 100 kom100
sardine; sardin*; 208 25 0 11.5; 90 kom90
pasulj; pasulj*, grah*; 110 6.5 13 3.5; 350
prebranac; prebranac, prebranc*; 160 7 17 7; 250
sočivo; sociv*; 110 7 15 2.5; 350
leblebije; leblebij*, slanutak, slanutk*; 164 8.9 27 2.6; 150
humus; humus*; 166 7.9 14.3 9.6; 50 kasika15
grašak; grasak, grask*; 90 5 12 3; 300
boranija; boranij*, mahun*; 60 2.5 7 2.5; 300
supa; sup*, corb*, potaz*, krem sup*; 50 3 5 2; 300
krompir; krompir*, kuvan* krompir*, mlad* krompir*, krompir* salat*; 87 1.9 20 0.1; 200
pečeni krompir; pecen* krompir*, pekarsk* krompir*, krompir* iz rern*, krompir* u rern*, restovan* krompir*; 150 2.5 22 6; 200
pire krompir; pire, pire krompir*, pire od krompir*, krompir* pire; 113 1.9 16 4.2; 200
pomfrit; pomfrit*, przen* krompir*, pomfri; 312 3.4 41 15; 150
salata; salat*, srpsk* salat*, mesan* salat*, zelen* salat*, sezonsk* salat*, paradajz salat*; 60 1 4 4.5; 200
šopska salata; sopsk* salat*; 100 3.5 4 8; 250
ruska salata; rusk* salat*, francusk* salat*; 200 3 9 17; 150
kupus; kupus*, kupus salat*, kisel* kupus*; 45 1.2 5 2.5; 200
paradajz; paradajz*; 18 0.9 3.9 0.2; 150 kom120
krastavac; krastavac, krastavc*, kornison*; 15 0.7 3.6 0.1; 150 kom200
paprika; paprik*, babur*; 26 1 6 0.3; 100 kom120
šargarepa; sargarep*, mrkv*; 41 0.9 9.6 0.2; 100 kom70
brokoli; brokol*, karfiol*, kelj*, prokelj*; 35 2.4 7.2 0.4; 150
spanać; spanac*, blitv*; 23 3 3.8 0.3; 200
pečurke; pecurk*, sampinjon*, gljiv*; 28 2.2 5.3 0.5; 150
povrće; povrc*, tikvic*, patlidzan*, grilovan* povrc*, mesan* povrc*, djuvec*; 50 1.5 7 2; 200
ajvar; ajvar*, pindjur*, ljutenic*; 110 1.5 9 7.5; 50 kasika20
masline; maslin*; 145 1 3.8 15; 30 kom4
avokado; avokad*; 160 2 8.5 15; 100 kom150
luk; luk*, crn* luk*, mlad* luk*, bel* luk*, praziluk*; 40 1.1 9.3 0.1; 50
jabuka; jabuk*; 52 0.3 14 0.2; 180 kom180
banana; banan*; 89 1.1 23 0.3; 120 kom120
pomorandža; pomorandz*, narandz*; 47 0.9 12 0.1; 150 kom150
mandarina; mandarin*, klementin*; 53 0.8 13 0.3; 80 kom80
kruška; krusk*; 57 0.4 15 0.1; 180 kom180
breskva; breskv*, nektarin*; 39 0.9 9.5 0.3; 150 kom150
kajsija; kajsij*; 48 1.4 11 0.4; 100 kom35
šljiva; sljiv*; 46 0.7 11 0.3; 100 kom30
grožđe; grozdj*; 69 0.7 18 0.2; 150
jagode; jagod*; 32 0.7 7.7 0.3; 150 kom12
bobičasto voće; malin*, borovnic*, kupin*, ribizl*, visnj*, tresnj*, brusnic*; 55 1 13 0.5; 100
lubenica; lubenic*; 30 0.6 7.6 0.2; 300 kom300 parce300
dinja; dinj*; 34 0.8 8.2 0.2; 250 kom250 parce250
kivi; kivi; 61 1.1 15 0.5; 75 kom75
ananas; ananas*; 50 0.5 13 0.1; 150
suvo voće; suv* sljiv*, suv* grozdj*, suv* voc*, suv* smokv*, suv* kajsij*, suv* brusnic*, urm*, grozdjic*; 280 2.5 70 0.5; 40 saka40
voće; voc*, vocn* salat*, smokv*; 55 0.7 13 0.2; 150
orasi; orah*, oras*; 654 15 14 65; 30 kom5 saka30
bademi; badem*; 579 21 22 50; 30 kom1.2 saka30
lešnici; lesnik*, lesnic*; 628 15 17 61; 30 saka30
kikiriki; kikiriki*, kikirikij*; 585 24 21 50; 30 saka30
kikiriki puter; kikiriki puter*, kikiriki maslac*, puter* od kikirikij*; 588 25 20 50; 20 kasika16
semenke; semenk*, suncokret*, bundev* semenk*, susam*; 582 19 24 50; 30 saka30 kasika10
indijski orah; indijsk* orah*, indijsk* oras*, indijsk*; 553 18 30 44; 30 saka30
orašasti plodovi; orasast* plod*, orasast*, studentsk* hran*; 594 17 25 51.5; 30 saka30
čokolada; cokolad*, cokoladic*; 535 7.7 59 30; 50 kom100
čokoladni namaz; cokoladn* namaz*, nutel*, eurokrem*; 541 5.4 58 31; 20 kasika15
keks; keks*, biskvit*, plazm*, napolitank*, vafl*; 450 7 70 15; 50 kom10
kolač; kolac*, kolacic*, tort*, krempit*, baklav*, tulumb*, kuglof*, mafin*, brauni*, cizkejk*; 380 5 50 18; 100 kom100 parce100
sladoled; sladoled*; 207 3.5 24 11; 100 kom50
med; med, meda, medu, medom; 304 0.3 82 0; 20 kasika20
džem; dzem*, marmelad*, pekmez*; 278 0.4 69 0.1; 20 kasika20
šećer; secer*; 387 0 100 0; 5 kom4 kasika12
slatkiši; slatkis*, bombon*, lizalic*, karamel*; 400 3 80 8; 50 kom5
proteinska čokoladica; protein* bar*, protein* plocic*, protein* cokoladic*, proteinsk* bar*, proteinsk* plocic*, proteinsk* cokoladic*; 360 33 35 12; 60 kom60
protein; protein*, proteinsk*, protein* sejk*, proteinsk* sejk*, proteinsk* napitak, sejk*, whey, surutk*; 400 78 8 6; 30 kom30
kreatin; kreatin*; 0 0 0 0; 5
majonez; majonez*, tartar*; 680 1 0.6 75; 15 kasika15
kečap; kecap*; 101 1 27 0.1; 15 kasika15
ulje; ulj*, maslinov* ulj*, suncokretov* ulj*; 884 0 0 100; 10 kasika10
voda; vod*, mineraln* vod*, kisel* vod*; 0 0 0 0; 250
kafa; kaf*, espres*, espresso, turs* kaf*, domac* kaf*, crn* kaf*; 2 0.1 0 0; 100
kafa s mlekom; kaf* sa mlek*, kaf* s mlek*, kapucin*, late, latte, nes, nes kaf*, neskaf*, nescafe, makijat*, bel* kaf*; 30 1.6 2.5 1.5; 200
čaj; caj*, caj* od ?; 1 0 0.2 0; 250
sok; sok*, sok* od ?, cedjen* sok*, cedjen* sok* od ?, gaziran* sok*, koka kol*, coca col*, kokakol*, pepsi*, fant*, sprajt*, limunad*, energetsk* pic*, energetsk*, leden* caj*; 45 0.4 11 0.1; 250
pivo; piv*; 43 0.5 3.6 0; 500 kom500 casa500
vino; vin*, spricer*; 83 0.1 2.6 0; 150 kom150 casa150
rakija; rakij*, viski*, votk*, vinjak*, dzin*, konjak*, tekil*, liker*; 231 0 0 0; 50 kom50 casa50
topla čokolada; topl* cokolad*, kakao*; 77 3.5 11 2.3; 250
mocarela; mocarel*, mozarel*; 280 28 3 17; 125 kom125
parmezan; parmezan*; 431 38 4 29; 10 kasika5
sirni namaz; sirn* namaz*, topljen* sir*, sir* za mazanj*; 240 9 6 20; 20 kasika15
čokoladno mleko; cokoladn* mlek*, kakao mlek*; 83 3.2 12 2.5; 250 casa250
ajran; ajran*; 36 1.7 2.5 2; 250 casa250
belance; belanc*, belanac; 52 11 0.7 0.2; 100 kom33
žumance; zumanc*; 322 16 3.6 27; 17 kom17
puding; puding*; 120 3 20 3; 150 kom150
proteinski puding; protein* puding*, proteinsk* puding*; 75 10 6 1.5; 200 kom200
sutlijaš; sutlijas*; 130 3.5 21 3.5; 200 kom200
piroška; pirosk*; 300 8 30 16; 120 kom120
prženice; przenic*, pohovan* hleb*; 280 8 30 14; 100 kom50
popara; popara, popare, poparu, poparom; 200 6 30 6; 250
kinoa; kinoa, kinoj*, kvinoj*; 120 4.4 21 1.9; 150 casa185
bulgur; bulgur*; 83 3.1 19 0.2; 150 casa180
heljda; heljd*; 92 3.4 20 0.6; 150 casa170
kus-kus; kuskus*, kus kus*; 112 3.8 23 0.2; 150 casa160
griz; griz*; 85 3.5 13 2.3; 250
pirinčane galete; galet*, pirincan* galet*, pirincan* kreker*, kukuruzn* galet*; 387 8 82 2.8; 18 kom9
džigerica; dzigeric*, jetr*, jetric*; 165 26 4 4.5; 150
vešalica; vesalic*; 250 25 0 16; 250 kom250
roštilj; rostilj*, mesan* mes*; 270 22 2 19; 300
ćufte; cufte, cuft*, cufti*; 220 15 8 14; 200 kom50
mućkalica; muckalic*; 150 13 4 9; 300 tanjir350
pilav; pilav*, mes* sa pirinc*; 160 8 20 5; 300 tanjir350
podvarak; podvar*; 90 4 6 6; 300 tanjir350
sataraš; sataras*; 80 2 7 5; 250
svadbarski kupus; svadbarsk* kupus*, kupus* sa mes*; 120 8 4 8; 350 tanjir350
čvarci; cvarc*; 544 26 0 49; 50 saka30
pašteta; pastet*; 300 12 3 27; 50 kom50 kasika15
hot dog; hot dog*, hotdog*; 290 10 24 17; 150 kom150
škampi; skamp*, gambor*, kozic*, plod* mor*; 99 24 0.2 0.3; 150
lignje; lignj*; 92 15.6 3 1.4; 150
riblji štapići; riblj* stapic*; 250 13 22 12; 100 kom25
tofu; tofu*; 76 8 1.9 4.8; 150
cvekla; cvekl*; 43 1.6 10 0.2; 100
rotkvice; rotkv*, rotkvic*; 16 0.7 3.4 0.1; 50
rukola; rukol*; 25 2.6 3.7 0.7; 50 saka20
turšija; tursij*; 25 1 5 0.2; 100
paradajz sos; paradajz sos*, sos* od paradajz*, pelat*, pasat*; 30 1.3 6 0.3; 100 kasika15
pesto; pesto; 450 5 6 45; 20 kasika15
limun; limun*; 29 1.1 9 0.3; 30 kom60
grejpfrut; grejpfrut*; 42 0.8 11 0.1; 250 kom250
mango; mang*; 60 0.8 15 0.4; 150 kom200
nar; nar*; 83 1.7 19 1.2; 150 kom200
kokos; kokos, kokosa, kokosom, rendan* kokos*; 354 3.3 15 33; 20 kasika6
čia semenke; cia, chia, cia semenk*, chia semenk*; 486 17 42 31; 15 kasika12
laneno seme; lanen* sem*, lanen* semenk*; 534 18 29 42; 10 kasika10
pistaći; pistac*; 562 20 28 45; 30 saka30
bademov puter; bademov* puter*, bademov* maslac*; 614 21 19 56; 20 kasika16
tahini; tahini*; 595 17 21 54; 15 kasika15
smoki; smoki*, flips*; 520 12 54 28; 50 kom50 saka15
halva; halv*; 469 12 60 22; 50
musli pločica; musli plocic*, zitn* plocic*, energetsk* plocic*, ovsen* plocic*; 400 6 65 13; 30 kom30
vanilice; vanilic*; 480 5 60 24; 30 kom10
šampita; sampit*; 290 3 50 9; 100 kom100
žito; zito, zita, zitu, zitom; 300 6 40 13; 150 kasika20
šlag; slag, slaga, slagom; 257 3.2 12.5 22; 30 kasika10
senf; senf*; 66 4 6 3; 10 kasika10
preliv; preliv*, dresing*, sos* za salat*; 300 1 10 28; 30 kasika15
mast; mast, svinjsk* mast*; 902 0 0 100; 10 kasika12
smuti; smuti*, smoothie*; 60 1 13 0.5; 300 casa300
boza; boza, boze, bozu, bozom; 90 0.5 20 0.5; 250 casa250
izotonik; izotonik*, sportsk* pic*; 26 0 6 0; 500 kom500
gejner; gejner*, gainer*; 380 15 75 2; 100 kasika30
suši; susi, sushi; 150 6 28 1.5; 200 kom25
falafel; falafel*; 333 13 32 18; 100 kom17
pohovani kačkavalj; pohovan* kackavalj*, pohovan* sir*; 330 15 20 22; 150
wrap; wrap*, rap, rapa, rapom, tortilj* sa #, tortilj* s #; 220 10 25 9; 250 kom250
kineska hrana; kinesk* hran*, nudl*, wok*; 150 6 20 5; 350`;
  const NAMIRNICE = TABELA.trim().split('\n').map((red) => {
    const [naziv, uzorci, vrednosti, porcija] = red.split(';').map((x) => x.trim());
    const [kcal, proteini, ugljeni, masti] = vrednosti.split(' ').map(Number);
    const [por, ...dodatno] = porcija.split(' ');
    return {
      naziv, kcal, proteini, ugljeni, masti, por: Number(por),
      ...Object.fromEntries(dodatno.map((x) => [x.replace(/[\d.]+$/, ''), Number(x.match(/[\d.]+$/)[0])])),
      reci: uzorci.split(',').map((u) => reci(u.trim())),
    };
  });

  // Mere: grami za jednu meru. Broj je tačna težina (ml ≈ g) i ne množi se veličinom; funkcija zavisi od namirnice.
  const MERE = [
    ['g gr gram*', 1], ['kg kil* kilogram*', 1000], ['ml', 1], ['dl dec* decilitar*', 100], ['l litar litra litre litara', 1000],
    ['parc* parcenc* parcic*', (h) => h.parce ?? h.kom ?? h.por],
    ['snit* krisk*', (h) => h.parce ?? h.kom ?? 30],
    ['kom komad* komadic* pakovanj*', (h) => h.kom ?? h.por],
    ['porcij*', (h) => h.por],
    ['konzerv*', (h) => h.kom ?? 150],
    ['cas* solj*', (h) => h.casa ?? 250],
    ['casic* soljic*', (h) => h.casa ?? 100],
    ['tanjir*', (h) => h.tanjir ?? 350], ['cinij*', () => 300], ['kasik*', (h) => h.kasika ?? 15], ['kasicic*', () => 5],
    ['flas* krigl*', () => 500], ['flasic*', () => 250], ['limenk*', () => 330], ['kesic*', () => 50],
    ['sak*', (h) => h.saka ?? 30], ['kugl* kuglic*', () => 50], ['meric* scoop', () => 30], ['kock* kockic*', () => 5],
  ].map(([s, v]) => [reci(s), v]);
  const VELICINE = [['malo', 0.5], ['mal*', 0.7], ['sredn*', 1], ['vec*', 1.3], ['velik*', 1.5], ['pun*', 1.5], ['dupl*', 2]].map(([s, v]) => [reci(s), v]);
  const BROJ_RECI = new Map(Object.entries({
    jedan: 1, jedna: 1, jedno: 1, jednu: 1, jednog: 1, dva: 2, dve: 2, dvoje: 2, tri: 3, troje: 3, cetiri: 4, pet: 5, sest: 6,
    sedam: 7, osam: 8, devet: 9, deset: 10, par: 2, nekoliko: 3, pola: 0.5, polovina: 0.5, polovinu: 0.5, cetvrt: 0.25, cetvrtinu: 0.25,
  }));
  const VEZNICI = reci('i sa s uz pa plus a ili onda zatim posle pre');
  const NEBITNE = reci('od na u iz za po do kod jos oko otprilike cca ca kao sam si smo ste je su bio bila bilo bili jeo jela jeli ' +
    'pojeo pojela pojeli pio pila popio popila imao imala dorucak doruck* rucak ruck* vecer* uzin* obrok* trening* ujutru ujutro ' +
    'uvece popodne danas juce sinoc ceo cel* domac* kuvan* pecen* przen* grilovan* dinstan* svez* obic* zar* rern* tigan* zacin* ' +
    'so soli biber* nesto nek* necim nekim svoj* moj* ukupno light lajt masn* nemasn* obran* crn* bel* zut* crven* zelen* vocn* ' +
    'integraln* topl* hladn* sitn* krupn* tank* debel* dobr* ukusn* sve sat* min');
  const RAZDVOJ = new Set([',', ';', '+', '.', '!', '?', ':', '\n']);
  const DELOVI = /\d+\/\d+|\d+(?:[.,]\d+)?|\p{L}+|[,;+.!?:\n]/gu;
  const broj = (t) => {
    if (/^\d+\/\d+$/.test(t)) { const [a, b] = t.split('/').map(Number); return b ? a / b : null; }
    return /^\d/.test(t) ? Number(t.replace(',', '.')) : BROJ_RECI.get(t) ?? null;
  };
  const mera = (t) => MERE.find(([r]) => ima(r, t))?.[1];
  const velicina = (t) => VELICINE.find(([r]) => ima(r, t))?.[1];
  // Najduže poklapanje pobeđuje ("kiselo mleko" pre "mleko"); vraća [namirnica, broj reči].
  const nadjiNamirnicu = (tok, i) => {
    let naj = null;
    for (const h of NAMIRNICE) for (const u of h.reci) {
      if (u.length > (naj?.[1] ?? 0) && u.every((r, j) => tok[i + j] !== undefined && r.test(tok[i + j].t))) naj = [h, u.length];
    }
    return naj;
  };
  const gramaZa = (h, k) => {
    if (!k) return h.por;
    if (typeof k.mera === 'number') return (k.broj ?? 1) * k.mera;
    const osnova = k.mera ? k.mera(h) : k.broj !== undefined ? h.kom ?? h.por : h.por;
    return (k.broj ?? 1) * osnova * (k.puta ?? 1);
  };

  // { stavke: [{ naziv, namirnica, grami, kcal, proteini, ugljeni, masti }], ukupno, nepoznato: [reči], izvor: 'lokalno' }.
  // Količina stoji ispred namirnice ("2 jaja", "150g piletine", "parče hleba") ili iza nje, do zareza ili veznika ("piletina 150 g").
  const proceniLokalno = (tekst) => {
    const ulaz = String(tekst ?? '').slice(0, 300);
    const tok = [...ulaz.matchAll(DELOVI)].map((m) => ({ t: bezKvacica(m[0]), od: m.index, do: m.index + m[0].length }));
    const nadjene = [];
    const nepoznato = [];
    let kol = null; // količina koja čeka svoju namirnicu
    let poslednja = null; // namirnica bez svoje količine, može da je dobije iza sebe
    let bezSledece = false; // "kafa bez šećera"
    let nepoz = null; // [od, do] niza nepoznatih reči
    let deo = []; // namirnice od poslednjeg zareza ili veznika
    const zavrsiNepoznato = () => {
      if (nepoz) nepoznato.push(ocistiTekst(ulaz.slice(nepoz[0], nepoz[1])).slice(0, 40));
      nepoz = null;
    };
    const zavrsiDeo = () => {
      const [p, l] = deo.slice(-2);
      if (kol && poslednja) Object.assign(poslednja, { kol, do: kol.do });
      // "piletina 150g pirinač 100g": prva mera pripada prvoj namirnici, poslednja drugoj
      else if (kol && p && l && !p.kol && typeof l.kol?.mera === 'number' && typeof kol.mera === 'number') {
        Object.assign(p, { kol: l.kol, do: l.kol.do });
        Object.assign(l, { kol, od: l.svoj, do: kol.do });
      }
      kol = null;
      poslednja = null;
      bezSledece = false;
      deo = [];
    };
    for (let i = 0; i < tok.length; i++) {
      const { t } = tok[i];
      const nadjeno = nadjiNamirnicu(tok, i);
      const [b, m, v] = nadjeno ? [null] : [broj(t), mera(t), velicina(t)];
      if (!nadjeno && b === null && m === undefined && v === undefined && t.length > 1 && !RAZDVOJ.has(t) && t !== 'bez' &&
        !ima(VEZNICI, t) && !ima(NEBITNE, t)) {
        nepoz = [nepoz ? nepoz[0] : tok[i].od, tok[i].do];
        continue;
      }
      zavrsiNepoznato();
      if (nadjeno) {
        const [h, n] = nadjeno;
        const s = { h, kol, od: kol ? kol.od : tok[i].od, svoj: tok[i].od, do: tok[i + n - 1].do };
        if (!bezSledece) {
          nadjene.push(s);
          deo.push(s);
        }
        poslednja = kol || bezSledece ? null : s;
        kol = null;
        bezSledece = false;
        i += n - 1;
      } else if (b !== null || m !== undefined || v !== undefined) {
        kol = { od: tok[i].od, ...kol, do: tok[i].do };
        if (b !== null) kol.broj = kol.broj !== undefined && kol.mera === undefined ? (kol.broj + b) / 2 : b; // "2-3 jaja"
        if (m !== undefined) kol.mera = m;
        if (v !== undefined) kol.puta = (kol.puta ?? 1) * v;
      } else if (RAZDVOJ.has(t) || ima(VEZNICI, t)) zavrsiDeo();
      else if (t === 'bez') bezSledece = true;
    }
    zavrsiNepoznato();
    zavrsiDeo();
    const stavke = nadjene.map(({ h, kol: k, od, do: kraj }) => {
      const g = uOpsegu(gramaZa(h, k), 5000);
      return {
        naziv: ocistiTekst(ulaz.slice(od, kraj)).slice(0, 60), namirnica: h.naziv, grami: Math.round(g),
        ...Object.fromEntries(MAKRO.map((x) => [x, (x === 'kcal' ? Math.round : naDecimalu)((h[x] * g) / 100)])),
      };
    });
    return { stavke, ukupno: zbir(stavke), nepoznato: [...new Set(nepoznato)].slice(0, 10), izvor: 'lokalno' };
  };

  // ---------- dan ----------
  // Zbir obroka jednog dana (ili stavki jedne procene).
  const zbir = (lista) => Object.fromEntries(MAKRO.map((k) => {
    const s = (Array.isArray(lista) ? lista : []).reduce((a, x) => a + (Number.isFinite(x?.[k]) ? x[k] : 0), 0);
    return [k, k === 'kcal' ? Math.round(s) : naDecimalu(s)];
  }));
  // Krug za svaki makro: deo cilja koji je pojeden (1 = pun krug, više od 1 = preko cilja), ostalo (negativno kad je preko)
  // i previse. Proteini nikad nisu "previše": njihov cilj je donja granica.
  const prstenovi = (cilj, pojedeno) => cilj && Object.fromEntries(MAKRO.map((k) => {
    const c = cilj[k];
    const p = pojedeno?.[k] || 0;
    return [k, { deo: c > 0 ? Math.round((p / c) * 1000) / 1000 : 0, ostalo: Math.round(c - p), previse: k !== 'proteini' && p > c }];
  }));

  // ---------- čuvanje ----------
  // Procena iz bilo kog izvora (server, model) u isti oblik: brojevi u granicama, tekst bez HTML-a, najviše 20 stavki.
  const ocistiProcenu = (p, izvor) => {
    const stavke = (Array.isArray(p?.stavke) ? p.stavke : []).slice(0, 20).flatMap((s) => {
      const naziv = ocistiTekst(s?.naziv).slice(0, 60);
      return naziv && MAKRO.every((k) => Number.isFinite(s[k])) ? [{ naziv, grami: Math.round(uOpsegu(s.grami, 5000)), ...makroi(s) }] : [];
    });
    const nepoznato = (Array.isArray(p?.nepoznato) ? p.nepoznato : []).slice(0, 10).map((x) => ocistiTekst(x).slice(0, 40)).filter(Boolean);
    return { stavke, ukupno: zbir(stavke), nepoznato, izvor };
  };
  const IZVORI = ['ai', 'lokalno', 'rucno'];
  // Obrok za S.obroci[datum]; uvek prolazi ispravniObroci (tekst očišćen, brojevi u granicama).
  const noviObrok = (tekst, ukupno, izvor, sada = new Date()) => ({
    id: `o-${sada.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    vreme: sada.toTimeString().slice(0, 5),
    tekst: ocistiTekst(tekst).slice(0, 300),
    ...makroi(ukupno),
    izvor: IZVORI.includes(izvor) ? izvor : 'rucno',
  });
  const pravDatum = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) &&
    new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
  // { 'YYYY-MM-DD': [{ id, vreme, tekst, kcal, proteini, ugljeni, masti, izvor }] }, tačno ta polja.
  const ispravniObroci = (x) => jeObjekat(x) && Object.entries(x).every(([d, dan]) => pravDatum(d) && Array.isArray(dan) && dan.every((o) =>
    jeObjekat(o) && Object.keys(o).sort().join() === 'id,izvor,kcal,masti,proteini,tekst,ugljeni,vreme' &&
    typeof o.id === 'string' && /^o-[a-z0-9]{1,30}$/.test(o.id) && typeof o.vreme === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(o.vreme) &&
    typeof o.tekst === 'string' && o.tekst.length <= 300 && !/[<>]/.test(o.tekst) &&
    MAKRO.every((k) => Number.isFinite(o[k]) && o[k] >= 0 && o[k] <= NAJVISE_OBROK[k]) && IZVORI.includes(o.izvor)));

  // ---------- izbor namirnice i količine ----------
  // Mere za izbor količine: [ključ, ime, grami]; porcija uvek, ostale kad ih namirnica ima.
  const JEDINICE = [['kom', 'komad'], ['parce', 'parče'], ['casa', 'čaša'], ['kasika', 'kašika'], ['saka', 'šaka'], ['tanjir', 'tanjir'], ['pak', 'pakovanje'], ['por', 'porcija']];
  const mere = (h) => JEDINICE.filter(([k]) => h?.[k] > 0).map(([k, ime]) => [k, ime, h[k]]);
  const naGrame = (h, g) => makroi(Object.fromEntries(MAKRO.map((k) => [k, ((h?.[k] || 0) * g) / 100])));
  // Predlozi dok kucaš: tvoje namirnice pa tablica; prvo ime koje počinje upitom, pa reč u imenu, pa padež ("piletine").
  const trazi = (upit, moje = []) => {
    const q = bezKvacica(String(upit ?? '')).trim();
    if (q.length < 2) return [];
    const tok = q.split(/\s+/);
    const ocena = (h) => {
      const ime = bezKvacica(h.naziv);
      if (ime.startsWith(q)) return 3;
      if (ime.split(/[\s-]+/).some((r) => r.startsWith(q))) return 2;
      return h.reci?.some((u) => u.length <= tok.length && u.every((r, j) => r.test(tok[j]))) ? 1 : 0;
    };
    return [...(Array.isArray(moje) ? moje : []), ...NAMIRNICE].map((h) => [ocena(h), h]).filter(([o]) => o)
      .sort((a, b) => b[0] - a[0]).slice(0, 6).map(([, h]) => h);
  };
  // Tvoja namirnica (sa deklaracije ili iz Open Food Facts): vrednosti na 100 g, porcija, pakovanje i barkod kad postoje.
  const NAJVISE_100 = { kcal: 900, proteini: 100, ugljeni: 100, masti: 100 };
  const novaMojaNamirnica = (p, sada = new Date()) => {
    const naziv = ocistiTekst(p?.naziv).slice(0, 60);
    if (!naziv) return null;
    const h = {
      id: `n-${sada.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`, naziv,
      ...Object.fromEntries(MAKRO.map((k) => [k, (k === 'kcal' ? Math.round : naDecimalu)(uOpsegu(Number(p[k]), NAJVISE_100[k]))])),
      por: Math.round(uOpsegu(Number(p.por), 2000)) || 100,
    };
    const pak = Math.round(uOpsegu(Number(p.pak), 5000));
    if (pak > 0) h.pak = pak;
    if (/^\d{8,14}$/.test(String(p.barkod ?? ''))) h.barkod = String(p.barkod);
    return h;
  };
  const ispravneMojeNamirnice = (x) => Array.isArray(x) && x.length <= 300 && x.every((h) => jeObjekat(h) &&
    Object.keys(h).sort().join() === ['id', 'naziv', ...MAKRO, 'por', ...['pak', 'barkod'].filter((k) => k in h)].sort().join() &&
    typeof h.id === 'string' && /^n-[a-z0-9]{1,30}$/.test(h.id) && typeof h.naziv === 'string' && h.naziv.length >= 1 && h.naziv.length <= 60 && !/[<>]/.test(h.naziv) &&
    MAKRO.every((k) => Number.isFinite(h[k]) && h[k] >= 0 && h[k] <= NAJVISE_100[k]) && Number.isFinite(h.por) && h.por > 0 && h.por <= 2000 &&
    (h.pak === undefined || (Number.isFinite(h.pak) && h.pak > 0 && h.pak <= 5000)) && (h.barkod === undefined || (typeof h.barkod === 'string' && /^\d{8,14}$/.test(h.barkod))));
  // Odgovor Open Food Facts-a (api/v2/product) → tvoja namirnica; null kad nema proizvoda ili energije na 100 g.
  const izOFF = (o, barkod) => {
    const p = o?.product;
    const n = p?.nutriments || {};
    const kcal = Number(n['energy-kcal_100g'] ?? (n.energy_100g === undefined ? NaN : n.energy_100g / 4.184));
    if (!jeObjekat(p) || !Number.isFinite(kcal)) return null;
    const ime = ocistiTekst(p.product_name);
    const marka = ocistiTekst(String(p.brands ?? '').split(',')[0]);
    return novaMojaNamirnica({
      naziv: (marka && !bezKvacica(ime).includes(bezKvacica(marka)) ? `${marka} ${ime}` : ime) || `Proizvod ${barkod}`,
      kcal, proteini: n.proteins_100g, ugljeni: n.carbohydrates_100g, masti: n.fat_100g,
      por: Number(p.serving_quantity) || Number(p.product_quantity) || 100, pak: Number(p.product_quantity), barkod,
    });
  };

  return { mere, naGrame, trazi, novaMojaNamirnica, ispravneMojeNamirnice, izOFF, ciljevi, poFormuli, izVage, CILJEVI_ISHRANE, ispravanProfil, proceniLokalno, NAMIRNICE, zbir, prstenovi, ocistiProcenu, noviObrok, ispravniObroci, NAJVISE_OBROK };
})();

if (typeof module !== 'undefined') module.exports = ISHRANA;
