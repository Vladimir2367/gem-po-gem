// Zamka za skrol. iPhone Prečica (automatizacija „kad se otvori Instagram, TikTok…“) poziva
//   GET /api/zamka?k=<ključ>[&app=Instagram][&proba=1]
// i odgovor (običan tekst) pokaže kao obaveštenje. Aplikacija pokupi otvaranja sa
//   POST /api/zamka { akcija: 'citaj', id, od } → { dogadjaji: [{ t, app }] }, a { akcija: 'obrisi', id } briše sve.
// Ključ je u adresi jer Prečica tako najlakše šalje; njime se samo upisuje vreme otvaranja, a čita se samo POST-om.
import { put, get, del } from '@vercel/blob';

// isto pravilo kao poeniZamke u logika.js: prva tri u danu besplatna, posle poen po otvaranju, najviše 10
export const ZAMKA = { slobodno: 3, najvise: 10 };
const CUVA_DANA = 14;
const NAJVISE = 500;
const danUBg = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade' }); // 2026-12-19
const dobarKljuc = (k) => /^[0-9a-f]{32}$/.test(k || '');
const putanja = (k) => `zamka/${k}.json`;

const STARI_JA = [
  'Stari ja: „Samo još jedan video.“',
  'Stari ja se smeška.',
  'Stari ja ti čuva mesto na kauču.',
  'Stari ja: „Lista može da čeka.“',
  'Stari ja je upravo dobio poen.',
];

// Tekst obaveštenja za n-to otvaranje danas.
export function tekstZamke(n, app = '') {
  const ko = app || 'Skrol';
  if (n <= ZAMKA.slobodno) {
    const jos = ZAMKA.slobodno - n;
    return `${ko}, ${n}. put danas. ${jos ? `Još ${jos} ${jos === 1 ? 'besplatno' : 'besplatna'}, posle toga poen ide Starom ja.` : 'Poslednje besplatno: sledeće je poen za Starog ja.'}`;
  }
  if (n - ZAMKA.slobodno <= ZAMKA.najvise) return `${ko}, ${n}. put danas: Stari ja +1. ${STARI_JA[n % STARI_JA.length]} Zatvori i štikliraj nešto.`;
  return `${ko}, ${n}. put danas. Stari ja je danas uzeo svih ${ZAMKA.najvise}. Spusti telefon.`;
}

const odgovor = (status, telo) => Response.json(telo, { status, headers: { 'cache-control': 'no-store' } });
const tekst = (t, status = 200) => new Response(t, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

async function procitaj(k) {
  const r = await get(putanja(k), { access: 'private', useCache: false }); // menja se posle svakog otvaranja
  if (r?.statusCode !== 200) return [];
  try { return JSON.parse(await new Response(r.stream).text()).dogadjaji || []; } catch { return []; }
}

export async function GET(request) {
  const u = new URL(request.url);
  const k = u.searchParams.get('k');
  if (!dobarKljuc(k)) return tekst('Gem po gem: adresa zamke nije ispravna. Kopiraj je ponovo iz aplikacije.', 400);
  const app = (u.searchParams.get('app') || '').replace(/[^\p{L}\p{N} ]/gu, '').slice(0, 24);
  const sad = Date.now();
  try {
    const sve = await procitaj(k);
    const danas = danUBg.format(sad);
    const n = sve.filter((d) => danUBg.format(d.t) === danas).length + 1;
    if (u.searchParams.has('proba')) return tekst(`Zamka radi. ${tekstZamke(n, app)}`);
    // shortcut: dva otvaranja u istoj sekundi mogu da prepišu jedno drugo (čitanje pa upis); retko, i gubi se samo jedno
    const ostaje = [...sve.filter((d) => sad - d.t < CUVA_DANA * 864e5), { t: sad, ...(app && { app }) }].slice(-NAJVISE);
    await put(putanja(k), JSON.stringify({ dogadjaji: ostaje }), { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json' });
    return tekst(tekstZamke(n, app));
  } catch (e) {
    console.error('zamka', e.message);
    return tekst('Gem po gem: server se ne javlja, ali Stari ja te svejedno gleda.', 502);
  }
}

export async function POST(request) {
  if (Number(request.headers.get('content-length') || 0) > 500) return odgovor(413, { greska: 'Prevelik zahtev.' });
  let telo;
  try { telo = await request.json(); } catch { return odgovor(400, { greska: 'Neispravan zahtev.' }); }
  if (!dobarKljuc(telo?.id)) return odgovor(400, { greska: 'Neispravan zahtev.' });
  try {
    if (telo.akcija === 'citaj') {
      const od = Number.isFinite(telo.od) ? telo.od : 0;
      return odgovor(200, { dogadjaji: (await procitaj(telo.id)).filter((d) => d.t > od) });
    }
    if (telo.akcija === 'obrisi') {
      await del(putanja(telo.id));
      return odgovor(200, { ok: true });
    }
    return odgovor(400, { greska: 'Nepoznata akcija.' });
  } catch (e) {
    console.error('zamka', telo.akcija, e.message);
    return odgovor(502, { greska: 'Server se trenutno ne javlja.' });
  }
}
