/* Piezas que comparten todas las pantallas. */
import { ROL, CLAVES, EQUIPOS } from './config.js';
import { vibrar } from './sonido.js';

export function h(sel, props, ...hijos) { // h('button.bt', {onclick}, 'texto') — el texto siempre va como texto, nunca como HTML
  const [tag, ...cl] = sel.split('.'), e = document.createElement(tag || 'div'); if (cl.length) e.className = cl.join(' ');
  for (const k in props || {}) { const v = props[k]; if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e[k] = v; else if (k in e && k !== 'list' && typeof v !== 'object') e[k] = v; else e.setAttribute(k, v); }
  e.append(...hijos.flat().filter(x => x !== null && x !== undefined && x !== false)); return e;
}
export const poner = (e, t) => { t = String(t); if (e.textContent !== t) e.textContent = t; };
export const clase = (e, c, v) => { if (e.classList.contains(c) !== !!v) e.classList.toggle(c, !!v); };

/* palanca: se toca en cualquier parte del riel y vuelve sola al centro. eje 'y' (oruga) o 'x' (torreta) */
export function palanca(eje, nombre, alMover) {
  const puno = h('div.puno'), el = h('div.palanca.' + eje, { role: 'slider', 'aria-label': nombre }, h('i'), h('i'), puno); let dedo = null;
  const fijar = v => { puno.style.setProperty('--v', v); alMover(v); };
  const leer = ev => { const r = el.getBoundingClientRect(), v = eje === 'y' ? -(ev.clientY - r.top - r.height / 2) / (r.height * .36) : (ev.clientX - r.left - r.width / 2) / (r.width * .38); const c = Math.max(-1, Math.min(1, v)); fijar(Math.abs(c) < .12 ? 0 : c); };
  el.onpointerdown = ev => { ev.preventDefault(); dedo = ev.pointerId; try { el.setPointerCapture(dedo); } catch (_) { } vibrar(8); el.classList.add('on'); leer(ev); };
  el.onpointermove = ev => { if (ev.pointerId === dedo) leer(ev); };
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = ev => { if (ev.pointerId === dedo) { dedo = null; el.classList.remove('on'); fijar(0); } };
  return el;
}
export function mantener(el, alCambiar) { // botón que actúa mientras se aprieta
  let dedo = null; const fin = ev => { if (ev.pointerId === dedo) { dedo = null; el.classList.remove('on'); alCambiar(false); } };
  el.onpointerdown = ev => { ev.preventDefault(); if (el.disabled) return; dedo = ev.pointerId; try { el.setPointerCapture(dedo); } catch (_) { } el.classList.add('on'); vibrar(8); alCambiar(true); };
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = fin; return el;
}
export function tocar(el, f) { // responde al apoyar el dedo, sin esperar a que lo levante
  el.onpointerdown = ev => { ev.preventDefault(); if (el.disabled) return; vibrar(12); el.classList.remove('pum'); void el.offsetWidth; el.classList.add('pum'); f(ev); };
  el.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(ev); } }; return el;
}

export const decir = (claves, i) => claves === 'reloj' ? (CLAVES.reloj[i] === '1' ? 'A LA 1' : 'A LAS ' + CLAVES.reloj[i]) : '¡' + CLAVES.animales[i] + '!';

/* cabecera, avisos y respaldo: igual para los cinco puestos */
export function marco(raiz, cli, rol) {
  const eq = cli.mio.eq, o = 1 - eq, hpT = h('b'), hpB = h('span'), riT = h('b'), reloj = h('b.reloj'), caido = h('p.tira.caido', { hidden: true, role: 'status' }), orden = h('p.tira.orden', { hidden: true, role: 'status' }), cuerpo = h('div.cuerpo'), resp = h('div.respaldo', { hidden: true });
  raiz.append(h('header.cab', null, h('h1', null, ROL[rol].nombre), h('div.vida', { 'aria-label': 'Vida de tu tanque' }, hpB, hpT), h('div.rival', { style: `--c:${EQUIPOS[o].color}` }, h('small', null, EQUIPOS[o].nombre), riT), reloj, h('button.menu', { 'aria-label': 'Menú', onclick: cli.menu }, '☰')), orden, caido, cuerpo, resp);
  let clave = '';
  return {
    cuerpo,
    cuadro(s) {
      poner(hpT, s.hp[eq]); hpB.style.width = s.hp[eq] + '%'; clase(raiz, 'grave', s.hp[eq] <= 30); poner(riT, s.hp[o]);
      poner(reloj, s.q); clase(reloj, 'subita', s.sb);
      orden.hidden = !s.or; if (s.or) poner(orden, s.or);
      const cai = cli.sala.jug.filter(j => j.eq === eq && !j.ok).map(j => j.rol), cub = cli.sala.cub[eq], re = s.re || [];
      for (const q of ['piloto', 'artillero']) if (!cai.includes(q) && !cli.sala.jug.some(j => j.eq === eq && j.rol === q)) cai.push(q);
      caido.hidden = !cai.length; if (cai.length) poner(caido, cai.map(q => ROL[q].nombre + ' CAÍDO · ' + (re.includes(q) ? 'LO CUBRES TÚ' : cub[q] ? 'LO CUBRE ' + cub[q].toUpperCase() : 'VA EN AUTOMÁTICO')).join('  '));
      const k = re.join(); if (k !== clave) { clave = k; resp.replaceChildren(...re.map(q => mandos(cli, q))); resp.hidden = !re.length; }
    }
  };
}
function mandos(cli, q) { // versión básica del puesto caído
  const f = h('div.mandos'), bt = (t, al, v0, v1) => mantener(h('button', { 'aria-label': al }, t), on => cli.entrada(q, on ? v1 : v0));
  if (q === 'piloto') f.append(...[['◀\uFE0E', 'Girar a la izquierda', { i: -1, d: 1 }], ['▲\uFE0E', 'Avanzar', { i: 1, d: 1 }], ['▼\uFE0E', 'Retroceder', { i: -1, d: -1 }], ['▶\uFE0E', 'Girar a la derecha', { i: 1, d: -1 }]].map(([t, a, v]) => bt(t, a, { i: 0, d: 0 }, v)));
  else f.append(bt('◀\uFE0E', 'Torreta a la izquierda', { g: 0 }, { g: -1 }), bt('▶\uFE0E', 'Torreta a la derecha', { g: 0 }, { g: 1 }), tocar(h('button.ancho', null, 'FUEGO'), () => cli.accion(q, { fuego: 1 })));
  return f;
}
