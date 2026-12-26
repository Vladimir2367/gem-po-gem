// Aplikacija se otvara iz sačuvanog kompleta, bez čekanja na mrežu. Nova objava se u pozadini skida u svoj komplet
// i važi od sledećeg otvaranja, pa se stari i novi fajlovi nikad ne mešaju. Bez interneta radi poslednji komplet.
// Komplet je jedan keš. './' se u njega upisuje poslednji: komplet bez './' je prekinut i iz njega se ne otvara.
const KES = 'gem-po-gem-';
const STRANA = new URL('./', location).href;
// Bez ovoga aplikacija ne radi. Ostalo (3D lik, sličice sa terena) ulazi u komplet kad prvi put zatreba.
const FAJLOVI = [
  './', 'ishrana.js', 'ormar.js', 'sala.js', 'obim.js', 'rival.js', 'sezona.js', 'fokus.js', 'godina.js', 'pare.js', 'ljudi.js', 'logika.js', 'plan.js', 'vezbe.js', 'napredak.js', 'trener.js', 'zzfx.js', 'izvestaj.js', 'tenis.js', 'lik.js', 'vidzet.js', 'stadion.js', 'pocetna.js', 'san.js', 'pokreti.js', 'duel.js', 'mec.js', 'lik3d/koraci.js', 'lik3d/zamasi.js', 'lik3d/tkanina3d.js',
  'sah.js', 'sah-radnik.js', 'barkod.js', 'snimak.js', 'manifest.webmanifest', 'ikone/ikona-180.png', 'ikone/ikona-192.png',
  'fonts/sofia-sans-condensed-latin.woff2', 'fonts/sofia-sans-condensed-latin-ext.woff2',
  'zvuci/udarac.mp3', 'zvuci/odskok.mp3', 'zvuci/povik.mp3',
].map((f) => new URL(f, STRANA).href);

// Pokreti i slike vežbi (vezbe.js): pod istim brojem se nikad ne menjaju, pa se posle prvog skidanja ne proveravaju; stari broj ne ide u nov komplet.
const VEZBE = new URL('lik3d/vezbe/', STRANA).href;
const VEZBE_SADA = VEZBE + '2/';

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(proveri()); });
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

// Oznaka fajla (ETag); isti fajl nosi W/ kad ga server pošalje sažetog.
const oznaka = (o) => (o.headers.get('etag') || '').replace('W/', '');
// Oznaka stoji i uz zahtev, pa se komplet poredi sa serverom preko keys(), bez čitanja celih fajlova.
const upisi = (kes, adresa, o) => kes.put(new Request(adresa, { headers: { 'x-oznaka': oznaka(o) } }), o);
const ceo = (k) => k.oznake.has(STRANA);
// Od najstarijeg: { ime keša, oznake: adresa → oznaka }.
const kompleti = async () => Promise.all((await caches.keys()).filter((k) => k.startsWith(KES)).sort().map(async (ime) => ({
  ime, oznake: new Map((await (await caches.open(ime)).keys()).map((z) => [z.url, z.headers.get('x-oznaka')])),
})));

