/* La arena, para la TV, la laptop o quien solo mira. */
import { EQUIPOS, ROLES, ROL, MODULOS } from '../config.js';
import { MUNDO } from '../motor.js';
import { mundo } from '../mundo3d.js';
import { lienzo } from '../instrumentos.js';
import { h, poner, clase } from '../ui.js';
import { hablar } from '../sonido.js';

export default function (raiz, cli) {
  const reloj = h('b.reloj'), orden = h('p.tira.orden', { hidden: true, role: 'status' }), caja = h('div.vista'), caidos = h('p.tira.caido', { hidden: cli.mio.eq < 0, role: 'status' }, 'PERDIERON EL TANQUE. MIREN LA ARENA.');
  const N = cli.sala.pts.length, EQ = EQUIPOS.slice(0, N), par = l => l.slice(0, Math.ceil(N / 2)), imp = l => l.slice(Math.ceil(N / 2));
  const lados = EQ.map((e, i) => { const b = h('span'), n = h('b'), p = h('i.pts'); return { b, n, p, el: h('div.lado.l' + i, { style: `--c:${e.color}` }, h('strong', null, N > 2 ? e.corto : e.nombre), p, h('div.vida', null, b, n)) }; });
  const trip = EQ.map((e, i) => h('ul.trip.l' + i, { style: `--c:${e.color}` }));
  raiz.append(h('header.marcador.n' + N, null, par(lados).map(l => l.el), h('div.medio', null, reloj, h('button.menu', { 'aria-label': 'Menú', onclick: cli.menu }, '☰')), imp(lados).map(l => l.el)), orden, caidos, h('div.cuerpo.tele', null, h('div.colT', null, par(trip)), caja, h('div.colT', null, imp(trip))));
  const L = lienzo(caja, 'mascara'), mu = mundo(), fantasma = [null, null, null, null]; mu.montar(caja); let ch = [], sacude = 0, ronda = -1, ficha = '', dicha = '';
  return {
    evento(v, t) { mu.evento(v); if (v.k === 'impacto') ch.push({ x: v.x, y: v.y, txt: '-' + v.dano, t }); if (v.k === 'rebote') ch.push({ x: v.x, y: v.y, txt: '¡PÍO!', t }); if (v.k === 'impacto' || v.k === 'boom') sacude = Math.max(sacude, v.k === 'impacto' ? 9 : 5); if (v.k === 'muerto') sacude = 22; },
    cuadro(t, s, p, dt) {
      lados.forEach((l, i) => { l.b.style.width = s.hp[i] + '%'; poner(l.n, s.hp[i]); poner(l.p, '★'.repeat(cli.sala.pts[i])); clase(l.el, 'grave', s.hp[i] <= 30); clase(l.el, 'muerto', !s.hp[i]); });
      poner(reloj, s.q); clase(reloj, 'subita', s.sb); orden.hidden = !s.or; if (s.or) poner(orden, 'ORDEN DEL GENERAL: ' + s.or); if (s.or && s.or !== dicha) hablar(s.or); dicha = s.or || '';
      const f = JSON.stringify([s.es, cli.sala.jug]); if (f !== ficha) {
        ficha = f; trip.forEach((ul, eq) => ul.replaceChildren(...ROLES.map(r => {
          const j = cli.sala.jug.find(q => q.eq === eq && q.rol === r), e = s.es[eq], ob = r === 'piloto' || r === 'artillero'; if (!j && !ob) return null;
          let st = '', c = ''; if (!j || !j.ok) { st = cli.sala.cub[eq][r] ? 'CAÍDO · cubre ' + cli.sala.cub[eq][r] : 'CAÍDO'; c = 'mal'; }
          else if (r === 'piloto') { st = e.ma ? 'MAREADO' : e.tu ? 'TURBO' : ''; c = e.ma ? 'mal' : 'bien'; } else if (r === 'artillero') { st = e.ca === 'listo' ? 'LISTO' : e.ca === 'sobre' ? 'SOBRECALENTADO' : 'RECARGANDO'; c = e.ca === 'listo' ? 'bien' : 'mal'; } else if (r === 'cargador' && e.ro.length) { st = 'HAY AVERÍA'; c = 'mal'; }
          return h('li', null, h('small', null, ROL[r].nombre), h('b', null, j ? j.n : '—'), st ? h('em.' + c, null, st) : null);
        }).filter(Boolean), ...s.es[eq].ro.map(m => h('li.averia', null, MODULOS[m] + (m === 'ra' ? ' ROTO' : ' ROTA')))));
      }
      if (ronda !== cli.sala.ronda) { ronda = cli.sala.ronda; fantasma.fill(null); }
      mu.mapa(cli.mapa, ronda); mu.escena(p, dt, { escala: 1.4, bruma: [4000, 9000] }); mu.verArena();
      sacude *= Math.exp(-dt * 7); mu.cv.style.transform = sacude > .3 ? `translate(${(Math.random() - .5) * sacude}px,${(Math.random() - .5) * sacude}px)` : '';
      const x = L.cx, tam = Math.max(15, L.w * .022); L.limpiar(); x.textAlign = 'center'; x.lineWidth = tam * .28; x.lineJoin = 'round'; x.strokeStyle = '#15120E';
      const letra = (q, px, py, c, k = 1) => { x.font = `${tam * k}px Estencil`; x.fillStyle = c; x.strokeText(q, px, py); x.fillText(q, px, py); };
      for (const e of p.en) { fantasma[e[0]] = [e[1], e[2]]; const [a, b] = mu.proyectar(e[1], e[2], 46); letra(EQUIPOS[e[0]].nombre, a, b, EQUIPOS[e[0]].color, .8); }
      for (let eq = 0; eq < N; eq++) if (s.hp[eq] > 0 && fantasma[eq] && !p.en.some(e => e[0] === eq)) letra('?', ...mu.proyectar(...fantasma[eq], 6), EQUIPOS[eq].color, 1.8);
      ch = ch.filter(c => t - c.t < 1100); for (const c of ch) { const f = (t - c.t) / 1100, [a, b] = mu.proyectar(c.x, c.y, 30); x.globalAlpha = 1 - f * f; letra(c.txt, a, b - f * 40, '#FFF8E7', 1.3); } x.globalAlpha = 1;
    },
    quitar() { L.quitar(); mu.cv.style.transform = ''; mu.soltar(); }
  };
}
