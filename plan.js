'use strict';
// Plan: naglasak na gornji deo, noge jednom nedeljno i par serija subotom, bez listova (želja). Faze se smenjuju same.
// dani: 0 = ponedeljak (benč i zgib), 1 = utorak (noge), 4 = petak (leđa i ramena), 5 = subota (grudi i ruke).
// `dana` je trajanje faze; poslednja faza nema kraj.
// Verzija 2 (2026-12-15, po upisanim serijama): zgib u 4 jednake serije umesto jedne do otkaza, više nožnog pregiba,
// duži plank i bočni plank, podizanje kolena umesto dead buga. Nova verzija se sama učita u već učitan plan (zameniPlan).
const PLAN_VERZIJA = 2;

const DOSAO = 'Stigao sam u teretanu';
const ZAGREVANJE = 'Zagrevanje 8 min + 2 lake serije prve vežbe';
const trening = (...vezbe) => [DOSAO, ZAGREVANJE, ...vezbe];

const RASPORED = 'Pon benč i zgib · Uto noge i trbuh · Pet leđa i ramena · Sub grudi i ruke.<br>';

const PLAN = [
  {
    ime: 'Faza 1: Povratak (nedelje 1–2)',
    opis: `${RASPORED}Oko 60 min. Ostavi 3 ponavljanja u rezervi. Pauza 2 min kod prve dve vežbe, 60–90 s kod ostalih. Nema snage? Uradi prve dve i idi kući, to je i dalje pobeda. Ako boli ili se nešto izboči kod ožiljka, stani i javi se lekaru.`,
    dana: 14,
    dani: {
      0: trening('Kosi benč 4×5 (55–60 kg)', 'Zgib 4×6, nijedna serija do otkaza', 'Veslanje na mašini 3×10', 'Lateralno podizanje 3×12', 'Biceps pregib 2×10', 'Triceps na sajli 2×12'),
      1: trening('Čučanj 3×8 (55–60 kg)', 'Rumunsko mrtvo dizanje 3×8 (30–40 kg, uči tehniku)', 'Nožni pregib 3×12', 'Podizanje kolena u visu 3×10', 'Plank 2×60 s'),
      4: trening('Lat mašina 3×10', 'Veslanje na sajli 3×10', 'Potisak bučicama za ramena 3×10', 'Lateralno podizanje 3×15', 'Face pull 3×15', 'Biceps pregib bučicama 2×12'),
      5: trening('Ravni benč 3×8 (50–60 kg)', 'Kosi potisak bučicama 3×10', 'Lateralno podizanje 2×15', 'Triceps iznad glave 3×12', 'Čekić pregib 2×12', 'Nožna ekstenzija 2×12', 'Bočni plank 2×30 s po strani'),
    },
  },
  {
    ime: 'Faza 2: Gradnja (nedelje 3–4)',
    opis: `${RASPORED}Oko 70 min. Ostavi 2 ponavljanja u rezervi. Pauza 2–3 min kod prve dve vežbe, 60–90 s kod ostalih. Kilažu dižeš kad sve serije prođu lako. Nema snage? Prve dve vežbe i kući.`,
    dana: 14,
    dani: {
      0: trening('Kosi benč 4×6 (60–70 kg)', 'Zgib sa tegom 4×5 (+5–10 kg)', 'Veslanje šipkom 3×8', 'Kosi potisak bučicama 2×10', 'Lateralno podizanje 3×15', 'Biceps pregib 3×10', 'Triceps na sajli 3×12'),
      1: trening('Čučanj 4×6 (65–75 kg)', 'Rumunsko mrtvo dizanje 3×8 (45–60 kg)', 'Nožni pregib 3×12', 'Podizanje nogu u visu 3×8', 'Trbušnjaci na sajli 3×12'),
      4: trening('Zgib širokim hvatom 3×8', 'Veslanje na sajli 3×10', 'Vojnički potisak 3×8', 'Lateralno podizanje 4×15', 'Zadnje rame 3×15', 'Biceps pregib bučicama 3×10'),
      5: trening('Ravni benč 4×8 (55–65 kg)', 'Kosi potisak na mašini 3×10', 'Lateralno podizanje 3×15', 'Triceps iznad glave 3×10', 'Čekić pregib 3×10', 'Bugarski čučanj 2×10 po nozi'),
    },
  },
  {
    ime: 'Faza 3: Puni trening (od 5. nedelje)',
    opis: `${RASPORED}75–90 min. Ostavi 1–2 ponavljanja u rezervi. Pauza 2–3 min kod prve dve vežbe, 60–90 s kod ostalih. Kad prođu sve serije, sledeći put dodaj 2,5 kg. Svake 6–8 nedelja jedna laka nedelja sa pola serija. Nema snage? Prve dve vežbe i kući.`,
    dani: {
      0: trening('Kosi benč 5×5 (70–80 kg)', 'Zgib sa tegom 5×5 (+10–25 kg)', 'Veslanje šipkom 4×8', 'Potisak bučicama na ravnoj klupi 3×8', 'Lateralno podizanje 4×15', 'Biceps pregib 4×10', 'Triceps na sajli 3×10'),
      1: trening('Čučanj 4×6 (75–90 kg)', 'Rumunsko mrtvo dizanje 3×8 (60–80 kg)', 'Nožni pregib 3×10', 'Nožna ekstenzija 2×12', 'Trbušnjaci na sajli 3×12'),
      4: trening('Zgib širokim hvatom 4×8', 'Veslanje na sajli 4×10', 'Vojnički potisak 4×6', 'Lateralno podizanje 5×15', 'Zadnje rame 3×15', 'Biceps pregib bučicama 3×10', 'Podizanje nogu u visu 3×10'),
      5: trening('Ravni benč 4×8 (65–75 kg)', 'Kosi potisak na mašini 3×10', 'Lateralno podizanje 3×15', 'Triceps iznad glave 4×10', 'Čekić pregib 3×10', 'Bugarski čučanj 2×10 po nozi', 'Točak za stomak 3×8'),
    },
  },
];

if (typeof module !== 'undefined') module.exports = PLAN;
