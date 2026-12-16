'use strict';
// Plan: naglasak na gornji deo, noge jednom nedeljno i par serija subotom, bez listova (želja). Faze se smenjuju same.
// dani: 0 = ponedeljak (benč i zgib), 1 = utorak (noge), 4 = petak (leđa i ramena), 5 = subota (grudi i ruke).
// `dana` je trajanje faze; poslednja faza nema kraj.
// Verzija 2 (2026-12-15, po upisanim serijama): zgib u 4 jednake serije umesto jedne do otkaza, više nožnog pregiba,
// duži plank i bočni plank, podizanje kolena umesto dead buga.
// Verzija 3 (2026-12-16): glavne vežbe (bez „do otkaza“) uz 1–2 ponavljanja u rezervi, ostale 2 serije do otkaza u rasponu
// (2×8–12: kad prva serija stigne do gornjeg broja, teg ide gore). Isto serija za gornji deo, kraći treninzi.
// Nova verzija se sama učita u već učitan plan (zameniPlan) i javi PLAN_PORUKA. Svaka izmena plana: PLAN_VERZIJA + 1.
const PLAN_VERZIJA = 3;
const PLAN_PORUKA = 'Novi plan: glavne vežbe teške uz 1–2 ponavljanja u rezervi, ostale 2 serije do otkaza. Kraće, a jednako jako.';

const DOSAO = 'Stigao sam u teretanu';
const ZAGREVANJE = 'Zagrevanje 8 min + 2 lake serije prve vežbe';
const trening = (...vezbe) => [DOSAO, ZAGREVANJE, ...vezbe];

const RASPORED = 'Pon benč i zgib · Uto noge i trbuh · Pet leđa i ramena · Sub grudi i ruke.<br>';
const KAKO = 'Vežbe bez „do otkaza“ su glavne: ostavi 1–2 ponavljanja u rezervi (čučanj i mrtvo 2–3), jer otkaz na šipki ne daje više snage, a mnogo više umara. Vežbe „do otkaza“: obe serije dok više ne ide čisto; kad prva stigne do gornjeg broja, teg ide gore.';

