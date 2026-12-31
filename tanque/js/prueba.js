/* MODO PRUEBA (temporal): barra para saltar de puesto y panel para forzar situaciones y ajustar el balance en vivo. */
import { B, BALAS, ROLES } from './config.js';
import { h, poner } from './ui.js';

const PERILLAS = [
  ['velocidad', 'Velocidad del tanque', 40, 160, 2], ['giro', 'Giro del tanque', .4, 3, .05], ['torreta', 'Giro de la torreta', .5, 4, .1],
  ['recargaAuto', 'Recarga automática (s)', .5, 8, .1], ['vistaPiloto', 'Vista del piloto', 150, 900, 10], ['vistaMira', 'Alcance de la mira', 250, 1200, 10], ['anguloMira', 'Ancho de la mira', .12, .7, .01]
];
const DANOS = [['clasica', 'Daño de la clásica'], ['gorda', 'Daño de la gorda'], ['pollo', 'Daño del pollo']];
const INI = { ...B }, DINI = Object.fromEntries(DANOS.map(([k]) => [k, BALAS[k].dano]));
const TRUCOS = [['golpe', 'Recibir golpe'], ['roto', 'Romper algo'], ['mareo', 'Marear'], ['calor', 'Recalentar'], ['cajas', 'Soltar cajas'], ['orden', 'Orden del General'], ['subita', 'Muerte súbita'], ['ganar', 'Ganar ronda'], ['perder', 'Perder ronda'], ['otra', 'Otro mapa']];

export function barraPrueba(cli, hoja, cerrar) {
  const el = document.getElementById('prueba');
  const sala = () => {
    const p = cli.esHost && cli.sala && cli.sala.prueba; el.hidden = !p; document.body.classList.toggle('en-prueba', !!p); if (!p) return;
    el.replaceChildren(...[...ROLES, 'pantalla'].map(r => h('button', { 'aria-pressed': cli.mio.rol === r, onclick: () => cli.enviar(r === 'pantalla' ? { t: 'sentar', rol: r } : { t: 'sentar', eq: Math.max(0, cli.mio.eq), rol: r }) }, { piloto: 'PILOTO', artillero: 'ARTILL.', cargador: 'CARGA', vigia: 'VIGÍA', pantalla: 'ARENA' }[r])),
      h('button.aj', { 'aria-label': 'Ajustes de prueba', onclick: panel }, '⚙\uFE0E'));
  };
  function panel() {
    const p = cli.sala.prueba, set = (k, v) => cli.enviar({ t: 'prueba', set: { [k]: v } });
    const ops = (t, k, l) => { const g = h('div.ops', { role: 'group', 'aria-label': t }, ...l.map(([v, n]) => h('button', { 'aria-pressed': p[k] === v, onclick(ev) { set(k, v); for (const b of g.children) b.setAttribute('aria-pressed', b === ev.currentTarget); } }, n))); return h('div.aj', null, h('span', null, t), g); };
    const filas = [], perilla = (t, min, max, paso, leer, fijar, ini) => { const n = h('b'), i = h('input', { type: 'range', min, max, step: paso, 'aria-label': t }), ver = () => { i.value = leer(); poner(n, +leer().toFixed(2)); }; i.oninput = () => { fijar(+i.value); poner(n, +(+i.value).toFixed(2)); }; ver(); filas.push(() => { fijar(ini); ver(); }); return h('label.perilla', null, h('span', null, t), n, i); };
    const copiar = h('button.bt.linea', { async onclick() {
      const t = [...PERILLAS.map(([k]) => `${k}: ${+B[k].toFixed(2)}`), ...DANOS.map(([k]) => `daño ${k}: ${BALAS[k].dano}`)].join('\n');
      try { await navigator.clipboard.writeText(t); poner(copiar, 'Copiado'); } catch (_) { copiar.replaceWith(h('pre', null, t)); }
    } }, 'Copiar valores');
    hoja(h('h2', null, 'MODO PRUEBA'),
      ops('Equipos', 'equipos', [[2, '2'], [3, '3'], [4, '4']]), ops('Enemigo', 'enemigo', [['quieto', 'Quieto'], ['pelea', 'Pelea']]), ops('Vida y tiempo', 'infinita', [[true, 'Infinitos'], [false, 'Normales']]), ops('Robots en puestos extra', 'extras', [[true, 'Sí'], [false, 'No']]),
      h('div.trucos', null, ...TRUCOS.map(([k, t]) => h('button', { onclick() { cli.enviar({ t: 'prueba', haz: k }); cerrar(); } }, t))),
      ...PERILLAS.map(([k, t, a, b, c]) => perilla(t, a, b, c, () => B[k], v => { B[k] = v; }, INI[k])), ...DANOS.map(([k, t]) => perilla(t, 1, 100, 1, () => BALAS[k].dano, v => { BALAS[k].dano = v; }, DINI[k])),
      copiar, h('button.bt.linea', { onclick: () => filas.forEach(f => f()) }, 'Valores originales'),
      h('button.bt.linea', { onclick() { cli.enviar({ t: 'prueba', v: false }); cerrar(); } }, 'Salir del modo prueba'), h('button.bt', { onclick: cerrar }, 'SEGUIR'));
  }
  return sala;
}
