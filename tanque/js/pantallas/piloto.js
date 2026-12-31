/* Asiento del conductor: tres periscopios, alarma de ruido y dos palancas. */
import { B, CLAVES } from '../config.js';
import { sector } from '../motor.js';
import { mundo } from '../mundo3d.js';
import { lienzo, ventanas, periscopio, alarma, timon, rajas } from '../instrumentos.js';
import { h, marco, poner, clase, decir } from '../ui.js';
import { ronronear } from '../sonido.js';

export default function (raiz, cli) {
  const m = marco(raiz, cli, 'piloto'), caja = h('div.vista'), rel = h('div.relojito'), oido = h('p.grito', { role: 'status' }), ent = { i: 0, d: 0 }, mu = mundo();
  const pal = (k, n) => timon(n, v => { ent[k] = v; cli.entrada('piloto', { ...ent }); }), izq = pal('i', 'Oruga izquierda'), der = pal('d', 'Oruga derecha'); izq.classList.add('ti'); der.classList.add('td');
  m.cuerpo.classList.add('piloto'); m.cuerpo.append(caja, oido, izq, der);
  const L = lienzo(caja, 'mascara'); mu.montar(caja); caja.append(rel); const G = lienzo(rel); let llave = '', ax = null, ay = 0, vel = 0, fase = 0, golpe = 0, cab = 0, aa = 0;
  return {
    evento(v) { mu.evento(v); if (v.k === 'impacto' && v.eq === cli.mio.eq) golpe = 1; if (v.k === 'choque') golpe = .5; if (v.k === 'tiro') golpe = Math.max(golpe, .35); },
    cuadro(t, s, p, dt) {
      m.cuadro(s); const nc = cli.sala.aj.claves, cl = CLAVES[nc], [, X, Y, a] = p.yo, v = ventanas(L.w, L.h);
      const k = [L.v, nc, rajas(s.hp[cli.mio.eq])].join(); if (k !== llave) { llave = k; periscopio(L, v, cl, s.hp[cli.mio.eq]); const [x, y, w, q] = v.reloj; Object.assign(rel.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: q + 'px' }); }
      if (ax !== null && dt > 0) { const u = Math.min(200, Math.hypot(X - ax, Y - ay) / dt); vel += (u - vel) * Math.min(1, dt * 5); const g = Math.atan2(Math.sin(a - aa), Math.cos(a - aa)); cab += (g / dt * .02 - cab) * Math.min(1, dt * 6); } ax = X; ay = Y; aa = a;
      ronronear(Math.min(1, (Math.abs(ent.i) + Math.abs(ent.d)) / 2)); clase(izq, 'roto', s.ro.includes('oi')); clase(der, 'roto', s.ro.includes('od'));
      /* la cabeza se mueve con el motor, la marcha y los golpes */
      fase += dt * (6 + vel * .16); golpe *= Math.exp(-dt * 5); const f = Math.min(1, vel / 80), r = () => (Math.random() - .5) * golpe, inc = -.075 + Math.sin(fase) * .006 * (.25 + f) + r() * .12, rueda = Math.sin(fase * .61) * .007 * f + cab + r() * .1 + (s.ma ? Math.sin(t / 230) * .22 : 0), alto = 12.7 + Math.sin(fase * 1.7) * .16 * f, c = { x: X + Math.cos(a) * 6, y: Y + Math.sin(a) * 6, alto, inc, rueda };
      mu.mapa(cli.mapa, cli.sala.ronda); mu.escena(p, dt, { propio: 'piloto', foco: [X + Math.cos(a) * 120, Y + Math.sin(a) * 120, 250], bruma: [70, B.vistaPiloto * 1.12] });
      mu.ver({ ...c, a, h: 1.3 }, v.centro); mu.ver({ ...c, a: a - .97, h: .64 }, v.izq); mu.ver({ ...c, a: a + .97, h: .64 }, v.der);
      const viva = s.al && s.al[2] < 3.2 ? sector(s.al[0], cl.length) : -1; if (G.w > 20) G.limpiar(), alarma(G.cx, G.w, G.h, cl, viva, vel * .62, t);
      clase(oido, 'on', viva >= 0 || s.ma || s.tu);
      poner(oido, s.ma ? '¡MAREADOS! VA AL REVÉS' : s.tu ? '¡TURBO!' : viva >= 0 ? `RUIDO ${decir(nc, viva)} · ${['CERCA', 'A MEDIA', 'LEJOS'][s.al[1]]}` : s.ro.length ? 'ORUGA ROTA' : cli.sala.jug.some(j => j.eq === cli.mio.eq && j.rol === 'vigia' && j.ok) ? 'Pregunta al vigía' : 'Escuchando…');
    },
    quitar() { ronronear(-1); L.quitar(); G.quitar(); mu.soltar(); }
  };
}
