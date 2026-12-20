// Zajednički deo podsetnika (fajl sa _ nije posebna funkcija na Vercelu).
// Pretplate telefona čuvaju se u privatnom Vercel Blob skladištu, jedna datoteka po uređaju.
import { sendNotification, generateVAPIDKeys } from 'web-push';
import { put, list, del, get } from '@vercel/blob';
import { createHash } from 'node:crypto';

const KLJUC = 'kljuc/vapid.json';
const SERVISI = ['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com'];
const NAJVISE = 5; // aplikacija je za jednog čoveka: telefon i par rezervnih mesta, ne više
const PREFIKS = 'pretplate/';

const TEKSTOVI = [
  'Kraj dana: skrol, san i ocena dana. Tri dodira, pa telefon na stranu.',
  'Stari ja se nada da ćeš zaboraviti Kraj dana. Ne daj mu taj poen.',
  'Upiši dan dok ga se sećaš. San od 7 sati donosi +2.',
  'Neupisan skrol je +4 za Starog ja. Upiši ga sada.',
  'Zatvori dan kako treba, pa na spavanje.',
  'Kako je prošao meč danas? Upiši i ugasi ekran.',
  'Poslednji poen dana: Kraj dana.',
];
export const porukaZaDan = (datum) => ({ naslov: 'Gem po gem', tekst: TEKSTOVI[Math.floor(datum.getTime() / 864e5) % TEKSTOVI.length] });

// Uz pretplatu telefon šalje samo datum šišanja, vreme jutarnjeg obaveštenja i vreme kreveta; ostali podaci ostaju na telefonu.
export const proveriDodatno = (t) => ({
  ...(/^\d{4}-\d{2}-\d{2}$/.test(t?.sisanje || '') && { sisanje: t.sisanje }),
  ...(/^(0[5-9]|10):(00|15|30|45)$/.test(t?.jutro || '') && { jutro: t.jutro }),
  ...(/^([01]\d|2[0-3]):(00|15|30|45)$/.test(t?.krevet || '') && { krevet: t.krevet }),
});

