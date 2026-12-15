// Prvo mreža, pa kopija: sa internetom uvek stiže najnovija verzija aplikacije,
// bez interneta se otvara poslednja sačuvana.
// shortcut: na jako sporoj mreži čeka se odgovor bez vremenskog ograničenja; dodati timeout ako to zasmeta.
const KES = 'gem-po-gem';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// Podsetnik u 22:15–22:30 (šalje ga api/salji.mjs). iPhone traži da se svako obaveštenje i prikaže.
self.addEventListener('push', (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch { /* prazno ili neispravno: običan tekst ispod */ }
  e.waitUntil(self.registration.showNotification(p.naslov || 'Gem po gem', {
    body: p.tekst || 'Kraj dana: upiši skrol, san i uspeh.', icon: 'ikone/ikona-192.png', tag: 'kraj-dana', lang: 'sr-Latn',
  }));
});

// Dodir na obaveštenje otvara aplikaciju na „Kraj dana“ (otvorenoj javi porukom, inače je pokreni sa ?kraj).
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((prozori) => {
    const p = prozori[0];
    if (!p) return self.clients.openWindow('./?kraj');
    p.postMessage('kraj-dana');
    return p.focus();
  }));
});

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
