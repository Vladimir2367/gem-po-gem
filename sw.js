// Prvo mreža, pa kopija: sa internetom uvek stiže najnovija verzija aplikacije,
// bez interneta se otvara poslednja sačuvana.
// Spora mreža (teretana): posle 1,5 s otvara se sačuvana kopija, a nova verzija stiže u keš za sledeći put.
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
  const mreza = fetch(zahtev).then(async (odgovor) => {
    if (odgovor.ok) await (await caches.open(KES)).put(zahtev, odgovor.clone());
    return odgovor;
  });
  e.waitUntil(mreza.catch(() => {}));
  e.respondWith(caches.match(zahtev, { ignoreSearch: true }).then((kes) => (kes
    ? Promise.race([mreza.catch(() => kes), new Promise((r) => { setTimeout(r, 1500, kes); })])
    : mreza.catch(() => Response.error()))));
});
