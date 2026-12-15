// Svako veče (raspored „podsetnik“ u vercel.json): obaveštenje za Kraj dana na svaki prijavljen telefon.
// Funkcija nema javnu adresu, poziva je samo Vercelov raspored.
// shortcut: retko dvostruko pokretanje rasporeda znači dva obaveštenja; pamtiti executionId ako to počne da smeta.
import { handleSchedule } from '@vercel/schedules';
import { svePretplate, posalji, porukaZaDan } from './_podsetnik.mjs';

export const POST = handleSchedule(async (m) => {
  // posle zastoja Vercel pušta i zakasnela pokretanja: ne budi ga posle ponoći
  if (Date.now() - m.scheduledAt.getTime() > 45 * 60 * 1000) return console.log('preskočeno, zakasnelo', m.executionId);
  const poruka = porukaZaDan(m.scheduledAt);
  const pretplate = await svePretplate();
  const ishod = await Promise.allSettled(pretplate.map((p) => posalji(p, poruka)));
  ishod.filter((x) => x.status === 'rejected').forEach((x) => console.error('slanje', x.reason?.statusCode || '', x.reason?.body || x.reason?.message));
  console.log('podsetnik', m.executionId, ishod.map((x) => x.value || 'greška').join(', ') || 'nema pretplata');
});
