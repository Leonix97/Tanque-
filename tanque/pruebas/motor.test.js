/* node pruebas/motor.test.js — comprueba mapas, reglas y que las rondas terminen. */
import assert from 'node:assert';
import { crear, paso, accion, vista, eventosPara, hayLinea, cercano, sector, coord } from '../js/motor.js';
import { MAPAS, ANCHO, ALTO, INICIO, SALIDAS } from '../js/mapas.js';
import { B } from '../js/config.js';
const LL = { cargador: true, vigia: true }, SIN = [{}, {}, {}, {}], CON = [LL, LL, LL, LL], dt = 1 / 40;
const correr = (e, s, tr = SIN) => { for (let k = 0; k < s / dt; k++) paso(e, dt, tr); };

for (const m of MAPAS) { // mapas bien formados y con camino entre bases sin romper nada
  assert.equal(m.filas.length, ANCHO * ALTO, m.nombre); assert.match(m.filas, /^[.#bvl]+$/);
  const ini = INICIO[1] * ANCHO + INICIO[0], fin = ANCHO * ALTO - 1 - ini, vis = new Set([ini]), cola = [ini];
  while (cola.length) { const c = cola.pop(), x = c % ANCHO; for (const n of [x ? c - 1 : -1, x < ANCHO - 1 ? c + 1 : -1, c - ANCHO, c + ANCHO]) if (n >= 0 && n < ANCHO * ALTO && !vis.has(n) && !'#b'.includes(m.filas[n])) { vis.add(n); cola.push(n); } }
  assert(vis.has(fin), 'sin camino: ' + m.nombre); for (const [x, y] of Object.values(SALIDAS).flat()) { assert(vis.has(y * ANCHO + x), 'salida encerrada: ' + m.nombre); assert.equal(m.filas[y * ANCHO + x], '.', m.nombre + ' ' + x + ',' + y); }
}
for (const m of MAPAS) { // entre muro y muro cabe el tanque con holgura
  const duro = i => '#b'.includes(m.filas[i]), grupo = new Map(); let n = 0; for (let i = 0; i < ANCHO * ALTO; i++) if (duro(i) && !grupo.has(i)) { const c = [i]; grupo.set(i, ++n); while (c.length) { const k = c.pop(), x = k % ANCHO; for (const q of [x ? k - 1 : -1, x < ANCHO - 1 ? k + 1 : -1, k - ANCHO, k + ANCHO]) if (q >= 0 && q < ANCHO * ALTO && duro(q) && !grupo.has(q)) { grupo.set(q, n); c.push(q); } } }
  const l = [...grupo]; for (const [a, ga] of l) for (const [b, gb] of l) if (ga !== gb) assert(Math.max(Math.abs(a % ANCHO - b % ANCHO), Math.abs((a / ANCHO | 0) - (b / ANCHO | 0))) > 3, 'muros muy juntos en ' + m.nombre);
}
assert(!Object.hasOwn(vista(crear(0), 0, 'cargador', LL), 'cu'), 'cu es solo la cuenta regresiva'); // si se repite el nombre, el pitido suena sin parar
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
  const e = crear(1), t = e.tanques[0]; t.mod.oi = .01; const g = () => { accion(e, 0, 'cargador', { golpe: 1 }); correr(e, .1, CON); };
  accion(e, 0, 'cargador', { sel: 'to' }); g(); assert(t.bloq > 0); correr(e, 2, CON);
  accion(e, 0, 'cargador', { sel: 'oi' }); for (let k = 0; k < B.golpesArreglo; k++) g(); assert.equal(t.mod.oi, 0);
}
{ // varios equipos: gana el último en pie y los caídos ya no cuentan
  const e = crear(1, 4); assert.equal(e.tanques.length, 4); const mata = q => { e.tanques[q].hp = 1; e.balas.push({ id: 90 + q, x: e.tanques[q].x, y: e.tanques[q].y, a: 0, eq: 0, tipo: 'clasica', reb: 0 }); paso(e, dt, SIN); };
  mata(2); assert.equal(e.fin, null); assert.equal(e.tanques[2].hp, 0); mata(1); assert.equal(e.fin, null); assert.equal(cercano(e, 0).eq, 3); assert(vista(e, 0, 'vigia', CON[0]).bp.every(b => b[3] !== 1 && b[3] !== 2)); mata(3); assert.equal(e.gana, 0);
  const f = crear(0, 3); f.tanques[1].hp = 40; correr(f, B.tiempo + B.subita + 1); assert.equal(f.gana, -1); const g = crear(0, 3); g.tanques[1].hp = 40; g.tanques[2].hp = 50; correr(g, B.tiempo + B.subita + 1); assert.equal(g.gana, 0, 'en muerte súbita gana quien tenía más vida');
}
{ // nadie recibe lo que no debe ver
  const e = crear(0), s = vista(e, 0, 'piloto', SIN[0]); assert.deepEqual(s.en, []); assert(s.al === undefined || Array.isArray(s.al));
  assert.equal(vista(e, 0, 'artillero', CON[0]).cg, null); assert.deepEqual(vista(e, 0, 'pantalla', null, 'niebla').en, []); assert.equal(vista(e, 0, 'pantalla', null, 'todo').en.length, 2);
  assert.equal(eventosPara([{ k: 'roto', eq: 0, m: 'to' }], 0, 'cargador', CON[0])[0].m, undefined);
  assert.equal(eventosPara([{ k: 'tiro', eq: 1, x: 5, y: 5 }], 0, 'vigia', CON[0])[0].x, undefined);
}
assert.equal(sector(Math.PI / 2, 12), 3); assert.equal(sector(-Math.PI / 2, 12), 9); assert.equal(sector(Math.PI, 8), 4); assert.equal(coord(0, 0), 'A1'); assert.equal(coord(ANCHO * 40 - 1, ALTO * 40 - 1), 'R11');

/* robots torpes que buscan camino: sirven para medir balance y que ninguna ronda se cuelgue */
function robot(e, eq, tr, mem) {
  const t = e.tanques[eq], o = cercano(e, eq); if (!o || t.hp <= 0) return; const n = a => Math.atan2(Math.sin(a), Math.cos(a)), C = B.casilla;
  const ve = hayLinea(e, t.x, t.y, o.x, o.y), ang = Math.atan2(o.y - t.y, o.x - t.x);
  const de = (t.y / C | 0) * ANCHO + (t.x / C | 0), a = (o.y / C | 0) * ANCHO + (o.x / C | 0), pad = new Map([[a, a]]), cola = [a];
  while (cola.length && !pad.has(de)) { const c = cola.shift(), x = c % ANCHO; for (const k of [x ? c - 1 : -1, x < ANCHO - 1 ? c + 1 : -1, c - ANCHO, c + ANCHO]) if (k >= 0 && k < ANCHO * ALTO && !pad.has(k) && !'#b'.includes(e.filas[k])) { pad.set(k, c); cola.push(k); } }
  const s = pad.get(de) ?? de, r = n(Math.atan2(((s / ANCHO | 0) + .5) * C - t.y, (s % ANCHO + .5) * C - t.x) - t.a), av = ve && Math.hypot(o.x - t.x, o.y - t.y) < 160 ? 0 : Math.abs(r) < .5 ? .8 : 0;
  accion(e, eq, 'piloto', { i: av + r * .8, d: av - r * .8 });
  const err = n(ang + mem.pulso - t.a - t.to); accion(e, eq, 'artillero', { g: Math.max(-1, Math.min(1, err * 3)) });
  if (ve && Math.abs(err) < .06 && t.paso === 3 && !t.sobre) { accion(e, eq, 'artillero', { fuego: 1 }, { cargador: tr.cargador }); mem.pulso = (Math.random() - .5) * .35; }
  if (tr.cargador) { accion(e, eq, 'cargador', { sopla: t.sobre || t.calor > 80 }); accion(e, eq, 'cargador', t.paso === 0 ? { abrir: 1 } : t.paso === 1 ? { meter: ['clasica', 'gorda', 'pollo'][Math.random() * 3 | 0] } : { cerrar: 1 }); }
}
for (const [nom, tr, ne] of [['2v2', SIN, 2], ['4v4', CON, 2], ['3 equipos', SIN, 3], ['4 equipos', CON, 4]]) {
  const g = { 0: 0, 1: 0, 2: 0, 3: 0, '-1': 0 }; let dur = 0, sub = 0; const N = 240;
  for (let k = 0; k < N; k++) {
    const e = crear(k % MAPAS.length, ne), mem = [.1, -.1, .1, -.1].map(pulso => ({ pulso })); let n = 0;
    while (e.fin === null && n++ < 40 * 300) { if (n % 5 === 0) for (let q = 0; q < ne; q++) robot(e, q, tr[q], mem[q]); paso(e, dt, tr); e.ev.length = 0; for (const t of e.tanques) assert(Number.isFinite(t.x + t.y + t.a + t.to)); }
    assert(e.fin !== null, 'ronda sin final'); g[e.gana]++; dur += e.t; sub += e.subita;
  }
  console.log(`${nom.padEnd(11)} ganan ${[0, 1, 2, 3].slice(0, ne).map(q => g[q]).join('/')} empate ${g[-1]} · ${(dur / N).toFixed(0)} s por ronda · muerte súbita ${sub}/${N}`);
}
console.log('Motor OK');
