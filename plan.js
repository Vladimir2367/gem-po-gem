'use strict';
// Plan povratka posle pauze: faze se smenjuju same. dani: 0 = ponedeljak.
// `dana` je trajanje faze; poslednja faza nema kraj.

const DOSAO = 'Stigao sam u teretanu';
const ZAGREVANJE = 'Zagrevanje 8 min + 2 lake serije prve vežbe';
const trening = (...vezbe) => [DOSAO, ZAGREVANJE, ...vezbe];

const PLAN = [
  {
    ime: 'Faza 1: Povratak (nedelje 1–2)',
    opis: 'Oko 45 min. Završi svaku seriju dok bi mogao još bar 4 ponavljanja. Pauza 90 s među serijama. Cilj je samo da dolaziš. Ako boli ili se nešto izboči kod ožiljka, stani i javi se lekaru.',
    dana: 14,
    dani: {
      0: trening('Kosi benč 3×8 (50–55 kg)', 'Zgib 3×8, bez tega', 'Veslanje na mašini 3×10', 'Lateralno podizanje 2×15', 'Dead bug 2×8 po strani'),
      1: trening('Čučanj 3×8 (50–60 kg)', 'Nožna ekstenzija 2×12', 'Nožni pregib 2×12', 'Listovi 3×15', 'Plank 3×20 s'),
      5: trening('Potisak bučicama za ramena 3×10', 'Lat mašina 3×10', 'Potisak bučicama na ravnoj klupi 2×12', 'Biceps pregib 2×12', 'Triceps na sajli 2×12', 'Bočni plank 2×15 s po strani'),
      4: trening('Rumunsko mrtvo dizanje 3×10 (20–40 kg, uči tehniku)', 'Goblet čučanj 2×10', 'Hodajući iskorak 2×10 po nozi', 'Listovi 3×15', 'Pallof press 2×10 po strani'),
    },
  },
  {
    ime: 'Faza 2: Gradnja (nedelje 3–4)',
    opis: 'Oko 60–70 min. Ostavi 2–3 ponavljanja u rezervi. Pauza 2–3 min kod prve dve vežbe, 60–90 s kod ostalih. Pređi na veće kilaže samo ako je prošla faza bila laka i bez bola.',
    dana: 14,
    dani: {
      0: trening('Kosi benč 4×6 (65–75 kg)', 'Zgib 4×6 (+0–10 kg)', 'Veslanje šipkom 3×10', 'Propadanja 3×8', 'Lateralno podizanje 3×15', 'Triceps na sajli 2×12', 'Dead bug 3×10 po strani'),
      1: trening('Čučanj 4×6 (75–85 kg)', 'Potisak nogama 3×10', 'Nožni pregib 3×10', 'Listovi 4×12', 'Plank 3×30 s'),
      5: trening('Vojnički potisak 4×8', 'Lat mašina 3×10', 'Kosi potisak bučicama 3×10', 'Face pull 3×15', 'Lateralno podizanje 3×15', 'Biceps pregib 3×10', 'Triceps iznad glave 3×10'),
      4: trening('Rumunsko mrtvo dizanje 4×8 (50–70 kg)', 'Bugarski čučanj 3×8 po nozi', 'Nožna ekstenzija 3×12', 'Listovi 3×15', 'Pallof press 3×10 po strani', 'Podizanje kolena u visu 3×8'),
    },
  },
  {
    ime: 'Faza 3: Puni trening (od 5. nedelje)',
    opis: 'Do 90 min. Ostavi 1–2 ponavljanja u rezervi. Pauza 2–3 min kod prve dve vežbe, 60–90 s kod ostalih. Kad prođu sve serije, sledeći put dodaj 2,5 kg. Svake 6–8 nedelja jedna laka nedelja sa pola serija. Bez pokušaja maksimuma pre 9. nedelje.',
    dani: {
      0: trening('Kosi benč 5×5 (75–85 kg)', 'Zgib sa tegom 5×5 (+15–30 kg)', 'Veslanje šipkom 4×8', 'Propadanja sa tegom 3×8', 'Lateralno podizanje 4×15', 'Triceps na sajli 3×10', 'Trbušnjaci na sajli 3×12'),
      1: trening('Čučanj 5×5 (85–100 kg)', 'Potisak nogama 4×10', 'Nožni pregib 4×10', 'Nožna ekstenzija 3×12', 'Listovi 5×12', 'Podizanje nogu u visu 3×10'),
      5: trening('Vojnički potisak 4×6', 'Zgib širokim hvatom 4×8', 'Kosi potisak bučicama 4×10', 'Veslanje na sajli 3×12', 'Lateralno podizanje 4×15', 'Zadnje rame 3×15', 'Biceps pregib 4×10', 'Triceps iznad glave 4×10'),
      4: trening('Rumunsko mrtvo dizanje 4×6 (70–90 kg)', 'Bugarski čučanj 3×10 po nozi', 'Hip thrust 4×8', 'Nožni pregib 3×12', 'Listovi 4×15', 'Točak za stomak 3×8'),
    },
  },
];

if (typeof module !== 'undefined') module.exports = PLAN;
