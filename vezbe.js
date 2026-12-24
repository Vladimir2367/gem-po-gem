'use strict';
// Uputstva, slike i zamene za vežbe.
// Slike: yuhonas/free-exercise-db (Unlicense), učitavaju se sa GitHub-a.
const SLIKE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

// ime: [folder slike, kako se radi, zamene]
const VEZBE = {
  'Zagrevanje': ['Bicycling_Stationary', '5 minuta bicikla ili trake, kruženje ramenima i kukovima, pa 2 lake serije prve vežbe.', []],

  // grudi
  'Ravni benč': ['Barbell_Bench_Press_-_Medium_Grip', 'Lopatice stisnute uz klupu, stopala na podu, šipku spusti na sredinu grudi, laktovi oko 45°.', ['Potisak bučicama na ravnoj klupi', 'Potisak na mašini za grudi']],
  'Kosi benč': ['Barbell_Incline_Bench_Press_-_Medium_Grip', 'Lopatice stisni uz klupu, šipku spusti na gornji deo grudi, laktovi oko 45° od tela.', ['Kosi potisak bučicama', 'Kosi potisak na mašini', 'Kosi benč na Smit mašini']],
  'Kosi potisak bučicama': ['Incline_Dumbbell_Press', 'Klupa na oko 30°. Bučice spusti pored grudi, pa potisni gore bez sudaranja.', ['Kosi potisak na mašini', 'Kosi benč na Smit mašini', 'Sklekovi sa podignutim nogama']],
  'Kosi potisak na mašini': ['Leverage_Incline_Chest_Press', 'Ručke u visini gornjih grudi, leđa uz naslon, potisni bez zaključavanja laktova.', ['Kosi potisak bučicama', 'Kosi benč na Smit mašini']],
  'Kosi benč na Smit mašini': ['Smith_Machine_Incline_Bench_Press', 'Klupu namesti tako da šipka ide na gornji deo grudi. Spuštaj kontrolisano.', ['Kosi potisak bučicama', 'Kosi potisak na mašini']],
  'Potisak bučicama na ravnoj klupi': ['Dumbbell_Bench_Press', 'Stopala čvrsto na podu, lopatice stisnute, bučice spusti do visine grudi.', ['Potisak na mašini za grudi', 'Sklekovi']],
  'Potisak na mašini za grudi': ['Machine_Bench_Press', 'Ručke u visini sredine grudi, leđa uz naslon, potisni ravnomerno.', ['Potisak bučicama na ravnoj klupi', 'Sklekovi']],
  'Potisak na spravi sa pločama': ['Leverage_Chest_Press', 'Ručke u visini sredine grudi, lopatice uz naslon. Svaka ruka gura svoju stranu; upisuj zbir ploča.', ['Potisak na mašini za grudi', 'Potisak bučicama na ravnoj klupi']],
  'Leptir mašina': ['Butterfly', 'Leđa uz naslon, laktovi blago savijeni, privlači ručke jednu drugoj i stisni grudi na kraju.', ['Ukrštanje sajli', 'Potisak na mašini za grudi']],
  'Ukrštanje sajli': ['Cable_Crossover', 'Korak napred, blag pretklon, ruke u luku privlači ispred sebe. Broj važi za jednu stranu.', ['Leptir mašina', 'Potisak na mašini za grudi']],
  'Sklekovi': ['Pushups', 'Telo u pravoj liniji, grudi skoro do poda, laktovi blago uz telo.', ['Potisak na mašini za grudi']],
  'Sklekovi sa podignutim nogama': ['Decline_Push-Up', 'Stopala na klupi, stomak stegnut, grudi spusti blizu poda.', ['Sklekovi', 'Kosi potisak bučicama']],

  // leđa
  'Zgib': ['Pullups', 'Kreni iz opruženih ruku, povuci lopatice dole, bradu iznad šipke, spusti polako.', ['Lat mašina', 'Zgib sa gumom', 'Australijski zgib']],
  'Zgib sa tegom': ['Weighted_Pull_Ups', 'Teg okači o pojas. Puna amplituda, bez njihanja.', ['Zgib', 'Lat mašina']],
  'Zgib širokim hvatom': ['Pullups', 'Hvat malo širi od ramena, laktovi idu dole i nazad.', ['Lat mašina', 'Zgib']],
  'Zgib sa gumom': ['Band_Assisted_Pull-Up', 'Guma preko šipke, koleno ili stopalo u gumu; ona ti olakšava donji deo.', ['Lat mašina', 'Australijski zgib']],
  'Australijski zgib': ['Inverted_Row', 'Niska šipka, telo pravo, povuci grudi do šipke.', ['Zgib sa gumom', 'Veslanje na sajli']],
  'Lat mašina': ['Wide-Grip_Lat_Pulldown', 'Grudi blago gore, povuci šipku do gornjeg dela grudi, ne iza vrata.', ['Povlačenje V ručkom', 'Zgib sa gumom', 'Zgib']],
  'Povlačenje V ručkom': ['V-Bar_Pulldown', 'Uzak hvat, laktovi uz telo, povuci do grudi.', ['Lat mašina']],
  'Veslanje na mašini': ['Leverage_Iso_Row', 'Grudi uz naslon, povuci laktove nazad i stisni lopatice.', ['Veslanje na sajli', 'Veslanje bučicom', 'Veslanje šipkom']],
  'Veslanje na sajli': ['Seated_Cable_Rows', 'Leđa prava, povuci ručku ka stomaku, ne zabacuj trup.', ['Veslanje na mašini', 'Veslanje bučicom']],
  'Visoko veslanje na mašini': ['Leverage_High_Row', 'Ručke su iznad glave: vuci laktove dole i nazad, grudi ostaju uz naslon.', ['Lat mašina', 'Veslanje na mašini']],
  'T-veslanje': ['Lying_T-Bar_Row', 'Grudi na naslonu, vuci ručke ka grudima i stisni lopatice.', ['Veslanje na mašini', 'Veslanje šipkom', 'Veslanje na sajli']],
  'Pulover na sajli': ['Straight-Arm_Pulldown', 'Ruke skoro opružene, šipku spusti u luku do butina. Rade leđa, ne ruke.', ['Lat mašina', 'Povlačenje V ručkom']],
  'Veslanje šipkom': ['Bent_Over_Barbell_Row', 'Pretklon sa pravim leđima, povuci šipku ka donjem delu stomaka.', ['Veslanje bučicom', 'Veslanje na sajli', 'Veslanje na mašini']],
  'Veslanje bučicom': ['One-Arm_Dumbbell_Row', 'Koleno i šaka na klupi, bučicu povuci ka kuku. Broj važi za svaku ruku.', ['Veslanje na sajli', 'Veslanje na mašini']],

  // ramena
  'Potisak bučicama za ramena': ['Dumbbell_Shoulder_Press', 'Sedi uz naslon, potisni iznad glave, ne krivi donja leđa.', ['Potisak na mašini za ramena', 'Arnold potisak', 'Vojnički potisak']],
  'Potisak na mašini za ramena': ['Machine_Shoulder_Military_Press', 'Ručke u visini ramena, potisni gore kontrolisano.', ['Potisak bučicama za ramena']],
  'Potisak za ramena na spravi sa pločama': ['Leverage_Shoulder_Press', 'Leđa uz naslon, ručke u visini ramena, potisni gore bez uvijanja krsta. Upisuj zbir ploča.', ['Potisak na mašini za ramena', 'Potisak bučicama za ramena']],
  'Potisak za ramena na Smit mašini': ['Smith_Machine_Overhead_Shoulder_Press', 'Klupa skoro uspravna, šipka ide ispred lica i pravo gore.', ['Potisak na mašini za ramena', 'Potisak bučicama za ramena']],
  'Vojnički potisak': ['Standing_Military_Press', 'Stojeći, stomak i zadnjica stegnuti, šipka ide pravo gore.', ['Potisak bučicama za ramena', 'Potisak na mašini za ramena']],
  'Arnold potisak': ['Arnold_Dumbbell_Press', 'Kreni sa dlanovima ka sebi i rotiraj ih dok potiskuješ.', ['Potisak bučicama za ramena']],
  'Lateralno podizanje': ['Side_Lateral_Raise', 'Blago savijeni laktovi, podigni do visine ramena, bez zamaha.', ['Lateralno podizanje gumom', 'Lateralno podizanje sedeći']],
  'Lateralno na sajli': ['Cable_Seated_Lateral_Raise', 'Sajla ide iza ili ispred tela, podigni ruku do visine ramena, spuštaj polako. Broj važi za jednu ruku.', ['Lateralno podizanje', 'Lateralno podizanje sedeći']],
  'Lateralno podizanje gumom': ['Lateral_Raise_-_With_Bands', 'Stani na gumu, podigni ruke u stranu do visine ramena, spuštaj polako.', ['Lateralno podizanje']],
  'Lateralno podizanje sedeći': ['Seated_Side_Lateral_Raise', 'Sedeći nema zamaha nogama. Podigni do visine ramena.', ['Lateralno podizanje']],
  'Face pull': ['Face_Pull', 'Uže u visini lica, povuci ka čelu i razdvoji krajeve, laktovi visoko.', ['Zadnje rame', 'Razvlačenje u pretklonu']],
  'Zadnje rame': ['Reverse_Machine_Flyes', 'Pek dek unazad: grudi uz naslon, širi ruke do linije tela.', ['Face pull', 'Razvlačenje u pretklonu']],
  'Zadnje rame na sajli': ['Cable_Rear_Delt_Fly', 'Ukrsti sajle, ruke skoro opružene, širi do linije ramena. Broj važi za jednu stranu.', ['Zadnje rame', 'Face pull', 'Razvlačenje u pretklonu']],
  'Razvlačenje u pretklonu': ['Seated_Bent-Over_Rear_Delt_Raise', 'Sedi, nagni se napred, širi bučice u stranu bez trzaja.', ['Zadnje rame', 'Face pull']],

  // ruke
  'Biceps pregib': ['EZ-Bar_Curl', 'Laktovi uz telo, bez njihanja trupom, spuštaj polako.', ['Biceps pregib bučicama', 'Čekić pregib', 'Biceps na sajli']],
  'Biceps pregib bučicama': ['Dumbbell_Bicep_Curl', 'Dlan okreni gore dok dižeš, lakat stoji na mestu.', ['Biceps pregib', 'Biceps na sajli']],
  'Biceps pregib na kosoj klupi': ['Incline_Dumbbell_Curl', 'Klupa na oko 60°, ruke vise iza tela. Digni bez pomeranja lakta, spusti skroz.', ['Biceps pregib bučicama', 'Skotova klupa']],
  'Čekić pregib': ['Hammer_Curls', 'Dlanovi gledaju jedan u drugi celim putem.', ['Biceps pregib bučicama']],
  'Biceps na sajli': ['Standing_Biceps_Cable_Curl', 'Stani uspravno, laktovi uz telo, stisni na vrhu.', ['Biceps pregib', 'Biceps pregib bučicama']],
  'Skotova klupa': ['Preacher_Curl', 'Nadlaktice cele na jastuku, spusti skoro do kraja, bez odvajanja laktova.', ['Biceps na mašini', 'Biceps pregib', 'Biceps na sajli']],
  'Biceps na mašini': ['Machine_Preacher_Curls', 'Laktovi u osi sprave, nadlaktice na jastuku, podigni i polako vrati.', ['Skotova klupa', 'Biceps na sajli']],
  'Čekić na sajli': ['Cable_Hammer_Curls_-_Rope_Attachment', 'Uže dole, dlanovi jedan ka drugom, laktovi uz telo.', ['Čekić pregib', 'Biceps na sajli']],
  'Triceps na sajli': ['Triceps_Pushdown', 'Laktovi uz telo, pomera se samo podlaktica, opruži do kraja.', ['Triceps iznad glave', 'Skull crusher', 'Benč uskim hvatom']],
  'Triceps iznad glave': ['Cable_Rope_Overhead_Triceps_Extension', 'Laktovi gledaju napred i gore, istegni triceps pa opruži.', ['Triceps na sajli', 'Skull crusher']],
  'Triceps na mašini': ['Machine_Triceps_Extension', 'Laktovi na jastuku u osi sprave, opruži do kraja, vraćaj polako.', ['Triceps na sajli', 'Triceps iznad glave']],
  'Skull crusher': ['EZ-Bar_Skullcrusher', 'Lezi, šipku spuštaj ka čelu, nadlaktice miruju. Krećeš laganom kilažom.', ['Triceps na sajli', 'Triceps iznad glave']],
  'Propadanja': ['Dips_-_Triceps_Version', 'Trup uspravno, spusti dok nadlaktica ne bude približno vodoravna.', ['Propadanja na mašini', 'Benč uskim hvatom', 'Triceps na sajli']],
  'Propadanja sa tegom': ['Parallel_Bar_Dip', 'Teg o pojas. Bez poskakivanja u donjem položaju.', ['Propadanja', 'Propadanja na mašini', 'Benč uskim hvatom']],
  'Propadanja na mašini': ['Dip_Machine', 'Ramena dole, gurni ručke do opruženih ruku.', ['Propadanja', 'Triceps na sajli']],
  'Benč uskim hvatom': ['Close-Grip_Barbell_Bench_Press', 'Hvat u širini ramena, laktovi uz telo.', ['Triceps na sajli', 'Propadanja']],

  // noge
  'Čučanj': ['Barbell_Squat', 'Stopala u širini ramena, kukovi nazad i dole, kolena prate prste, leđa prava.', ['Hack čučanj', 'Potisak nogama', 'Goblet čučanj']],
  'Goblet čučanj': ['Goblet_Squat', 'Bučicu drži uz grudi, spusti se između kolena.', ['Potisak nogama', 'Hack čučanj']],
  'Hack čučanj': ['Hack_Squat', 'Leđa uz naslon, spuštaj kontrolisano, ne zaključavaj kolena.', ['Potisak nogama', 'Goblet čučanj']],
  'Čučanj na Smit mašini': ['Smith_Machine_Squat', 'Stopala malo ispred šipke, spuštaj kontrolisano, na kraju okreni šipku da se zakači.', ['Hack čučanj', 'Potisak nogama', 'Čučanj']],
  'Potisak nogama': ['Leg_Press', 'Donja leđa ostaju uz naslon, ne zaključavaj kolena na vrhu.', ['Hack čučanj', 'Goblet čučanj']],
  'Guranje saonica': ['Sled_Push', 'Ruke na šipkama, trup nagnut, kratki jaki koraci. Jedno ponavljanje je jedan korak, a kilaža su ploče na saonicama.', ['Potisak nogama', 'Hodajući iskorak']],
  'Nožna ekstenzija': ['Leg_Extensions', 'Kolena u osi sprave, opruži i kratko zadrži.', ['Bugarski čučanj', 'Hodajući iskorak']],
  'Nožni pregib': ['Lying_Leg_Curls', 'Kukovi uz klupu, savij do kraja, vraćaj polako.', ['Nožni pregib sedeći', 'Nožni pregib na lopti']],
  'Nožni pregib sedeći': ['Seated_Leg_Curl', 'Leđa uz naslon, povuci pete dole i nazad.', ['Nožni pregib', 'Nožni pregib na lopti']],
  'Nožni pregib stojeći': ['Standing_Leg_Curl', 'Jedna noga radi: kukovi miruju, peta ide ka zadnjici. Broj važi za jednu nogu.', ['Nožni pregib', 'Nožni pregib sedeći']],
  'Nožni pregib na lopti': ['Ball_Leg_Curl', 'Lezi, pete na lopti, podigni kukove i privlači loptu.', ['Nožni pregib', 'Nožni pregib sedeći']],
  'Rumunsko mrtvo dizanje': ['Romanian_Deadlift', 'Kolena blago savijena, kukovi nazad, šipka klizi uz noge, leđa prava. Stani kad se zadnja loža istegne.', ['Rumunsko dizanje bučicama', 'Hiperekstenzije', 'Hip thrust']],
  'Mrtvo dizanje trap šipkom': ['Trap_Bar_Deadlift', 'Stani u sredinu šestougaone šipke, leđa prava, guraj pod nogama. Teret je uz telo, pa je krstima lakše nego sa pravom šipkom.', ['Rumunsko mrtvo dizanje', 'Hip thrust', 'Potisak nogama']],
  'Rumunsko dizanje bučicama': ['Stiff-Legged_Dumbbell_Deadlift', 'Isto kao sa šipkom: kukovi nazad, leđa prava, bučice uz noge.', ['Hiperekstenzije', 'Hip thrust']],
  'GHD pregib': ['Natural_Glute_Ham_Raise', 'Stopala u držačima, butine na jastuku. Polako se spusti napred i povuci se nazad zadnjom ložom; rukama pomozi ako treba.', ['Nožni pregib', 'Hiperekstenzije']],
  'Hiperekstenzije': ['Hyperextensions_Back_Extensions', 'Spuštaj se iz kukova, podigni do ravne linije, bez prekomernog savijanja.', ['Rumunsko dizanje bučicama', 'Hip thrust']],
  'Hip thrust': ['Barbell_Hip_Thrust', 'Lopatice na klupi, brada ka grudima, podigni kukove i stisni zadnjicu.', ['Glute bridge', 'Hiperekstenzije']],
  'Abduktor': ['Thigh_Abductor', 'Sediš i širiš kolena u stranu. Zadrži kratko na kraju, vraćaj polako.', ['Hip thrust', 'Odguravanje nogom na sajli']],
  'Odguravanje nogom na sajli': ['One-Legged_Cable_Kickback', 'Manžetna oko članka, noga ide nazad iz kuka, leđa miruju. Broj važi za jednu nogu.', ['Hip thrust', 'Abduktor']],
  'Glute bridge': ['Barbell_Glute_Bridge', 'Lezi na pod, pete blizu zadnjice, podigni kukove.', ['Hip thrust']],
  'Hodajući iskorak': ['Bodyweight_Walking_Lunge', 'Dug korak, zadnje koleno skoro do poda, trup uspravan.', ['Iskorak unazad', 'Penjanje na klupu', 'Bugarski čučanj']],
  'Iskorak unazad': ['Dumbbell_Rear_Lunge', 'Korak unazad, težina na prednjoj peti.', ['Hodajući iskorak', 'Penjanje na klupu']],
  'Penjanje na klupu': ['Dumbbell_Step_Ups', 'Celo stopalo na klupi, podigni se prednjom nogom, ne odguruj se zadnjom.', ['Iskorak unazad', 'Hodajući iskorak']],
  'Bugarski čučanj': ['Split_Squat_with_Dumbbells', 'Zadnje stopalo na klupi iza sebe, spuštaj se pravo dole na prednju nogu.', ['Hodajući iskorak', 'Iskorak unazad', 'Penjanje na klupu']],
  'Listovi': ['Standing_Calf_Raises', 'Puna amplituda: peta duboko dole, pa visoko na prste, kratka pauza.', ['Listovi sedeći', 'Listovi na presi', 'Listovi sa bučicom']],
  'Listovi sedeći': ['Seated_Calf_Raise', 'Teg na butinama, diži pete visoko, spuštaj polako.', ['Listovi', 'Listovi na presi']],
  'Listovi na presi': ['Calf_Press_On_The_Leg_Press_Machine', 'Prsti na donjoj ivici ploče, pokret samo iz skočnog zgloba.', ['Listovi', 'Listovi sa bučicom']],
  'Listovi sa bučicom': ['Standing_Dumbbell_Calf_Raise', 'Stani na ivicu stepenika ili ploče, bučica u ruci.', ['Listovi', 'Listovi sedeći']],

  // trup
  'Dead bug': ['Dead_Bug', 'Donja leđa priljubljena uz pod, polako pruži suprotnu ruku i nogu, diši.', ['Pallof press']],
  'Plank': ['Plank', 'Laktovi ispod ramena, telo pravo, stegni stomak i zadnjicu, ne zadržavaj dah.', ['Bočni plank']],
  'Bočni plank': ['Side_Bridge', 'Na jednom laktu, kukovi gore, telo u liniji.', ['Plank']],
  'Pallof press': ['Pallof_Press', 'Bokom ka sajli, ispruži ruke ispred grudi i ne daj da te rotira.', ['Dead bug']],
  'Trbušnjaci na sajli': ['Cable_Crunch', 'Klekni, savijaj trup iz stomaka, kukovi miruju.', ['Podizanje nogu ležeći', 'Točak za stomak']],
  'Trbušnjaci na kosoj klupi': ['Decline_Crunch', 'Noge zakačene, savijaj trup rebro po rebro, spuštaj polako. Kad bude lako, drži ploču na grudima.', ['Trbušnjaci na sajli', 'Mašina za stomak']],
  'Mašina za stomak': ['Ab_Crunch_Machine', 'Savijaj trup iz stomaka, ruke samo drže ručke, vraćaj polako.', ['Trbušnjaci na sajli', 'Točak za stomak']],
  'Podizanje kolena u visu': ['Knee_Hip_Raise_On_Parallel_Bars', 'Na razboju ili šipki, privuci kolena ka grudima bez njihanja.', ['Podizanje nogu ležeći', 'Trbušnjaci na sajli']],
  'Podizanje nogu u visu': ['Hanging_Leg_Raise', 'Visi na šipki, podigni noge kontrolisano, spuštaj polako.', ['Podizanje kolena u visu', 'Podizanje nogu ležeći']],
  'Podizanje nogu ležeći': ['Flat_Bench_Lying_Leg_Raise', 'Drži se za klupu, donja leđa uz klupu, spuštaj noge polako.', ['Trbušnjaci na sajli', 'Podizanje kolena u visu']],
  'Točak za stomak': ['Ab_Roller', 'Sa kolena, idi napred samo dokle leđa ostaju ravna.', ['Trbušnjaci na sajli', 'Podizanje nogu ležeći']],
};

