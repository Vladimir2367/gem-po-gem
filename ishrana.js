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
  const ciljevi = (profil, tezinaKg) => {
    if (!ispravanProfil(profil) || !(Number.isFinite(tezinaKg) && tezinaKg >= 30 && tezinaKg <= 300)) return null;
    const c = CILJEVI_ISHRANE[profil.cilj];
    const mirovanje = 10 * tezinaKg + 6.25 * profil.visina - 5 * profil.godine + (profil.pol === 'm' ? 5 : -161);
    const kcal = Math.round((mirovanje * profil.aktivnost * c.puta) / 10) * 10;
    const proteini = Math.round(c.proteini * tezinaKg);
    const masti = Math.round(c.masti * tezinaKg);
    return { kcal, proteini, ugljeni: Math.max(0, Math.round((kcal - 4 * proteini - 9 * masti) / 4)), masti };
  };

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
grčki jogurt; grck* jogurt*, skyr*; 97 9 4 5; 150
beli sir; sir*, bel* sir*, kravlj* sir*, fet*, fet* sir*; 264 14 4 21; 60 parce50
mladi sir; mlad* sir*, svez* sir*, posn* sir*, krem sir*, cottage*, cottage sir*; 98 11 3.4 4.3; 100
kačkavalj; kackavalj*, gaud*, trapist*, edamer*, ementaler*, zut* sir*, tvrd* sir*; 356 25 2 27; 40 parce20
kajmak; kajmak*; 390 4.5 2.5 40; 30
pavlaka; pavlak*, kisel* pavlak*, mileram*; 198 2.4 4.6 19; 30
puter; puter*, maslac*; 717 0.9 0.1 81; 10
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
pirinač; pirinac, pirinc*, basmati*; 130 2.7 28 0.3; 200
rižoto; rizot*; 140 4 20 5; 300
testenina; testenin*, spaget*, makaron*, pene, fusil*, rezanc*, njok*; 158 5.8 31 0.9; 250
špagete bolonjeze; spaget* bolonjez*, bolonjez*, makaron* sa mleven* mes*, testenin* sa mleven* mes*, makaron* sa mes*; 150 8 18 5; 350
lazanje; lazanj*; 150 9 14 6; 300
ovsene pahuljice; ovsen* pahuljic*, ovsen* kas*, ovsen*, zob*; 380 13 68 6.5; 50
musli; musli*, granol*, zitaric*, pahuljic*, kornfleks*, kukuruzn* pahuljic*; 370 9 70 6; 50
kukuruz; kukuruz*; 96 3.4 21 1.5; 150
kokice; kokic*; 500 9 57 28; 50
krekeri; kreker*, stapic*, slan* stapic*, grisin*, perecic*; 410 10 75 8; 50
čips; cips*; 536 7 53 35; 50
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
humus; humus*; 166 7.9 14.3 9.6; 50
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
ajvar; ajvar*, pindjur*, ljutenic*; 110 1.5 9 7.5; 50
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
suvo voće; suv* sljiv*, suv* grozdj*, suv* voc*, suv* smokv*, suv* kajsij*, suv* brusnic*, urm*, grozdjic*; 280 2.5 70 0.5; 40
voće; voc*, vocn* salat*, smokv*; 55 0.7 13 0.2; 150
orasi; orah*, oras*; 654 15 14 65; 30 kom5
bademi; badem*; 579 21 22 50; 30 kom1.2
lešnici; lesnik*, lesnic*; 628 15 17 61; 30
kikiriki; kikiriki*, kikirikij*; 585 24 21 50; 30
kikiriki puter; kikiriki puter*, kikiriki maslac*, puter* od kikirikij*; 588 25 20 50; 20
semenke; semenk*, suncokret*, bundev* semenk*, susam*; 582 19 24 50; 30
indijski orah; indijsk* orah*, indijsk* oras*, indijsk*; 553 18 30 44; 30
orašasti plodovi; orasast* plod*, orasast*, studentsk* hran*; 594 17 25 51.5; 30
čokolada; cokolad*, cokoladic*; 535 7.7 59 30; 50 kom100
čokoladni namaz; cokoladn* namaz*, nutel*, eurokrem*; 541 5.4 58 31; 20
keks; keks*, biskvit*, plazm*, napolitank*, vafl*; 450 7 70 15; 50 kom10
kolač; kolac*, kolacic*, tort*, krempit*, baklav*, tulumb*, kuglof*, mafin*, brauni*, cizkejk*; 380 5 50 18; 100 kom100 parce100
sladoled; sladoled*; 207 3.5 24 11; 100 kom50
med; med, meda, medu, medom; 304 0.3 82 0; 20
džem; dzem*, marmelad*, pekmez*; 278 0.4 69 0.1; 20
šećer; secer*; 387 0 100 0; 5 kom4
slatkiši; slatkis*, bombon*, lizalic*, karamel*; 400 3 80 8; 50 kom5
proteinska čokoladica; protein* bar*, protein* plocic*, protein* cokoladic*, proteinsk* bar*, proteinsk* plocic*, proteinsk* cokoladic*; 360 33 35 12; 60 kom60
protein; protein*, proteinsk*, protein* sejk*, proteinsk* sejk*, proteinsk* napitak, sejk*, whey, surutk*; 400 78 8 6; 30 kom30
kreatin; kreatin*; 0 0 0 0; 5
majonez; majonez*, tartar*; 680 1 0.6 75; 15
kečap; kecap*; 101 1 27 0.1; 15
ulje; ulj*, maslinov* ulj*, suncokretov* ulj*; 884 0 0 100; 10
voda; vod*, mineraln* vod*, kisel* vod*; 0 0 0 0; 250
kafa; kaf*, espres*, espresso, turs* kaf*, domac* kaf*, crn* kaf*; 2 0.1 0 0; 100
kafa s mlekom; kaf* sa mlek*, kaf* s mlek*, kapucin*, late, latte, nes, nes kaf*, neskaf*, nescafe, makijat*, bel* kaf*; 30 1.6 2.5 1.5; 200
čaj; caj*, caj* od ?; 1 0 0.2 0; 250
sok; sok*, sok* od ?, cedjen* sok*, cedjen* sok* od ?, gaziran* sok*, koka kol*, coca col*, kokakol*, pepsi*, fant*, sprajt*, limunad*, energetsk* pic*, energetsk*, leden* caj*; 45 0.4 11 0.1; 250
pivo; piv*; 43 0.5 3.6 0; 500 kom500 casa500
vino; vin*, spricer*; 83 0.1 2.6 0; 150 kom150 casa150
rakija; rakij*, viski*, votk*, vinjak*, dzin*, konjak*, tekil*, liker*; 231 0 0 0; 50 kom50 casa50
topla čokolada; topl* cokolad*, kakao*; 77 3.5 11 2.3; 250`;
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
    ['tanjir*', () => 350], ['cinij*', () => 300], ['kasik*', () => 15], ['kasicic*', () => 5],
    ['flas* krigl*', () => 500], ['flasic*', () => 250], ['limenk*', () => 330], ['kesic*', () => 50],
    ['sak*', () => 30], ['kugl* kuglic*', () => 50], ['meric* scoop', () => 30], ['kock* kockic*', () => 5],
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

  return { ciljevi, CILJEVI_ISHRANE, ispravanProfil, proceniLokalno, NAMIRNICE, zbir, prstenovi, ocistiProcenu, noviObrok, ispravniObroci, NAJVISE_OBROK };
})();

if (typeof module !== 'undefined') module.exports = ISHRANA;
