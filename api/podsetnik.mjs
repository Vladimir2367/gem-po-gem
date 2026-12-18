// GET /api/podsetnik → { javni }; POST /api/podsetnik  { akcija: 'ukljuci' | 'proba' | 'osvezi' | 'iskljuci', pretplata }
// Aplikacija ovde javlja pretplatu telefona; obaveštenje u 22:15–22:30 šalje api/salji.mjs.
import { proveriPretplatu, proveriDodatno, sacuvaj, obrisi, posalji, vapid } from './_podsetnik.mjs';

const odgovor = (status, telo) => Response.json(telo, { status, headers: { 'cache-control': 'no-store' } });

// GET: javni ključ kojim se telefon prijavljuje za obaveštenja
export async function GET() {
  try {
    return odgovor(200, { javni: (await vapid()).publicKey });
  } catch (e) {
    console.error('podsetnik kljuc', e.message);
    return odgovor(502, { greska: 'Server trenutno ne može da uključi podsetnik.' });
  }
}

export async function POST(request) {
  if (Number(request.headers.get('content-length') || 0) > 4096) return odgovor(413, { greska: 'Prevelik zahtev.' });
  let telo;
  try { telo = await request.json(); } catch { return odgovor(400, { greska: 'Neispravan zahtev.' }); }
  const p = proveriPretplatu(telo?.pretplata);
  if (!p) return odgovor(400, { greska: 'Pretplata nije ispravna.' });
  try {
    switch (telo.akcija) {
      case 'iskljuci':
        await obrisi(p);
        return odgovor(200, { ok: true });
      case 'osvezi':
      case 'ukljuci':
        if (!(await sacuvaj({ ...p, ...proveriDodatno(telo) }))) return odgovor(429, { greska: 'Već ima previše uređaja.' });
        if (telo.akcija === 'ukljuci') await posalji(p, { naslov: 'Gem po gem', tekst: 'Obaveštenja su uključena: ujutru jutarnja lista, uveče Kraj dana između 22:15 i 22:30.' });
        return odgovor(200, { ok: true });
      case 'proba': {
        const stanje = await posalji(p, { naslov: 'Gem po gem', tekst: 'Ovako izgleda podsetnik. Dodir otvara Kraj dana.' });
        return stanje === 'poslato' ? odgovor(200, { ok: true }) : odgovor(410, { greska: 'Pretplata je istekla. Uključi podsetnik ponovo.' });
      }
      default:
        return odgovor(400, { greska: 'Nepoznata akcija.' });
    }
  } catch (e) {
    console.error('podsetnik', telo.akcija, e.statusCode || '', e.body || e.message);
    return odgovor(502, { greska: 'Slanje nije uspelo. Probaj ponovo malo kasnije.' });
  }
}
