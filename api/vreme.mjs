// GET /api/vreme → { nebo: 'vedro' | 'oblacno' | 'kisa' | 'sneg', pada, temp }: trenutno vreme u Beogradu, za stadion u aplikaciji.
// Izvor je Open-Meteo (besplatno za ličnu upotrebu, bez ključa, CC BY 4.0). Telefon ne šalje ništa, ni lokaciju: grad je upisan ovde.
const ADRESA = 'https://api.open-meteo.com/v1/forecast?latitude=44.80&longitude=20.47&current=temperature_2m,weather_code,snow_depth,precipitation&timezone=Europe%2FBelgrade';

// WMO kodovi: 51–67 i 80–82 kiša, 71–77 i 85–86 sneg, 95–99 grmljavina. Sneg na zemlji (bar 2 cm) ostaje na slici i kad ne pada.
export const nebo = ({ weather_code: k, snow_depth: dubina = 0, temperature_2m: t }) => {
  const sneg = (k >= 71 && k <= 77) || k === 85 || k === 86;
  const kisa = (k >= 51 && k <= 67) || (k >= 80 && k <= 82) || k >= 95;
  return { nebo: sneg || dubina >= 0.02 ? 'sneg' : kisa ? 'kisa' : k >= 3 ? 'oblacno' : 'vedro', pada: sneg || kisa, temp: Math.round(t) };
};

export async function GET() {
  try {
    const r = await fetch(ADRESA, { signal: AbortSignal.timeout(6000) });
    const { current } = await r.json();
    if (!r.ok || !Number.isFinite(current?.weather_code)) throw new Error(`open-meteo ${r.status}`);
    return Response.json(nebo(current), { headers: { 'cache-control': 'public, s-maxage=900, stale-while-revalidate=3600' } });
  } catch (e) {
    console.error('vreme', e.message);
    return Response.json({ greska: 'Vreme trenutno nije dostupno.' }, { status: 502, headers: { 'cache-control': 'no-store' } });
  }
}
