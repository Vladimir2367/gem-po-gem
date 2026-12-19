// Rasporedi iz vercel.json: „podsetnik“ svako veče (Kraj dana) i „jutro“ na svakih 15 min od 5:00 do 10:45,
// a svaki telefon dobija jutarnje obaveštenje samo u terminu koji je izabrao. Funkcija nema javnu adresu, poziva je samo Vercel.
// shortcut: retko dvostruko pokretanje rasporeda znači dva obaveštenja; pamtiti executionId ako to počne da smeta.
// Jutarnji termini čitaju pretplate iz Blob-a oko 720 puta mesečno; besplatni plan to podnosi, ali pratiti ako se dodaju novi rasporedi.
import { handleSchedule } from '@vercel/schedules';
import { svePretplate, posalji, porukaZaDan, porukaJutra, zaJutro, porukaSna, zaSan } from './_podsetnik.mjs';

const termin = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Belgrade', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export const POST = handleSchedule(async (m) => {
  const jutro = m.name === 'jutro';
  const san = m.name === 'san';
  // posle zastoja Vercel pušta i zakasnela pokretanja: ne budi ga u pogrešno vreme
  if (Date.now() - m.scheduledAt.getTime() > (jutro || san ? 30 : 45) * 60 * 1000) return console.log('preskočeno, zakasnelo', m.name, m.executionId);
  const sve = await svePretplate();
  const kome = jutro ? zaJutro(sve, termin.format(m.scheduledAt)) : san ? zaSan(sve, termin.format(m.scheduledAt)) : sve;
  if (!kome.length) return; // većina jutarnjih i noćnih termina nema nikoga
  const poruka = (p) => (jutro ? porukaJutra(p, m.scheduledAt) : san ? porukaSna(p, m.scheduledAt) : porukaZaDan(m.scheduledAt));
  const ishod = await Promise.allSettled(kome.map((p) => posalji(p, poruka(p))));
  ishod.filter((x) => x.status === 'rejected').forEach((x) => console.error('slanje', x.reason?.statusCode || '', x.reason?.body || x.reason?.message));
  console.log(m.name, m.executionId, ishod.map((x) => x.value || 'greška').join(', '));
});