// Pola sata pre kreveta (raspored „san“ ide na 15 min od 21:00 do 1:45, pa stiže za krevet od 21:30 do 2:15).
const minus30 = (t) => { const m = (+t.slice(0, 2) * 60 + +t.slice(3, 5) - 30 + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const zaSan = (pretplate, termin) => pretplate.filter((p) => p.krevet && minus30(p.krevet) === termin);
const SAN = [
  'Krevet u {k}. Spusti telefon, Stari ja ne spava kad ti skroluješ.',
  'Pola sata do kreveta. Mišići rastu dok spavaš, ne dok skroluješ.',
  'Krevet u {k}: Kraj dana, pa „Idem na spavanje“.',
  'Još 30 minuta. Sedam sati sna je +2, a jutro bez umora je trening više.',
];
export const porukaSna = (p, datum) => ({ naslov: 'Gem po gem', tekst: SAN[Math.floor(datum.getTime() / 864e5) % SAN.length].replace('{k}', p.krevet), cilj: 'san' });
const JUTARNJI = [
  'Dobro jutro. Jutarnja lista čeka: umivanje, čaša vode i plan dana. Prvi poen dana je tvoj.',
  'Novi dan, 0 : 0. Umij se, popij vodu, napravi plan, pa kreće meč.',
  'Stari ja još spava. Otvori jutarnju listu pre njega.',
  'Prvo plan dana, pa sve ostalo. Gem po gem.',
];
// Jutarnja poruka; na svakih 12 dana od šišanja i podsetnik da zakažeš sledeće. Termini su od 5 do 11 h, pa je UTC datum isti kao kod nas.
export const porukaJutra = (p, datum) => {
  const dana = p.sisanje ? Math.round((Date.parse(datum.toISOString().slice(0, 10)) - Date.parse(p.sisanje)) / 864e5) : 0;
  const sisanje = dana >= 12 && dana % 12 === 0 ? ` Prošlo je ${dana} dana od šišanja: zakaži sledeće.` : '';
  return { naslov: 'Gem po gem', tekst: JUTARNJI[Math.floor(datum.getTime() / 864e5) % JUTARNJI.length] + sisanje, cilj: 'jutro' };
};
// Kome ide jutarnje obaveštenje u ovom terminu (bez izbora: 07:00).
export const zaJutro = (pretplate, termin) => pretplate.filter((p) => (p.jutro || '07:00') === termin);

// Prihvata samo pravu pretplatu poznatog servisa za obaveštenja, i samo polja koja trebaju.
export function proveriPretplatu(p) {
  if (!p || typeof p !== 'object' || typeof p.endpoint !== 'string' || p.endpoint.length > 1000) return null;
  let url;
  try { url = new URL(p.endpoint); } catch { return null; }
  const h = url.hostname;
  const servis = SERVISI.includes(h) || h.endsWith('.push.apple.com') || h.endsWith('.notify.windows.com');
  const kljuc = (k, min, max) => typeof k === 'string' && k.length >= min && k.length <= max && /^[A-Za-z0-9_-]+={0,2}$/.test(k);
  if (url.protocol !== 'https:' || !servis || !kljuc(p.keys?.p256dh, 80, 100) || !kljuc(p.keys?.auth, 16, 30)) return null;
  return { endpoint: p.endpoint, keys: { p256dh: p.keys.p256dh, auth: p.keys.auth } };
}

const procitaj = async (putanja) => {
  const r = await get(putanja, { access: 'private', useCache: false }); // pretplata se prepisuje, keš bi vratio staru
  return r?.statusCode === 200 ? JSON.parse(await new Response(r.stream).text()) : null;
};

// Ključevi za slanje (VAPID) nastaju na serveru pri prvoj upotrebi i ostaju u privatnom skladištu:
// privatni ključ nikad ne izlazi sa Vercela. Aplikacija dobija samo javni (GET /api/podsetnik).
// shortcut: ako se ključ obriše, stare pretplate prestaju da rade dok se podsetnik ne uključi ponovo.
let kljucevi;
export async function vapid() {
  if (kljucevi) return kljucevi;
  kljucevi = await procitaj(KLJUC);
  if (kljucevi) return kljucevi;
  const novi = generateVAPIDKeys();
  try {
    await put(KLJUC, JSON.stringify(novi), { access: 'private', allowOverwrite: false, addRandomSuffix: false, contentType: 'application/json' });
    kljucevi = novi;
  } catch {
    kljucevi = await procitaj(KLJUC); // drugi poziv ga je upravo napravio
  }
  if (!kljucevi) throw new Error('nema ključa za slanje');
  return kljucevi;
}

const putanja = (p) => `${PREFIKS}${createHash('sha256').update(p.endpoint).digest('hex').slice(0, 32)}.json`;

// false kad su sva mesta zauzeta drugim uređajima
export async function sacuvaj(p) {
  const { blobs } = await list({ prefix: PREFIKS });
  if (blobs.length >= NAJVISE && !blobs.some((b) => b.pathname === putanja(p))) return false;
  await put(putanja(p), JSON.stringify(p), { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json' });
  return true;
}

export const obrisi = (p) => del(putanja(p));

export async function svePretplate() {
  const { blobs } = await list({ prefix: PREFIKS });
  const sve = await Promise.all(blobs.map((b) => procitaj(b.pathname)));
  return sve.filter(Boolean);
}

// Greška 404/410 znači da telefon više ne prima (odjava, obrisana aplikacija): pretplata se briše.
export async function posalji(p, poruka) {
  const k = await vapid();
  const vapidDetails = { subject: 'https://gem-po-gem.vercel.app', publicKey: k.publicKey, privateKey: k.privateKey };
  try {
    await sendNotification(p, JSON.stringify(poruka), { vapidDetails, TTL: 3600, urgency: 'high' });
    return 'poslato';
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) {
      await obrisi(p);
      return 'istekla';
    }
    throw e;
  }
}
