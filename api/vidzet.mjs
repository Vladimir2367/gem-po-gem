// POST /api/vidzet { akcija: 'cuvaj' | 'citaj' | 'obrisi', id, sazetak? }: kratak pregled dana za iPhone vidžet (Scriptable).
// Aplikacija šalje samo polja koja je korisnik izabrao; id je nasumičan ključ sa telefona (128 bita) i ide u telo, ne u adresu.
import { put, get, del } from '@vercel/blob';

const odgovor = (status, telo) => Response.json(telo, { status, headers: { 'cache-control': 'no-store' } });
const NAJVISE = 4000; // sažetak je nekoliko brojeva i dve kratke rečenice

// Samo obični podaci: tekst do 120 znakova, brojevi, true/false, mali objekti i nizovi.
export const ispravanSazetak = (x, dubina = 0) => {
  if (dubina > 3) return false;
  if (x === null || typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x))) return true;
  if (typeof x === 'string') return x.length <= 120;
  if (Array.isArray(x)) return x.length <= 12 && x.every((y) => ispravanSazetak(y, dubina + 1));
  if (typeof x === 'object') return Object.keys(x).length <= 20 && Object.entries(x).every(([k, y]) => /^[a-z]{1,12}$/i.test(k) && ispravanSazetak(y, dubina + 1));
  return false;
};

export async function POST(request) {
  if (Number(request.headers.get('content-length') || 0) > NAJVISE + 200) return odgovor(413, { greska: 'Prevelik zahtev.' });
  let telo;
  try { telo = await request.json(); } catch { return odgovor(400, { greska: 'Neispravan zahtev.' }); }
  if (!/^[0-9a-f]{32}$/.test(telo?.id || '')) return odgovor(400, { greska: 'Neispravan zahtev.' });
  const putanja = `vidzet/${telo.id}.json`;
  try {
    switch (telo.akcija) {
      case 'cuvaj': {
        const tekst = JSON.stringify(telo.sazetak ?? null);
        if (!telo.sazetak || typeof telo.sazetak !== 'object' || tekst.length > NAJVISE || !ispravanSazetak(telo.sazetak)) return odgovor(400, { greska: 'Neispravan sažetak.' });
        await put(putanja, tekst, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json' });
        return odgovor(200, { ok: true });
      }
      case 'citaj': {
        const r = await get(putanja, { access: 'private', useCache: false }); // prepisuje se posle svake kvačice
        return r?.statusCode === 200 ? new Response(r.stream, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
          : odgovor(404, { greska: 'Vidžet još nema podatke. Otvori Gem po gem.' });
      }
      case 'obrisi':
        await del(putanja);
        return odgovor(200, { ok: true });
      default:
        return odgovor(400, { greska: 'Nepoznata akcija.' });
    }
  } catch (e) {
    console.error('vidzet', telo.akcija, e.message);
    return odgovor(502, { greska: 'Server se trenutno ne javlja.' });
  }
}