// Najduže ime kojim tekst počinje ("Zgib sa tegom 5×5" je "Zgib sa tegom", ne "Zgib").
const nadjiVezbu = (tekst) =>
  Object.keys(VEZBE)
    .filter((ime) => tekst === ime || tekst.startsWith(`${ime} `))
    .sort((a, b) => b.length - a.length)[0];

// Zamena zadržava serije i ponavljanja, ali ne i kilažu (ne prenosi se na drugu spravu).
const saZamenom = (tekst, novo) => {
  let [mera] = tekst.match(/\d+×\d+(–\d+)?( s)?( po (nozi|strani))?( do otkaza)?/) || [''];
  if (novo === 'Plank') mera = mera.replace(' po strani', '');
  return `${novo} ${mera}`.trim();
};

// Zamena za taj dan ima prednost nad stalnom.
const tekstVezbe = (stavka, k, zamene = {}, stalne = {}) => {
  const ime = nadjiVezbu(stavka.text);
  const novo = zamene[k]?.[stavka.id] ?? stalne[ime];
  return ime && novo && novo !== ime ? saZamenom(stavka.text, novo) : stavka.text;
};

if (typeof module !== 'undefined') module.exports = { SLIKE, VEZBE, nadjiVezbu, saZamenom, tekstVezbe };
