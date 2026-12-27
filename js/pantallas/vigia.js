import { CLAVES, EQUIPOS, B } from '../config.js';
import { ANCHO, ALTO } from '../mapas.js';
import { sector, coord, MUNDO } from '../motor.js';
import * as D from '../dibujo.js';
import { h, marco, poner, decir } from '../ui.js';

/* borde visible: sigue al tanque sin mostrar lo que hay fuera del mapa */
const camara = (p, ver, total) => ver >= total ? (total - ver) / 2 : Math.max(0, Math.min(total - ver, p - ver / 2));

export default function (raiz, cli) {
  const m = marco(raiz, cli, 'vigia'), caja = h('div.vista'), yo = h('b'), el = h('b'), hace = h('small'), cj = h('b');
  m.cuerpo.classList.add('vigia'); m.cuerpo.append(caja, h('div.datos', null, h('div', null, h('small', null, 'Nosotros'), yo), h('div.enem', null, h('small', null, 'Enemigo'), el, hace), h('div', null, h('small', null, 'Cajas'), cj)));
  const L = D.lienzo(caja), C = B.casilla;
  return {
    evento() { },
    cuadro(t, s, p) {
      m.cuadro(s); const cl = CLAVES[cli.sala.aj.claves], x = L.cx, [eq, X, Y, a] = p.yo, k = Math.min(L.w, L.h) / 500, [vx, vy] = [camara(X, L.w / k, MUNDO.W), camara(Y, L.h / k, MUNDO.H)], cx = (X - vx) * k, cy = (Y - vy) * k, RR = Math.hypot(L.w, L.h);
      poner(yo, coord(X, Y)); let viva = -1;
      if (s.rr) { poner(el, 'ROTO'); poner(hace, 'Pide al mecánico'); }
      else if (s.bp) { viva = sector(Math.atan2(s.bp[1] - Y, s.bp[0] - X) - a, cl.length); poner(el, coord(s.bp[0], s.bp[1])); poner(hace, `${decir(cli.sala.aj.claves, viva)} · hace ${Math.round(s.bp[2])} s`); }
      else { poner(el, '—'); poner(hace, 'Sin señal'); }
      poner(cj, s.ca.length ? s.ca.map(c => coord(c[0], c[1])).join(' ') : '—');
      L.limpiar(D.TINTA);
      if (s.rr) { for (let i = 0; i < 260; i++) { x.fillStyle = Math.random() < .5 ? D.HUESO : '#4C473F'; x.fillRect(Math.random() * L.w, Math.random() * L.h, 4 + Math.random() * 22, 3); } return; }
      x.save(); x.scale(k, k); x.translate(-vx, -vy);
      x.fillStyle = '#2B2823'; x.fillRect(0, 0, MUNDO.W, MUNDO.H);
      if (cli.mapa) for (let i = 0; i < ANCHO * ALTO; i++) { const c = cli.mapa[i]; if (c === '.') continue; x.fillStyle = { '#': '#A39A86', b: '#B4492C', v: '#3C6127', l: '#5A462B' }[c]; x.fillRect(i % ANCHO * C, (i / ANCHO | 0) * C, C, C); }
      x.strokeStyle = 'rgba(255,248,231,.28)'; x.lineWidth = 1 / k; x.beginPath(); for (let i = 0; i <= ANCHO; i += 2) { x.moveTo(i * C, 0); x.lineTo(i * C, MUNDO.H); } for (let i = 0; i <= ALTO; i += 2) { x.moveTo(0, i * C); x.lineTo(MUNDO.W, i * C); } x.stroke();
      x.fillStyle = 'rgba(255,248,231,.75)'; x.font = '19px Estencil'; x.textAlign = 'left'; x.textBaseline = 'top'; for (let i = 0; i < ANCHO; i += 2) for (let j = 0; j < ALTO; j += 2) x.fillText(coord(i * C + 1, j * C + 1), i * C + 5, j * C + 5);
      for (const c of s.ca) D.caja(x, c, t);
      x.restore();
      /* barrido */
      x.save(); x.translate(cx, cy); x.rotate(s.bd); const g = 28; for (let i = 0; i < g; i++) { x.fillStyle = `rgba(255,248,231,${.26 * (1 - i / g)})`; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, RR, -(i + 1) * .025, -i * .025); x.fill(); } x.restore();
      x.save(); x.translate(cx, cy); x.scale(k * 1.25, k * 1.25); D.tanque(x, [eq, 0, 0, a, 0]); x.restore();
      D.corona(x, cx, cy, Math.min(L.w, L.h) * (cl.length > 8 ? .27 : .31), cl, a, cl.length > 8 ? 13 : 11, viva, D.HUESO, L);
      if (s.bp) { const px = cx + (s.bp[0] - X) * k, py = cy + (s.bp[1] - Y) * k, f = Math.max(.35, 1 - s.bp[2] / 5), qx = Math.max(14, Math.min(L.w - 14, px)), qy = Math.max(14, Math.min(L.h - 14, py)); x.globalAlpha = f; x.fillStyle = EQUIPOS[1 - eq].color; x.strokeStyle = D.HUESO; x.lineWidth = 3; x.beginPath(); x.arc(qx, qy, 11, 0, 7); x.fill(); x.stroke(); x.globalAlpha = Math.max(0, 1 - s.bp[2] / 1.2); x.beginPath(); x.arc(qx, qy, 11 + s.bp[2] * 34, 0, 7); x.stroke(); x.globalAlpha = 1; }
    },
    quitar() { L.quitar(); }
  };
}
