// POST /api/kopija { akcija: 'cuvaj' | 'citaj' | 'obrisi', id, paket? }: zaključana kopija podataka, jedna po lozinci.
// Paket je šifrovan na telefonu lozinkom koju server nikad ne dobija (logika.js, zakljucaj); id je izveden iz iste lozinke.
// Id ide u telo zahteva, ne u adresu, da ne završi u logovima.
import { put, get, del } from '@vercel/blob';

const odgovor = (status, telo) => Response.json(telo, { status, headers: { 'cache-control': 'no-store' } });
const NAJVISE = 4_000_000; // Vercel prima do 4,5 MB po zahtevu
// shortcut: bilo ko može da napravi novu kopiju pod nasumičnim id-jem (samo do 4 MB); dodati limit po IP-u ako skladište počne da raste.

export async function POST(request) {
  if (Number(request.headers.get('content-length') || 0) > NAJVISE + 200) return odgovor(413, { greska: 'Kopija je prevelika.' });
  let telo;
  try { telo = await request.json(); } catch { return odgovor(400, { greska: 'Neispravan zahtev.' }); }
  if (!/^[0-9a-f]{64}$/.test(telo?.id || '')) return odgovor(400, { greska: 'Neispravan zahtev.' });
  const putanja = `kopije/${telo.id}.txt`;
  try {
    switch (telo.akcija) {
      case 'cuvaj':
        if (typeof telo.paket !== 'string' || telo.paket.length > NAJVISE || !/^[A-Za-z0-9+/]+={0,2}\.[A-Za-z0-9+/]+={0,2}$/.test(telo.paket)) return odgovor(400, { greska: 'Neispravna kopija.' });
        await put(putanja, telo.paket, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'text/plain' });
        return odgovor(200, { ok: true });
      case 'citaj': {
        const r = await get(putanja, { access: 'private', useCache: false }); // kopija se prepisuje, keš bi vratio staru
        return r?.statusCode === 200 ? odgovor(200, { paket: await new Response(r.stream).text() }) : odgovor(404, { greska: 'Za ovu lozinku nema kopije na serveru.' });
      }
      case 'obrisi':
        await del(putanja);
        return odgovor(200, { ok: true });
      default:
        return odgovor(400, { greska: 'Nepoznata akcija.' });
    }
  } catch (e) {
    console.error('kopija', telo.akcija, e.message);
    return odgovor(502, { greska: 'Server se trenutno ne javlja. Probaj ponovo malo kasnije.' });
  }
}
