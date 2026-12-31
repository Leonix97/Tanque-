/* Puesto del artillero: mira telescópica con telémetro, manubrio de torreta y disparador. */
import { B, CLAVES } from '../config.js';
import { mundo } from '../mundo3d.js';
import { lienzo, ocular, reticulo, azimut, manubrio, distancia, rajas, METROS } from '../instrumentos.js';
import { h, marco, poner, clase, tocar } from '../ui.js';
import { sonar } from '../sonido.js';

export default function (raiz, cli) {
  const m = marco(raiz, cli, 'artillero'), caja = h('div.vista'), tx = h('b'), sub = h('small'), mu = mundo(); let zoom = 1, llave = '', retro = 0, ax = null, ay = 0, vel = 0, fase = 0, golpe = 0, cad = 0;
  const fuego = tocar(h('button.fuego', null, h('span.aro', null, h('i.hongo')), tx, sub), () => cli.accion('artillero', { fuego: 1 }));
  const bz = tocar(h('button.zoom', { 'aria-label': 'Cambiar aumento' }), () => { zoom = zoom === 1 ? B.zoomMira : 1; sonar('clanc'); }), az = h('div.azimut'), man = manubrio('Girar torreta', g => cli.entrada('artillero', { g }));
  m.cuerpo.classList.add('artillero'); m.cuerpo.append(caja, man, az, fuego);
  const L = lienzo(caja, 'mascara'), Q = lienzo(caja, 'mascara'); mu.montar(caja); caja.append(bz); const A = lienzo(az);
  return {
    evento(v) { if (v.k !== 'tiro') mu.evento(v); else { retro = 1; const c = Math.cos(v.a), s = Math.sin(v.a); for (let i = 0; i < 4; i++) mu.chispa(v.x + c * (14 + i * 9), 15 + Math.random() * 5, v.y + s * (14 + i * 9), { r0: 10, r1: 30, d: 650 + i * 120, color: '#d6cdbb', al: .75, vx: c * 34, vy: 5, vz: s * 34 }); mu.chispa(v.x + c * 16, 15, v.y + s * 16, { r0: 16, r1: 30, d: 110, fuego: true, al: 1 }); } if (v.k === 'impacto' && v.eq === cli.mio.eq) golpe = 1; },
    cuadro(t, s, p, dt) {
      m.cuadro(s); const cl = CLAVES[cli.sala.aj.claves], [, X, Y, a, to] = p.yo, R = Math.min(L.w, L.h) / 2 - 16, cx = L.w / 2, cy = L.h / 2, b = a + to;
      const k = [L.v, rajas(s.hp[cli.mio.eq])].join(); if (k !== llave) { llave = k; ocular(L, [[cx, cy]], R, s.hp[cli.mio.eq], 'rgba(150,140,70,.10)'); }
      clase(man, 'roto', s.ro.length); const listo = s.cg === null || s.cg === 1; clase(fuego, 'listo', listo && !s.tb); clase(fuego, 'traba', s.tb > 0); fuego.style.setProperty('--p', (s.cg === null ? 100 : s.cg * 100) + '%');
      poner(tx, s.tb ? '¡CLIC!' : listo ? 'FUEGO' : 'CARGANDO'); poner(sub, s.tb ? 'Estaba vacío' : s.cg === null ? '¿Cargado?' : listo ? 'Listo' : 'Espera'); poner(bz, zoom > 1 ? '×8' : '×3');
      if (ax !== null && dt > 0) vel += (Math.min(200, Math.hypot(X - ax, Y - ay) / dt) - vel) * Math.min(1, dt * 5); ax = X; ay = Y; fase += dt * (5 + vel * .15); retro *= Math.exp(-dt * 7); golpe *= Math.exp(-dt * 5); const f = Math.min(1, vel / 80), r = () => (Math.random() - .5) * golpe * .06;
      mu.mapa(cli.mapa, cli.sala.ronda); mu.escena(p, dt, { foco: [X + Math.cos(b) * 230, Y + Math.sin(b) * 230, 270], bruma: [130, B.vistaMira * 1.12] });
      mu.ver({ x: X + Math.cos(b) * 13.5, y: Y + Math.sin(b) * 13.5, alto: 14.6 + Math.sin(fase) * .22 * f, a: b + r(), inc: Math.sin(fase * .8) * .0035 * f + retro * .045 + r(), h: B.anguloMira * 2 / zoom, rueda: r() }, [cx - R, cy - R, R * 2, R * 2]);
      if (t - cad > 120) { cad = t; const d = distancia(cli.mapa, X, Y, b, p.en) * METROS, x = Q.cx; Q.limpiar(); reticulo(x, cx, cy, R, zoom); x.font = `${Math.max(15, R * .13)}px Estencil`; x.textAlign = 'center'; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(cx - R * .3, cy - R * .8, R * .6, R * .19); x.fillStyle = '#ff5a3a'; x.fillText(String(Math.round(d / 10) * 10).padStart(4, '0') + ' m', cx, cy - R * .695); }
      if (A.w > 20) A.limpiar(), azimut(A.cx, A.w, A.h, to, cl);
    },
    quitar() { L.quitar(); Q.quitar(); A.quitar(); mu.soltar(); }
  };
}
