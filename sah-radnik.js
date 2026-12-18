'use strict';
// Motor za šah (sah.js) u posebnoj niti, da ekran ostane živ dok Stari ja razmišlja.
importScripts('sah.js');
self.onmessage = (e) => {
  const d = e.data || {};
  try {
    self.postMessage({ id: d.id, rezultat: self.Sah.izaberiPotez(d.pocetak, d.potezi, d.nivo) });
  } catch (g) {
    self.postMessage({ id: d.id, greska: String((g && g.message) || g) });
  }
};
