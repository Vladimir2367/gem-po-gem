// Prvo mreža, pa kopija: sa internetom uvek stiže najnovija verzija aplikacije,
// bez interneta se otvara poslednja sačuvana.
// Spora mreža (teretana): posle 1,5 s otvara se sačuvana kopija, a nova verzija stiže u keš za sledeći put.
const KES = 'gem-po-gem';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// Obaveštenja šalje api/salji.mjs: ujutru jutarnja lista (cilj „jutro“), uveče Kraj dana. iPhone traži da se svako i prikaže.
self.addEventListener('push', (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch { /* prazno ili neispravno: običan tekst ispod */ }
  e.waitUntil(self.registration.showNotification(p.naslov || 'Gem po gem', {
    body: p.tekst || 'Kraj dana: upiši skrol, san i ocenu dana.', icon: 'ikone/ikona-192.png', tag: p.cilj || 'kraj-dana', data: p.cilj || 'kraj-dana', lang: 'sr-Latn',
  }));
});

// Dodir na večernje obaveštenje otvara „Kraj dana“ (otvorenoj aplikaciji javi porukom, inače je pokreni sa ?kraj);
// jutarnje i ono pred spavanje samo otvaraju aplikaciju.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const kraj = !['jutro', 'san'].includes(e.notification.data);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((prozori) => {
    const p = prozori[0];
    if (!p) return self.clients.openWindow(kraj ? './?kraj' : './');
    if (kraj) p.postMessage('kraj-dana');
    return p.focus();
  }));
});

// Odluka pada jednom po otvaranju, na samoj stranici: ako je ona došla iz keša, i skripte idu iz keša,
// da se posle objave ne pomešaju stara strana i nove skripte (ili obrnuto).
let izKesa = false;
self.addEventListener('fetch', (e) => {
  const zahtev = e.request;
  if (zahtev.method !== 'GET' || new URL(zahtev.url).origin !== location.origin) return; // slike vežbi idu direktno
  const mreza = fetch(zahtev).then(async (odgovor) => {
    if (odgovor.ok) await caches.open(KES).then((k) => k.put(zahtev, odgovor.clone())).catch(() => {}); // pun keš ne sme da pokvari odgovor
    return odgovor;
  });
  e.waitUntil(mreza.catch(() => {}));
  e.respondWith(caches.match(zahtev, { ignoreSearch: true }).then((kes) => {
    if (!kes) return mreza.catch(() => Response.error());
    if (zahtev.mode !== 'navigate') return izKesa ? kes : mreza.catch(() => kes);
    let odluceno = false;
    const odluci = (iz, odgovor) => { if (!odluceno) { odluceno = true; izKesa = iz; } return odgovor; };
    return Promise.race([
      mreza.then((o) => odluci(false, o), () => odluci(true, kes)),
      new Promise((r) => { setTimeout(() => r(odluci(true, kes)), 1500); }),
    ]);
  }));
});
