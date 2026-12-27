/* La arena, para la TV, la laptop o quien solo mira. */
import { EQUIPOS, ROLES, ROL, MODULOS } from '../config.js';
import { MUNDO } from '../motor.js';
import * as D from '../dibujo.js';
import { h, poner, clase } from '../ui.js';
import { hablar } from '../sonido.js';

export default function (raiz, cli) {
  const reloj = h('b.reloj'), orden = h('p.tira.orden', { hidden: true, role: 'status' }), caja = h('div.vista');
  const lados = EQUIPOS.map((e, i) => { const b = h('span'), n = h('b'), p = h('i.pts'); return { b, n, p, el: h('div.lado.l' + i, { style: `--c:${e.color}` }, h('strong', null, e.nombre), p, h('div.vida', null, b, n)) }; });
  const trip = EQUIPOS.map((e, i) => h('ul.trip.l' + i, { style: `--c:${e.color}` }));
  raiz.append(h('header.marcador', null, lados[0].el, h('div.medio', null, reloj, h('button.menu', { 'aria-label': 'Menú', onclick: cli.menu }, '☰')), lados[1].el), orden, h('div.cuerpo.tele', null, trip[0], caja, trip[1]));
  const L = D.lienzo(caja), ch = new D.Chispas(), fantasma = [null, null]; let sacude = 0, ficha = '', dicha = '';
  return {
    evento(v, t) { ch.evento(v, t); if (v.k === 'impacto' || v.k === 'boom') sacude = Math.max(sacude, v.k === 'impacto' ? 9 : 5); if (v.k === 'muerto') sacude = 22; },
    cuadro(t, s, p, dt) {
      const x = L.cx, k = Math.min(L.w / MUNDO.W, L.h / MUNDO.H);
      lados.forEach((l, i) => { l.b.style.width = s.hp[i] + '%'; poner(l.n, s.hp[i]); poner(l.p, '★'.repeat(cli.sala.pts[i])); clase(l.el, 'grave', s.hp[i] <= 30); });
      poner(reloj, s.q); clase(reloj, 'subita', s.sb); orden.hidden = !s.or; if (s.or) poner(orden, 'ORDEN DEL GENERAL: ' + s.or); if (s.or && s.or !== dicha) hablar(s.or); dicha = s.or || '';
      const f = JSON.stringify([s.es, cli.sala.jug]); if (f !== ficha) {
        ficha = f; trip.forEach((ul, eq) => ul.replaceChildren(...ROLES.map(r => {
          const j = cli.sala.jug.find(q => q.eq === eq && q.rol === r), e = s.es[eq], ob = r === 'piloto' || r === 'artillero'; if (!j && !ob) return null;
          let st = '', c = ''; if (!j || !j.ok) { st = cli.sala.cub[eq][r] ? 'CAÍDO · cubre ' + cli.sala.cub[eq][r] : 'CAÍDO'; c = 'mal'; }
          else if (r === 'piloto') { st = e.ma ? 'MAREADO' : e.tu ? 'TURBO' : ''; c = e.ma ? 'mal' : 'bien'; } else if (r === 'artillero') { st = e.ca === 'listo' ? 'LISTO' : e.ca === 'sobre' ? 'SOBRECALENTADO' : 'RECARGANDO'; c = e.ca === 'listo' ? 'bien' : 'mal'; }
          return h('li', null, h('small', null, ROL[r].nombre), h('b', null, j ? j.n : '—'), st ? h('em.' + c, null, st) : null);
        }).filter(Boolean), ...s.es[eq].ro.map(m => h('li.averia', null, MODULOS[m] + (m === 'ra' ? ' ROTO' : ' ROTA')))));
      }
      L.limpiar(D.TINTA); x.save(); sacude *= Math.exp(-dt * 7); x.translate((L.w - MUNDO.W * k) / 2 + (Math.random() - .5) * sacude, (L.h - MUNDO.H * k) / 2 + (Math.random() - .5) * sacude); x.scale(k, k);
      D.pintarSuelo(x, cli.mapa); for (const c of p.ca) D.caja(x, c, t);
      for (const e of p.en) fantasma[e[0]] = [e[1], e[2]];
      for (const eq of [0, 1]) if (s.hp[eq] > 0 && fantasma[eq] && !p.en.some(e => e[0] === eq)) { x.fillStyle = EQUIPOS[eq].color; x.strokeStyle = D.TINTA; x.lineWidth = 6; x.font = '40px Estencil'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText('?', ...fantasma[eq]); x.fillText('?', ...fantasma[eq]); }
      for (const e of p.en) D.tanque(x, e, t / 90); for (const b of p.ba) D.bala(x, b, t); ch.pintar(x, t); x.restore();
    },
    quitar() { L.quitar(); }
  };
}
