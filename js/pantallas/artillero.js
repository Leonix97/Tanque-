import { B, CLAVES } from '../config.js';
import { sector } from '../motor.js';
import * as D from '../dibujo.js';
import { h, palanca, marco, poner, clase, tocar } from '../ui.js';

export default function (raiz, cli) {
  const m = marco(raiz, cli, 'artillero'), caja = h('div.vista'), barra = h('i.relleno'), tx = h('b'), sub = h('small');
  const fuego = tocar(h('button.fuego', null, barra, tx, sub), () => cli.accion('artillero', { fuego: 1 }));
  const vol = palanca('x', 'Girar torreta', g => cli.entrada('artillero', { g }));
  m.cuerpo.classList.add('artillero'); m.cuerpo.append(caja, vol, fuego);
  const L = D.lienzo(caja), ch = new D.Chispas();
  return {
    evento(v, t) { ch.evento(v, t); },
    cuadro(t, s, p) {
      m.cuadro(s); const cl = CLAVES[cli.sala.aj.claves], n = cl.length, x = L.cx, [, X, Y, a, to] = p.yo, c = 46;
      clase(vol, 'roto', s.ro.length);
      const listo = s.cg === null || s.cg === 1; clase(fuego, 'listo', listo && !s.tb); clase(fuego, 'traba', s.tb > 0); barra.style.width = (s.cg === null ? 100 : s.cg * 100) + '%';
      poner(tx, s.tb ? '¡CLIC!' : listo ? 'FUEGO' : 'RECARGANDO'); poner(sub, s.tb ? 'No estaba cargado' : s.cg === null ? '¿Cargado? Pregunta' : listo ? 'Listo' : '');
      L.limpiar(D.TINTA); const hh = L.h - c, k = (hh - 18) / B.vistaMira, ox = L.w / 2, oy = L.h - 14, g = B.anguloMira;
      x.save(); x.beginPath(); x.moveTo(ox, oy); x.arc(ox, oy, B.vistaMira * k, -Math.PI / 2 - g, -Math.PI / 2 + g); x.closePath(); x.moveTo(ox + 30 * k, oy); x.arc(ox, oy, 30 * k, 0, 7); x.fillStyle = '#2B2823'; x.fill(); x.clip();
      x.translate(ox, oy); x.scale(k, k); x.rotate(-(a + to) - Math.PI / 2); x.translate(-X, -Y); D.pintarSuelo(x, cli.mapa); D.tanque(x, p.yo); for (const e of p.en) D.tanque(x, e); for (const b of p.ba) D.bala(x, b, t); ch.pintar(x, t, a + to + Math.PI / 2); x.restore();
      x.strokeStyle = '#E0301E'; x.lineWidth = 2; x.setLineDash([8, 7]); x.beginPath(); x.moveTo(ox, oy - 34 * k); x.lineTo(ox, c + 6); x.stroke(); x.setLineDash([]);
      /* cinta de dirección: adónde apunta la torreta respecto del frente del tanque */
      x.fillStyle = D.HUESO; x.fillRect(0, 0, L.w, c - 6); x.textAlign = 'center'; x.textBaseline = 'middle'; const paso = Math.PI * 2 / n, ancho = L.w / 3.2;
      for (let i = 0; i < n; i++) { let d = i * paso - to; d = Math.atan2(Math.sin(d), Math.cos(d)); const px = ox + d / paso * ancho; if (px < -60 || px > L.w + 60) continue; const v = i === sector(to, n); x.font = `${v ? 30 : 19}px Estencil`; x.fillStyle = v ? D.TINTA : '#8b8371'; x.fillText(cl[i], px, c / 2 - 2); }
      x.fillStyle = '#E0301E'; x.beginPath(); x.moveTo(ox - 8, c - 6); x.lineTo(ox + 8, c - 6); x.lineTo(ox, c + 4); x.fill();
    },
    quitar() { L.quitar(); }
  };
}
