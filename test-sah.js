'use strict';
// Pokretanje: node test-sah.js
const assert = require('node:assert');
const S = require('./sah.js');

const odigraj = (p, ...potezi) => { for (const u of potezi) { const m = p.izUci(u); assert.ok(m, `nedozvoljen potez ${u}`); p.igraj(m); } return p; };
const san = (fen, u) => { const p = new S.Poz(fen); const m = p.izUci(u); assert.ok(m, `nedozvoljen potez ${u}`); return p.san(m); };

// perft: broj položaja posle tačno n poteza (poznati brojevi za ove položaje)
const PERFT = [
  [S.POCETAK, [20, 400, 8902, 197281]],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', [48, 2039, 97862]], // Kiwipete
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', [14, 191, 2812, 43238]],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
];
for (const [fen, brojevi] of PERFT) {
  const p = new S.Poz(fen);
  brojevi.forEach((n, i) => assert.strictEqual(S.perft(p, i + 1), n, `perft ${i + 1}: ${fen}`));
  assert.strictEqual(p.fen(), new S.Poz(fen).fen(), 'perft mora da vrati tablu kakva je bila');
}

// FEN tamo i nazad
for (const fen of [S.POCETAK, 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', '8/8/8/4k3/8/8/8/4K3 b - - 12 40']) assert.strictEqual(new S.Poz(fen).fen(), fen);
// en passant ostaje u FEN-u samo kad neko može da uzme
assert.strictEqual(odigraj(new S.Poz(), 'e2e4').fen(), 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1');
assert.strictEqual(odigraj(new S.Poz(), 'e2e4', 'a7a6', 'e4e5', 'd7d5').fen(), 'rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3');
// neispravni FEN-ovi se odbijaju (podaci iz skladišta mogu biti pokvareni)
for (const los of ['', 'nista', '8/8/8/8/8/8/8/8 w - - 0 1', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBN w KQkq - 0 1', 'k7/8/8/8/8/8/8/K6P w - - 0 1', 'k6R/8/8/8/8/8/8/K7 w - - 0 1']) assert.throws(() => new S.Poz(los), `prihvaćen neispravan FEN: ${los}`);
// rokada kroz šah i iz šaha nije dozvoljena
const rokade = (fen) => new S.Poz(fen).legalniPotezi().filter((m) => m & (1 << 19)).length;
assert.strictEqual(rokade('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 2);
assert.strictEqual(rokade('r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1'), 1); // top napada f1: nema kratke
assert.strictEqual(rokade('r3k2r/8/8/8/8/8/4r3/R3K2R w KQkq - 0 1'), 0); // kralj u šahu
assert.strictEqual(rokade('r3k2r/8/8/8/8/8/1r6/R3K2R w KQkq - 0 1'), 2); // napadnuto b1 ne smeta dugoj rokadi
// pretvaranje u bilo koju figuru
assert.strictEqual(new S.Poz('k7/4P3/8/8/8/8/8/K7 w - - 0 1').legalniPotezi().filter((m) => (m >> 14) & 7).length, 4);

// zapis poteza (SAN) sa srpskim slovima
assert.strictEqual(san('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1'), 'O-O');
assert.strictEqual(san('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1c1'), 'O-O-O');
assert.strictEqual(san('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1', 'e8c8'), 'O-O-O');
assert.strictEqual(san('8/P7/8/8/8/8/8/1k5K w - - 0 1', 'a7a8q'), 'a8=D');
assert.strictEqual(san('7k/1P6/8/8/8/8/8/7K w - - 0 1', 'b7b8n'), 'b8=S');
assert.strictEqual(san('1r5k/P7/8/8/8/8/8/7K w - - 0 1', 'a7b8q'), 'axb8=D+');
assert.strictEqual(san('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2', 'e4d5'), 'exd5');
assert.strictEqual(san('rnbqkbnr/ppp2ppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3', 'e5d6'), 'exd6');
assert.strictEqual(san(S.POCETAK, 'g1f3'), 'Sf3');
assert.strictEqual(san('8/3k4/8/4p3/8/5N2/8/4K3 w - - 0 1', 'f3e5'), 'Sxe5+');
assert.strictEqual(san('4k3/8/8/8/8/8/4K3/R6R w - - 0 1', 'a1d1'), 'Tad1'); // dva topa na isto polje: kolona
assert.strictEqual(san('4k3/8/8/R7/8/8/8/R3K3 w - - 0 1', 'a1a3'), 'T1a3'); // ista kolona: red
assert.strictEqual(san('7k/2N5/8/8/8/2N1N3/8/4K3 w - - 0 1', 'c3d5'), 'Sc3d5'); // tri skakača: i kolona i red
assert.strictEqual(san('4k3/8/8/8/8/8/8/3QK1N1 w - - 0 1', 'd1d7'), 'Dd7+');
assert.strictEqual(san('6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1', 'd1d8'), 'Td8#');
assert.strictEqual(san('4k3/8/8/8/8/8/8/4K2B w - - 0 1', 'h1e4'), 'Le4');

// kraj partije
const mat = odigraj(new S.Poz(), 'f2f3', 'e7e5', 'g2g4');
assert.strictEqual(mat.san(mat.izUci('d8h4')), 'Dh4#');
assert.strictEqual(odigraj(mat, 'd8h4').stanje(), 'mat');
assert.strictEqual(new S.Poz('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').stanje(), 'pat');
const ponavljanje = odigraj(new S.Poz(), 'g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1');
assert.strictEqual(ponavljanje.stanje(), null); // početni položaj tek drugi put
assert.strictEqual(odigraj(ponavljanje, 'f6g8').stanje(), 'ponavljanje');
assert.strictEqual(new S.Poz('8/8/8/4k3/8/8/8/4K3 w - - 0 1').stanje(), 'materijal');
assert.strictEqual(new S.Poz('8/8/8/4k3/8/8/8/4KB2 w - - 0 1').stanje(), 'materijal');
assert.strictEqual(new S.Poz('8/8/8/4k3/8/8/8/4KN2 w - - 0 1').stanje(), 'materijal');
assert.strictEqual(new S.Poz('8/8/4b3/4k3/8/8/8/4KB2 w - - 0 1').stanje(), 'materijal'); // lovci na istoj boji
assert.strictEqual(new S.Poz('8/8/3b4/4k3/8/8/8/4KB2 w - - 0 1').stanje(), null); // lovci na različitim bojama
assert.strictEqual(new S.Poz('8/8/8/4k3/8/8/8/3NKN2 w - - 0 1').stanje(), null); // dva skakača: mat je moguć
assert.strictEqual(new S.Poz('8/8/8/4k3/8/8/4P3/4K3 w - - 0 1').stanje(), null);
assert.strictEqual(new S.Poz('8/8/8/4k3/8/8/8/R3K3 w - - 99 80').stanje(), null);
assert.strictEqual(odigraj(new S.Poz('8/8/8/4k3/8/8/8/R3K3 w - - 99 80'), 'a1a2').stanje(), 'pedeset');
assert.strictEqual(odigraj(new S.Poz('8/8/8/4k3/8/8/P7/4K3 w - - 99 80'), 'a2a3').stanje(), null); // pešak vraća brojač

// knjiga otvaranja: svaka linija mora biti od dozvoljenih poteza
for (const linija of S.KNJIGA) odigraj(new S.Poz(), ...linija);

// motor: mat u jednom i u dva, uvek dozvoljen potez u zadatom vremenu
function forsiraMat(p, n) { // strana na potezu matira za najviše n poteza, šta god druga radila
  for (const m of p.legalniPotezi()) { p.igraj(m); const ok = posleMat(p, n); p.vrati(); if (ok) return true; }
  return false;
}
function posleMat(p, n) {
  const odbrane = p.legalniPotezi();
  if (!odbrane.length) return p.uSahu();
  if (n === 1) return false;
  return odbrane.every((o) => { p.igraj(o); const ok = forsiraMat(p, n - 1); p.vrati(); return ok; });
}
const resi = (fen, vreme = 1500) => { const p = new S.Poz(fen); const r = S.trazi(p, { vreme }); return { p, r }; };
{
  const { p, r } = resi('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1');
  assert.strictEqual(p.uci(r.potez), 'd1d8');
  assert.strictEqual(r.ocena, S.MAT - 1);
}
for (const fen of ['k7/8/2K5/8/8/8/8/7R w - - 0 1', 'r4r1k/6pp/7N/8/2Q5/8/5PPP/6K1 w - - 0 1']) {
  const { p, r } = resi(fen);
  assert.ok(!forsiraMat(p, 1) && forsiraMat(p, 2), `nije mat u dva: ${fen}`);
  assert.strictEqual(r.ocena, S.MAT - 3, fen);
  p.igraj(r.potez);
  assert.ok(posleMat(p, 2), `motor je odigrao ${p.uci(r.potez)}, a to ne matira u dva: ${fen}`);
}
assert.strictEqual(new S.Poz('r4r1k/6pp/7N/8/2Q5/8/5PPP/6K1 w - - 0 1').uci(S.trazi(new S.Poz('r4r1k/6pp/7N/8/2Q5/8/5PPP/6K1 w - - 0 1'), { vreme: 1500 }).potez), 'c4g8'); // žrtva dame, pa Sf7#
for (const [fen, vreme] of [[S.POCETAK, 150], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', 300], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', 200], ['r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5', 400]]) {
  const p = new S.Poz(fen), pocetak = Date.now();
  const r = S.trazi(p, { vreme });
  const trajalo = Date.now() - pocetak;
  assert.ok(p.legalniPotezi().includes(r.potez), `nedozvoljen potez motora u ${fen}`);
  assert.ok(trajalo <= vreme + 60, `motor je razmišljao ${trajalo} ms umesto ${vreme} ms`);
}
// svi nivoi vraćaju dozvoljen potez (i iz šaha, i usred partije)
for (let nivo = 1; nivo <= 8; nivo++) {
  for (const [pocetak, potezi] of [[S.POCETAK, ['e2e4', 'e7e5', 'g1f3', 'g8f6', 'f3e5', 'f6e4', 'd1e2', 'e4f6', 'e5c6']], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', []]]) {
    const p = odigraj(new S.Poz(pocetak), ...potezi);
    const r = S.izaberiPotez(pocetak, potezi, nivo);
    assert.ok(p.izUci(r.potez), `nivo ${nivo}: nedozvoljen potez ${r.potez}`);
  }
}
assert.strictEqual(S.izaberiPotez(S.POCETAK, ['f2f3', 'e7e5', 'g2g4', 'd8h4']), null); // mat: nema poteza
assert.throws(() => S.izaberiPotez(S.POCETAK, ['e2e5'], 3));

console.log('Sve provere za šah prolaze.');
