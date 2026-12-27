/* node pruebas/motor.test.js — comprueba mapas, reglas y que las rondas terminen. */
import assert from 'node:assert';
import { crear, paso, accion, vista, eventosPara, hayLinea, sector, coord } from '../js/motor.js';
import { MAPAS, ANCHO, ALTO, INICIO } from '../js/mapas.js';
import { B } from '../js/config.js';
const SIN = [{}, {}], CON = [{ cargador: true, vigia: true, mecanico: true }, { cargador: true, vigia: true, mecanico: true }], dt = 1 / 40;
const correr = (e, s, tr = SIN) => { for (let k = 0; k < s / dt; k++) paso(e, dt, tr); };

for (const m of MAPAS) { // mapas bien formados y con camino entre bases sin romper nada
  assert.equal(m.filas.length, ANCHO * ALTO, m.nombre); assert.match(m.filas, /^[.#bvl]+$/);
  const ini = INICIO[1] * ANCHO + INICIO[0], fin = ANCHO * ALTO - 1 - ini, vis = new Set([ini]), cola = [ini];
  while (cola.length) { const c = cola.pop(), x = c % ANCHO; for (const n of [x ? c - 1 : -1, x < ANCHO - 1 ? c + 1 : -1, c - ANCHO, c + ANCHO]) if (n >= 0 && n < ANCHO * ALTO && !vis.has(n) && !'#b'.includes(m.filas[n])) { vis.add(n); cola.push(n); } }
  assert(vis.has(fin), 'sin camino: ' + m.nombre); assert.equal(m.filas[ini], '.');
}
{ // orugas: izquierda adelante gira a la derecha (horario); ambas avanzan
  const e = crear(0); accion(e, 0, 'piloto', { i: 1, d: -1 }); correr(e, .5); assert(e.tanques[0].a > .3);
  const f = crear(0), x = f.tanques[0].x; accion(f, 0, 'piloto', { i: 1, d: 1 }); correr(f, 1); assert(f.tanques[0].x > x + 50); assert(Math.abs(f.tanques[0].a) < .01);
  accion(f, 0, 'piloto', { i: NaN, d: 1e9 }); assert.equal(f.tanques[0].ent.i, 0); assert.equal(f.tanques[0].ent.d, 1);
}
{ // recarga automática y disparo en vacío
  const e = crear(1); accion(e, 0, 'artillero', { fuego: 1 }); assert.equal(e.balas.length, 1);
  accion(e, 0, 'artillero', { fuego: 1 }); assert.equal(e.balas.length, 1); assert.equal(e.tanques[0].traba, 0);
  correr(e, B.recargaAuto + .1); assert.equal(e.tanques[0].paso, 3);
}
{ // cargador humano: orden obligatorio, calor y clic
  const e = crear(1), o = { cargador: true }, c = m => accion(e, 0, 'cargador', m);
  accion(e, 0, 'artillero', { fuego: 1 }, o); accion(e, 0, 'artillero', { fuego: 1 }, o); assert.equal(e.tanques[0].st.clics, 1);
  c({ cerrar: 1 }); assert.equal(e.tanques[0].paso, 0); c({ meter: 'pollo' }); assert.equal(e.tanques[0].paso, 0);
  c({ abrir: 1 }); c({ meter: '__proto__' }); assert.equal(e.tanques[0].paso, 1); c({ meter: 'pollo' }); correr(e, 1.4, CON); c({ cerrar: 1 }); assert.equal(e.tanques[0].paso, 3); assert.equal(e.tanques[0].cupo.pollo, 3);
  e.tanques[0].calor = 90; accion(e, 0, 'artillero', { fuego: 1 }, o); assert(e.tanques[0].sobre); c({ sopla: true }); correr(e, 1.6, CON); assert(!e.tanques[0].sobre);
  correr(e, 5, SIN); assert.equal(e.tanques[0].paso, 3, 'si cae el cargador, la recarga sigue sola');
}
{ // mecánico: acertar arregla, fallar bloquea
  const e = crear(1), t = e.tanques[0]; t.mod.oi = .01; const g = () => { accion(e, 0, 'mecanico', { golpe: 1 }); correr(e, .1, CON); };
  accion(e, 0, 'mecanico', { sel: 'to' }); g(); assert(t.bloq > 0); correr(e, 2, CON);
  accion(e, 0, 'mecanico', { sel: 'oi' }); for (let k = 0; k < B.golpesArreglo; k++) g(); assert.equal(t.mod.oi, 0);
}
{ // nadie recibe lo que no debe ver
  const e = crear(0), s = vista(e, 0, 'piloto', SIN[0]); assert.deepEqual(s.en, []); assert(s.al === undefined || Array.isArray(s.al));
  assert.equal(vista(e, 0, 'artillero', CON[0]).cg, null); assert.deepEqual(vista(e, 0, 'pantalla', null, 'niebla').en, []); assert.equal(vista(e, 0, 'pantalla', null, 'todo').en.length, 2);
  assert.equal(eventosPara([{ k: 'roto', eq: 0, m: 'to' }], 0, 'mecanico', CON[0])[0].m, undefined);
  assert.equal(eventosPara([{ k: 'tiro', eq: 1, x: 5, y: 5 }], 0, 'vigia', CON[0])[0].x, undefined);
}
assert.equal(sector(Math.PI / 2, 12), 3); assert.equal(sector(-Math.PI / 2, 12), 9); assert.equal(sector(Math.PI, 8), 4); assert.equal(coord(0, 0), 'A1'); assert.equal(coord(959, 559), 'L7');

/* robots torpes que buscan camino: sirven para medir balance y que ninguna ronda se cuelgue */
function robot(e, eq, tr, mem) {
  const t = e.tanques[eq], o = e.tanques[1 - eq], n = a => Math.atan2(Math.sin(a), Math.cos(a)), C = B.casilla;
  const ve = hayLinea(e, t.x, t.y, o.x, o.y), ang = Math.atan2(o.y - t.y, o.x - t.x);
  const de = (t.y / C | 0) * ANCHO + (t.x / C | 0), a = (o.y / C | 0) * ANCHO + (o.x / C | 0), pad = new Map([[a, a]]), cola = [a];
  while (cola.length && !pad.has(de)) { const c = cola.shift(), x = c % ANCHO; for (const k of [x ? c - 1 : -1, x < ANCHO - 1 ? c + 1 : -1, c - ANCHO, c + ANCHO]) if (k >= 0 && k < ANCHO * ALTO && !pad.has(k) && !'#b'.includes(e.filas[k])) { pad.set(k, c); cola.push(k); } }
  const s = pad.get(de) ?? de, r = n(Math.atan2(((s / ANCHO | 0) + .5) * C - t.y, (s % ANCHO + .5) * C - t.x) - t.a), av = ve && Math.hypot(o.x - t.x, o.y - t.y) < 160 ? 0 : Math.abs(r) < .5 ? .8 : 0;
  accion(e, eq, 'piloto', { i: av + r * .8, d: av - r * .8 });
  const err = n(ang + mem.pulso - t.a - t.to); accion(e, eq, 'artillero', { g: Math.max(-1, Math.min(1, err * 3)) });
  if (ve && Math.abs(err) < .06 && t.paso === 3 && !t.sobre) { accion(e, eq, 'artillero', { fuego: 1 }, { cargador: tr.cargador }); mem.pulso = (Math.random() - .5) * .35; }
  if (tr.cargador) { accion(e, eq, 'cargador', { sopla: t.sobre || t.calor > 80 }); accion(e, eq, 'cargador', t.paso === 0 ? { abrir: 1 } : t.paso === 1 ? { meter: ['clasica', 'gorda', 'pollo'][Math.random() * 3 | 0] } : { cerrar: 1 }); }
}
for (const [nom, tr] of [['2v2', SIN], ['5v5', CON], ['2 contra 5', [SIN[0], CON[1]]]]) {
  const g = { 0: 0, 1: 0, '-1': 0 }; let dur = 0, sub = 0; const N = 80;
  for (let k = 0; k < N; k++) {
    const e = crear(k % MAPAS.length), mem = [{ pulso: .1 }, { pulso: -.1 }]; let n = 0;
    while (e.fin === null && n++ < 40 * 300) { if (n % 5 === 0) { robot(e, 0, tr[0], mem[0]); robot(e, 1, tr[1], mem[1]); } paso(e, dt, tr); e.ev.length = 0; for (const t of e.tanques) assert(Number.isFinite(t.x + t.y + t.a + t.to)); }
    assert(e.fin !== null, 'ronda sin final'); g[e.gana]++; dur += e.t; sub += e.subita;
  }
  console.log(`${nom.padEnd(11)} gana0=${g[0]} gana1=${g[1]} empate=${g[-1]} · ${(dur / N).toFixed(0)} s por ronda · muerte súbita ${sub}/${N}`);
}
console.log('Motor OK');
