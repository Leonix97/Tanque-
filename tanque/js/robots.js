/* MODO PRUEBA (temporal): robots que ocupan los puestos vacíos para probar con un solo celular. */
import { B } from './config.js';
import { ANCHO, ALTO } from './mapas.js';
import { accion, hayLinea } from './motor.js';

const C = B.casilla, norm = a => Math.atan2(Math.sin(a), Math.cos(a)), lim = v => Math.max(-1, Math.min(1, v));
function siguiente(e, t, o) { // próxima casilla del camino más corto hacia el rival
  const de = (t.y / C | 0) * ANCHO + (t.x / C | 0), a = (o.y / C | 0) * ANCHO + (o.x / C | 0), pad = new Map([[a, a]]), cola = [a];
  while (cola.length && !pad.has(de)) {
    const c = cola.shift(), x = c % ANCHO;
    for (const k of [x ? c - 1 : -1, x < ANCHO - 1 ? c + 1 : -1, c - ANCHO, c + ANCHO]) if (k >= 0 && k < ANCHO * ALTO && !pad.has(k) && !'#b'.includes(e.filas[k])) { pad.set(k, c); cola.push(k); }
  }
  const s = pad.get(de) ?? de; return [(s % ANCHO + .5) * C, ((s / ANCHO | 0) + .5) * C];
}
/* mem guarda lo que cada robot recuerda entre llamadas; cargador = hay alguien (o un robot) cargando */
export function robot(e, eq, rol, mem, cargador) {
  const t = e.tanques[eq], o = e.tanques[1 - eq]; if (t.hp <= 0 || o.hp <= 0) return;
  const ve = hayLinea(e, t.x, t.y, o.x, o.y), dist = Math.hypot(o.x - t.x, o.y - t.y);
  if (rol === 'piloto') {
    const [x, y] = siguiente(e, t, o), r = norm(Math.atan2(y - t.y, x - t.x) - t.a), av = ve && dist < 190 ? 0 : Math.abs(r) < .5 ? .6 : 0, g = av || dist >= 190 || !ve ? lim(r) * .7 : 0, s = t.mareo > 0 ? -1 : 1;
    accion(e, eq, 'piloto', { i: s * (av + g), d: s * (av - g) });
  } else if (rol === 'artillero') {
    if (mem.pulso === undefined) mem.pulso = .12;
    const err = norm(Math.atan2(o.y - t.y, o.x - t.x) + mem.pulso - t.a - t.to); accion(e, eq, 'artillero', { g: Math.max(-.75, Math.min(.75, err * 3)) });
    if (!ve || t.paso !== 3 || t.sobre) mem.listo = e.t; // tarda un poco en reaccionar
    else if (Math.abs(err) < .07 && e.t - (mem.listo || 0) > .9) { accion(e, eq, 'artillero', { fuego: 1 }, { cargador }); mem.pulso = (Math.random() - .5) * .36; }
  } else if (rol === 'cargador') {
    if (e.t - (mem.t || 0) < .5) return; mem.t = e.t;
    accion(e, eq, 'cargador', { sopla: t.sobre || t.calor > 80 });
    accion(e, eq, 'cargador', t.paso === 0 ? { abrir: 1 } : t.paso === 1 ? { meter: ['clasica', 'clasica', 'gorda', 'pollo'].filter(b => b === 'clasica' || t.cupo[b] > 0)[Math.random() * 3 | 0] || 'clasica' } : { cerrar: 1 });
  } else if (rol === 'mecanico') {
    const m = Object.keys(t.mod).find(k => t.mod[k] > 2); if (m) accion(e, eq, 'mecanico', { sel: m, golpe: 1 });
  }
}