// Po istraživanju (Robinson 2024, Refalo 2023/2024, Pelland 2025): do otkaza sprave, sajle i bučice, šipka 1–3 ponavljanja pre;
// nedeljno direktnih serija grudi 10–14, leđa 10–14, ramena 8–12, biceps i triceps 6–8, prednja loža 4–6, zadnja 3–4, stomak 3–6.
// Ovde (faza 1): grudi 10, leđa 10, ramena 13 (bočno 8, potisak 3, face pull 2), biceps 6, triceps 6, noge 9 (prednja 5, zadnja 4), stomak 6.
const PLAN = [
  {
    ime: 'Faza 1: Povratak (nedelje 1–2)',
    opis: `${RASPORED}Oko 50 min. ${KAKO} Pauza 2–3 min kod glavnih, 90 s kod ostalih; žuriš li, dve vežbe do otkaza radi naizmenično. Prvih 6 nedelja programa bez maksimuma i ponavljanja koja se jedva izguraju na šipki (stomak posle operacije). Nema snage? Prve dve vežbe i kući, to je i dalje pobeda. Ako boli ili se nešto izboči kod ožiljka, stani i javi se lekaru.`,
    dana: 14,
    dani: {
      0: trening('Kosi benč 3×5 (55–60 kg)', 'Zgib 3×6', 'Veslanje na mašini 2×8–12 do otkaza', 'Kosi potisak bučicama 2×8–12 do otkaza', 'Lateralno podizanje 2×12–20 do otkaza', 'Biceps pregib 2×8–12 do otkaza', 'Triceps na sajli 2×10–15 do otkaza'),
      1: trening('Čučanj 3×8 (55–60 kg)', 'Rumunsko mrtvo dizanje 2×8 (30–40 kg, uči tehniku)', 'Nožni pregib 2×10–15 do otkaza', 'Nožna ekstenzija 2×10–15 do otkaza', 'Podizanje kolena u visu 2×10–15 do otkaza', 'Plank 2×60 s'),
      4: trening('Potisak bučicama za ramena 3×8', 'Lat mašina 3×10', 'Veslanje bučicom 2×8–12 do otkaza', 'Lateralno podizanje 3×12–20 do otkaza', 'Face pull 2×12–20 do otkaza', 'Biceps pregib bučicama 2×8–12 do otkaza'),
      5: trening('Ravni benč 3×6 (55–60 kg)', 'Potisak na mašini za grudi 2×8–12 do otkaza', 'Lateralno podizanje 3×12–20 do otkaza', 'Triceps iznad glave 2×8–12 do otkaza', 'Triceps na sajli 2×10–15 do otkaza', 'Čekić pregib 2×8–12 do otkaza', 'Bočni plank 2×30 s po strani'),
    },
  },
  {
    ime: 'Faza 2: Gradnja (nedelje 3–4)',
    opis: `${RASPORED}Oko 55 min. ${KAKO} Pauza 2–3 min kod glavnih, 90 s kod ostalih. Do 6. nedelje i dalje bez maksimuma na šipki. Nema snage? Prve dve vežbe i kući.`,
    dana: 14,
    dani: {
      0: trening('Kosi benč 3×6 (60–70 kg)', 'Zgib sa tegom 3×5 (+5–10 kg)', 'Veslanje na mašini 2×8–12 do otkaza', 'Kosi potisak bučicama 2×8–12 do otkaza', 'Lateralno podizanje 3×12–20 do otkaza', 'Biceps pregib 2×8–12 do otkaza', 'Triceps na sajli 2×10–15 do otkaza'),
      1: trening('Čučanj 3×6 (65–75 kg)', 'Rumunsko mrtvo dizanje 2×8 (45–60 kg)', 'Nožni pregib 2×10–15 do otkaza', 'Nožna ekstenzija 2×10–15 do otkaza', 'Podizanje nogu u visu 2×8–15 do otkaza', 'Trbušnjaci na sajli 2×10–15 do otkaza'),
      4: trening('Vojnički potisak 3×6', 'Zgib širokim hvatom 3×8', 'Veslanje bučicom 2×8–12 do otkaza', 'Lateralno podizanje 3×12–20 do otkaza', 'Zadnje rame 2×12–20 do otkaza', 'Biceps pregib bučicama 2×8–12 do otkaza'),
      5: trening('Ravni benč 3×6 (60–70 kg)', 'Potisak na mašini za grudi 2×8–12 do otkaza', 'Lateralno podizanje 3×12–20 do otkaza', 'Triceps iznad glave 2×8–12 do otkaza', 'Triceps na sajli 2×10–15 do otkaza', 'Čekić pregib 2×8–12 do otkaza'),
    },
  },
  {
    ime: 'Faza 3: Puni trening (od 5. nedelje)',
    opis: `${RASPORED}55–70 min. ${KAKO} Pauza 2–3 min kod glavnih, 90 s kod ostalih. Lakša nedelja dolazi sama kad pola upisanih vežbi u nedelji padne. Nema snage? Prve dve vežbe i kući.`,
    dani: {
      0: trening('Kosi benč 3×5 (70–80 kg)', 'Zgib sa tegom 3×5 (+10–25 kg)', 'Veslanje šipkom 2×8', 'Kosi potisak bučicama 2×8–12 do otkaza', 'Lateralno podizanje 3×12–20 do otkaza', 'Biceps pregib 2×8–12 do otkaza', 'Triceps na sajli 2×10–15 do otkaza'),
      1: trening('Čučanj 3×6 (75–90 kg)', 'Rumunsko mrtvo dizanje 2×8 (60–80 kg)', 'Nožni pregib 2×10–15 do otkaza', 'Nožna ekstenzija 2×10–15 do otkaza', 'Trbušnjaci na sajli 2×10–15 do otkaza'),
      4: trening('Vojnički potisak 3×6', 'Zgib širokim hvatom 3×8', 'Veslanje bučicom 2×8–12 do otkaza', 'Lateralno podizanje 3×12–20 do otkaza', 'Zadnje rame 2×12–20 do otkaza', 'Biceps pregib bučicama 2×8–12 do otkaza', 'Podizanje nogu u visu 2×8–15 do otkaza'),
      5: trening('Ravni benč 3×5 (65–75 kg)', 'Kosi potisak na mašini 2×8–12 do otkaza', 'Lateralno podizanje 3×12–20 do otkaza', 'Triceps iznad glave 2×8–12 do otkaza', 'Triceps na sajli 2×10–15 do otkaza', 'Čekić pregib 2×8–12 do otkaza', 'Točak za stomak 2×6–12 do otkaza'),
    },
  },
];

if (typeof module !== 'undefined') module.exports = PLAN;
