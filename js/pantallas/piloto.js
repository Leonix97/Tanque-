import { B, CLAVES } from '../config.js';
import { sector } from '../motor.js';
import * as D from '../dibujo.js';
import { h, palanca, marco, poner, clase, decir } from '../ui.js';
import { ronronear } from '../sonido.js';

export default function (raiz, cli) {
  const m = marco(raiz, cli, 'piloto'), caja = h('div.vista'), oido = h('p.grito', { role: 'status' }), ent = { i: 0, d: 0 };
  const pal = (k, n) => palanca('y', n, v => { ent[k] = v; cli.entrada('piloto', { ...ent }); });
  const izq = pal('i', 'Oruga izquierda'), der = pal('d', 'Oruga derecha');
  m.cuerpo.classList.add('piloto'); m.cuerpo.append(caja, oido, izq, der);
  const L = D.lienzo(caja), ch = new D.Chispas(); let rueda = 0;
  return {
    evento(v, t) { ch.evento(v, t); },
    cuadro(t, s, p, dt) {
      m.cuadro(s); const cl = CLAVES[cli.sala.aj.claves], x = L.cx, R = B.vistaPiloto, k = (Math.min(L.w, L.h) / 2 - 16) / R, [, X, Y, a] = p.yo, f = (ent.i + ent.d) / 2;
      rueda += f * dt * 60; ronronear(Math.min(1, (Math.abs(ent.i) + Math.abs(ent.d)) / 2));
      clase(izq, 'roto', s.ro.includes('oi')); clase(der, 'roto', s.ro.includes('od'));
      L.limpiar(D.TINTA); x.save(); x.translate(L.w / 2, L.h / 2); x.beginPath(); x.arc(0, 0, R * k, 0, 7); x.fillStyle = '#2B2823'; x.fill(); x.clip(); x.scale(k, k); x.rotate(-a - Math.PI / 2 + (s.ma ? Math.sin(t / 130) * .25 : 0)); x.translate(-X, -Y);
      D.pintarSuelo(x, cli.mapa); for (const c of p.ca) D.caja(x, c, t); D.tanque(x, p.yo, rueda); for (const e of p.en) D.tanque(x, e); for (const b of p.ba) D.bala(x, b, t); ch.pintar(x, t, a + Math.PI / 2); x.restore();
      const viva = s.al && s.al[2] < 3.2 ? sector(s.al[0], cl.length) : -1;
      D.corona(x, L.w / 2, L.h / 2, R * k, cl, -Math.PI / 2, cl.length > 8 ? 14 : 12, viva);
      clase(oido, 'on', viva >= 0 || s.ma || s.tu);
      poner(oido, s.ma ? '¡MAREADOS! VA AL REVÉS' : s.tu ? '¡TURBO!' : viva >= 0 ? `RUIDO ${decir(cli.sala.aj.claves, viva)} · ${['CERCA', 'A MEDIA', 'LEJOS'][s.al[1]]}` : s.ro.length ? 'ORUGA ROTA' : cli.sala.jug.some(j => j.eq === cli.mio.eq && j.rol === 'vigia' && j.ok) ? 'Pregunta al vigía' : 'Escuchando…');
    },
    quitar() { ronronear(-1); L.quitar(); }
  };
}
