// Prvo mreža, pa kopija: sa internetom uvek stiže najnovija verzija aplikacije,
// bez interneta se otvara poslednja sačuvana.
// shortcut: na jako sporoj mreži čeka se odgovor bez vremenskog ograničenja; dodati timeout ako to zasmeta.
const KES = 'gem-po-gem';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const zahtev = e.request;
  if (zahtev.method !== 'GET' || new URL(zahtev.url).origin !== location.origin) return; // slike vežbi idu direktno
  e.respondWith(
    fetch(zahtev)
      .then((odgovor) => {
        if (odgovor.ok) {
          const kopija = odgovor.clone();
          e.waitUntil(caches.open(KES).then((k) => k.put(zahtev, kopija)));
        }
        return odgovor;
      })
      .catch(() => caches.match(zahtev, { ignoreSearch: true }).then((r) => r || Response.error())),
  );
});
