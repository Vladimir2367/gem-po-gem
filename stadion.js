'use strict';
// Stadion na početnoj i u duelu: koji teren, koje doba dana (pravo sunce u Beogradu), pravo vreme i koliko ljudi je na tribinama.
// Prazne stadione crta Blender (alati/stadioni), a publiku, sneg i svetlo lik3d/tribina.js.
const VREME_KLJUC = 'gem-vreme'; // van S: poslednje vreme sa servera, važi tri sata
const vremeSad = () => { try { const v = JSON.parse(localStorage.getItem(VREME_KLJUC)); return v && Date.now() - v.t < 3 * 36e5 ? v : null; } catch { return null; } };
async function osveziVreme() {
  const v = vremeSad();
  if (location.protocol !== 'https:' || (v && Date.now() - v.t < 30 * 6e4)) return;
  try {
    const r = await fetch('/api/vreme', { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return;
    const { nebo, pada, temp } = await r.json();
    if (!['vedro', 'oblacno', 'kisa', 'sneg'].includes(nebo)) return;
    localStorage.setItem(VREME_KLJUC, JSON.stringify({ t: Date.now(), nebo, pada: Boolean(pada), temp }));
    osveziScenu();
  } catch { /* bez interneta važi doba dana bez vremena */ }
}
// u mesecu velikog turnira (godina.js) igra se na njegovom terenu
const kojiStadion = () => GODINA.veliki(SEZONA.mesecZa(danasKljuc()))?.stadion || (S.ormar.stadion === 'noc' ? 'noc' : teren);
const dobaStadiona = () => {
  const koji = kojiStadion();
  if (koji === 'dvorana') return 'dan';
  const doba = koji === 'noc' ? 'noc' : dobaDana(new Date());
  const v = koji === 'noc' ? null : vremeSad();
  return v?.nebo === 'sneg' || (v?.nebo === 'kisa' && v.pada) ? `${v.nebo}${doba === 'noc' ? 'noc' : ''}` : doba;
};
const stadionSada = () => `${kojiStadion()}-${dobaStadiona()}`;
// Sve što 3D scena treba da zna o stadionu. Zimi publika dolazi u jaknama i kapama.
const stadionZaScenu = () => {
  const koji = kojiStadion();
  const v = koji === 'dvorana' || koji === 'noc' ? null : vremeSad();
  const mesec = new Date().getMonth();
  return { koji, doba: dobaStadiona(), puno: Math.round(publikaPuna(S, danasKljuc()) * 100) / 100, zima: v ? v.temp <= 12 : mesec < 3 || mesec > 9, pada: v?.pada && ['sneg', 'kisa'].includes(v.nebo) ? v.nebo : null };
};
const gledalaca = (udeo = publikaPuna(S, danasKljuc())) => Math.round((KAPACITET[kojiStadion()] * udeo) / 10) * 10;
let poslednjeDoba = '';
// Zove se svakih pola minuta: kad sunce zađe ili stigne novo vreme, stadion se promeni i dok je aplikacija otvorena.
function proveriStadion() {
  if (document.hidden) return;
  osveziVreme();
  const d = stadionSada();
  if (poslednjeDoba && d !== poslednjeDoba && !$('scena').hidden) osveziScenu();
  poslednjeDoba = d;
}