// Poredi poslednji komplet sa serverom i, ako je stigla nova objava, skine je u nov komplet.
async function proveri() {
  const stari = (await kompleti()).filter(ceo).at(-1);
  const sve = [...new Set([...FAJLOVI, ...(stari ? [...stari.oznake.keys()].filter((u) => !u.startsWith(VEZBE) || u.startsWith(VEZBE_SADA)) : [])])];
  const naServeru = () => Promise.all(sve.map(async (u) => {
    if (u.startsWith(VEZBE_SADA)) return stari.oznake.get(u) || 'ista';
    const o = await fetch(u, { method: 'HEAD', cache: 'no-store' });
    if (!o.ok && (o.status !== 404 || FAJLOVI.includes(u))) throw new Error(`${o.status} ${u}`);
    return o.ok ? oznaka(o) : ''; // '' je fajl kog više nema
  }));
  const sada = await naServeru();
  const isti = new Set(sve.filter((u, i) => u.startsWith(VEZBE_SADA) || (sada[i] && sada[i] === stari?.oznake.get(u))));
  if (isti.size === sve.length) return Promise.all([...stari.oznake.keys()].filter((u) => u.startsWith(VEZBE) && !u.startsWith(VEZBE_SADA)).map(async (u) => (await caches.open(stari.ime)).delete(u))); // vežbe starog broja je preneo prethodni SW

  const kes = stari && await caches.open(stari.ime);
  const nov = await caches.open(KES + Math.max(Date.now(), stari ? +stari.ime.slice(KES.length) + 1 : 0)); // sat na telefonu ume da se vrati
  const donesi = async (u) => {
    const o = isti.has(u) ? await kes.match(u) : await fetch(u, { cache: 'no-cache' });
    if (!o.ok) throw new Error(`${o.status} ${u}`);
    return o;
  };
  const prenesi = async (u) => upisi(nov, u, await donesi(u));
  const veliki = sve.filter((u) => !FAJLOVI.includes(u));
  const strana = await donesi(STRANA);
  // skripta koju nova strana traži, a ovaj (stari) SW je još nema na spisku: bez nje se strana iz kompleta otvori pokvarena
  const nove = [...(await strana.clone().text()).matchAll(/<script src="([^"]+)"/g)].map((m) => new URL(m[1], STRANA).href).filter((u) => !sve.includes(u));
  await Promise.all([...FAJLOVI.slice(1), ...nove, ...veliki.filter((u) => isti.has(u))].map(prenesi));
  if ((await naServeru()).join() !== sada.join()) throw new Error('nova objava usred skidanja');
  await upisi(nov, STRANA, strana);
  if (stari) for (const p of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) p.postMessage('nova-objava');
  // promenjeni veliki fajlovi stižu na kraju; ako ne stignu, strana ih potraži na mreži
  const promenjeni = veliki.filter((u) => !isti.has(u) && sada[sve.indexOf(u)]);
  await Promise.allSettled(promenjeni.map(prenesi));
  // promenjen 3D modul ume da uvozi fajl kog dosad nije bilo
  const uvezeni = new Set();
  for (const u of promenjeni.filter((x) => x.endsWith('.js'))) for (const m of ((await (await nov.match(u))?.text()) || '').matchAll(/from '(\.\/[^']+\.js)'/g)) uvezeni.add(new URL(m[1], u).href);
  await Promise.allSettled([...uvezeni].filter((u) => !sve.includes(u) && !nove.includes(u)).map(prenesi));
}

let komplet; // iz kog je otvorena strana; kad se SW u međuvremenu ugasi, to je najstariji ceo (noviji čeka sledeće otvaranje)
let provera; // najviše jedna u minutu
let proverena = 0;

async function strana(e) {
  const svi = await kompleti();
  komplet = svi.filter(ceo).at(-1)?.ime;
  await Promise.all((await caches.keys()).filter((k) => k !== komplet).map((k) => caches.delete(k))); // i keš od pre kompleta; pre provere, da ga ona ne otvori iznova
  proverena = Date.now();
  provera = proveri().catch(() => {}); // bez mreže: sledeći put
  e.waitUntil(provera);
  if (!svi.every(ceo)) { // nova objava je prošli put nađena, ali nije cela skinuta: sačekaj je, najviše 1,5 s
    await Promise.race([provera, new Promise((r) => { setTimeout(r, 1500); })]);
    const sada = (await kompleti()).filter(ceo);
    komplet = sada.pop()?.ime;
    await Promise.all(sada.map((k) => caches.delete(k.ime)));
  }
  return (komplet && await caches.match(STRANA, { cacheName: komplet })) || fetch(e.request);
}

async function fajl(e) {
  komplet ??= (await kompleti()).find(ceo)?.ime;
  const kes = komplet && await caches.open(komplet);
  const imam = await kes?.match(e.request, { ignoreSearch: true, ignoreVary: true });
  if (imam) return imam;
  if (kes && !e.request.url.startsWith(VEZBE_SADA)) { // vežbe se pod istim brojem ne menjaju, pa smeju uvek; ostalog nema u kompletu: sa mreže sme samo ako tamo nije nova objava (njen komplet posle provere stoji pored našeg)
    if (Date.now() - proverena > 60000) { proverena = Date.now(); provera = proveri().catch(() => {}); } // aplikacija stoji otvorena danima, a objava stigne za to vreme
    await provera;
    if ((await kompleti()).length > 1) return Response.error();
  }
  const o = await fetch(e.request);
  if (kes && o.ok) e.waitUntil(upisi(kes, e.request.url, o.clone()).catch(() => {})); // pun keš ne sme da pokvari odgovor
  return o;
}

self.addEventListener('fetch', (e) => {
  const { method, mode, url } = e.request;
  if (method !== 'GET' || !url.startsWith(STRANA) || url.startsWith(`${STRANA}api/`)) return; // slike vežbi i api idu direktno
  if (mode !== 'navigate') e.respondWith(fajl(e).catch(() => fetch(e.request)));
  else if (url.replace(/(index\.html)?([?#].*)?$/, '') === STRANA) e.respondWith(strana(e).catch(() => fetch(e.request)));
});
