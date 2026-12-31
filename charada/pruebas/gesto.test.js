/* node charada/pruebas/gesto.test.js — cabezas simuladas: distintas posturas, temblor, velocidad y sacudones. */
import assert from 'node:assert';
import { postura, Gesto, SENSIBLE } from '../js/gesto.js';
import { MAZOS } from '../js/mazos.js';
const cerca = (a, b) => assert(Math.abs(a - b) < .01, a + ' ' + b);
/* celular echado, borde izquierdo o derecho arriba, pantalla al frente / techo / piso */
for (const [b, g, e, l] of [[0, 0, 90, 0], [180, 0, -90, 0], [90, 0, 0, 0], [0, -90, 0, 1], [0, 90, 0, -1], [0, -50, 40, 1], [180, 50, -40, 1], [0, 50, 40, -1], [180, -50, -40, -1], [-180, -60, -30, -1]]) { const p = postura(b, g); cerca(p.e, e); assert.equal(p.lado, l, `${b},${g}`); }
const azar = (a, b) => a + Math.random() * (b - a);
function jugar(centro, movs, { ruido = 2, hz = 60, u } = {}) { // movs: [pico, ms de ida, ms quieto, ms de vuelta]
  const g = new Gesto(u); g.calibrar(centro); const out = []; let t = 0; const dt = 1000 / hz, paso = x => { const r = g.leer(centro + x + azar(-ruido, ruido), t); if (r) out.push(r); t += dt; };
  for (let k = 0; k < 300; k += dt) paso(0); for (const [p, i, q, v] of movs) { for (let k = 0; k < i; k += dt) paso(p * (1 - Math.cos(k / i * Math.PI)) / 2); for (let k = 0; k < q; k += dt) paso(p); for (let k = 0; k < v; k += dt) paso(p * (1 + Math.cos(k / v * Math.PI)) / 2); for (let k = 0; k < 250; k += dt) paso(0); } return out;
}
let n = 0; for (let k = 0; k < 4000; k++) {
  const esp = [], m = []; for (let i = 0; i < 6; i++) { const s = Math.random() < .5; esp.push(s ? 'si' : 'no'); m.push([(s ? 1 : -1) * azar(44, 70), azar(180, 700), azar(60, 1500), azar(180, 700)]); n++; }
  assert.deepEqual(jugar(azar(-20, 25), m, { ruido: azar(0, 4), hz: [30, 60, 100][k % 3] }), esp);
}
for (let k = 0; k < 1000; k++) assert.deepEqual(jugar(azar(-20, 25), [[azar(-19, 19), 300, 400, 300], [60, 40, 0, 40], [azar(-15, 15), 900, 3000, 900]]), [], 'moverse un poco o un sacudón no cuenta');
assert.deepEqual(jugar(0, [[60, 400, 9000, 400]]), ['si'], 'quedarse arriba cuenta una sola vez');
{ const g = new Gesto(); g.calibrar(0); let r = 0; for (let t = 0; t < 60000; t += 16) if (g.leer(Math.min(22, t / 1500), t)) r++; assert.equal(r, 0, 'acomodarse despacio no cuenta'); }
let tot = 0; for (const [k, m] of Object.entries(MAZOS)) { assert.equal(new Set(m.l).size, m.l.length, 'repetidas en ' + k + ': ' + m.l.filter((x, i) => m.l.indexOf(x) !== i)); assert(m.l.length >= 30, k); tot += m.l.length; }
console.log(n, 'gestos reconocidos sin fallas ·', tot, 'palabras en', Object.keys(MAZOS).length, 'mazos · Charada OK', Object.keys(SENSIBLE).length);
