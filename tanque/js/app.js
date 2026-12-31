/* Arranque: decide si este celular es anfitrión o invitado, mantiene la conexión y cambia de pantalla. */
import { APODOS, EQUIPOS, ROL } from './config.js';
import * as Red from './red.js';
import * as Salto from '../../comun/salto.js';
import { Sala } from './sala.js';
import { h, poner } from './ui.js';
import { barraPrueba } from './prueba.js';
import { metales } from './instrumentos.js';
import * as Son from './sonido.js';
import lobby from './pantallas/lobby.js';
import resumen from './pantallas/resumen.js';
import piloto from './pantallas/piloto.js';
import artillero from './pantallas/artillero.js';
import cargador from './pantallas/cargador.js';
import vigia from './pantallas/vigia.js';
import mecanico from './pantallas/mecanico.js';
import pantalla from './pantallas/pantalla.js';

const PANT = { lobby, resumen, piloto, artillero, cargador, vigia, mecanico, pantalla };
const $ = id => document.getElementById(id), raiz = $('app'), capa = $('capa'), velo = $('velo');
const mem = (donde, k, v) => { try { if (v === undefined) return donde.getItem(k); if (v === null) donde.removeItem(k); else donde.setItem(k, v); } catch (_) { } return null; };
const SS = window.sessionStorage, LS = window.localStorage;

const cli = {
  id: mem(SS, 'et-id'), n: Salto.nombre.leer('et-nombre') || APODOS[Math.random() * APODOS.length | 0],
  sala: null, mio: {}, esHost: false, qr: null, mapa: '', foto: null, previa: null, enlace: null, ent: {},
  enviar(o) { if (this.enlace) this.enlace.enviar(o); },
  accion(r, v) { this.enviar({ t: 'in', r, ...v }); },                                  // toque suelto
  entrada(r, v) { this.ent[r] = { v, sucio: true, h: 0 }; bombear(); },                 // palanca o botón sostenido
  nombrar(n) { n = n.trim().slice(0, 12); if (!n) return; this.n = n; Salto.nombre.guardar(n); this.enviar({ t: 'nombre', n }); },
  menu, escanear: () => escanear('respuesta'), pedirCodigo
};
if (!cli.id) mem(SS, 'et-id', cli.id = Red.clave(12));

/* Las palancas se mandan cuando cambian (máx. 25/s) y se repiten mientras estén apretadas, para que el anfitrión sepa que el dedo sigue ahí. */
let ultBomba = 0;
function bombear() {
  const t = performance.now(); if (t - ultBomba < 38) return; ultBomba = t;
  for (const r in cli.ent) { const e = cli.ent[r], viva = Object.values(e.v).some(x => x); if (e.sucio || (viva && t - e.h > 250)) { e.sucio = false; e.h = t; cli.accion(r, e.v); } }
}
setInterval(bombear, 40);

/* ── conexión ── */
Red.juego('exodiatank');
let sala = null, red = null, intento = null, perdida = 0, codigo = '', final = false, fallos = 0, tReintento;
function usar(enlace) {
  cli.enlace = enlace; perdida = 0; fallos = 0;
  let oido = false; enlace.alMensaje = m => { if (cli.enlace !== enlace) return; oido = true; recibir(m); };
  enlace.alCerrar = () => { if (cli.enlace !== enlace) return; cli.enlace = null; if (!final && !cli.esHost) { perdida = perdida || Date.now(); tReintento = setTimeout(reconectar, 800); } capas(); };
  (function saludar() { if (oido || cli.enlace !== enlace) return; enlace.enviar({ t: 'hola', id: cli.id, n: cli.n }); setTimeout(saludar, 1200); })(); // insiste por si el primero se pierde
}
function recibir(m) {
  if (m.t === 'sala') {
    if (velo.dataset.error && !final) { velo.hidden = true; delete velo.dataset.error; }
    cli.sala = m; cli.mio = m.jug.find(j => j.id === m.yo) || {};
    if (!cli.esHost && m.modo === 'linea') cli.qr = { txt: location.href.split('#')[0] + '#' + m.cod, modo: 'linea' };
    if (m.fase !== 'juego') cli.ent = {};
    montar(); if (viva && viva.sala) viva.sala(); capas(); barra();
  } else if (m.t === 'mapa') cli.mapa = m.filas;
  else if (m.t === 's') {
    cli.previa = cli.foto; cli.foto = m; m.h = performance.now(); if (cli.cu !== m.cu) { if (m.cu) Son.sonar('cuenta'); else if (cli.cu) Son.sonar('ya'); cli.cu = m.cu; capas(); }
    for (const v of m.ev || []) suceso(v);
  } else if (m.t === 'ir') { if (Salto.seguir(m, cli.n)) final = true; }
  else if (m.t === 'fuera') { final = true; aviso('Abriste el juego en otra pestaña', 'Sigue jugando allá.', []); }
  else if (m.t === 'fin') { final = true; aviso('Se cerró la sala', 'El anfitrión salió.', [['Crear mi sala', nuevaSala]]); }
}
function suceso(v) {
  const mio = v.eq === cli.mio.eq, t = performance.now();
  if (v.k === 'impacto') { Son.sonar(mio || cli.mio.eq < 0 ? 'impacto' : 'boom'); if (mio) { Son.vibrar([60, 40, 120]); raiz.classList.remove('sacude'); void raiz.offsetWidth; raiz.classList.add('sacude'); } }
  else { Son.sonar(v.k); if (v.k === 'tiro' && mio) Son.vibrar(70); if (['roto', 'calor', 'mareo', 'muerto'].includes(v.k)) Son.vibrar([40, 30, 40]); if (v.k === 'choque') Son.vibrar(30); }
  if (viva) viva.evento(v, t);
}

function anfitrion(previo) {
  cli.esHost = true; codigo = previo ? previo.cod : Salto.codigoHost || Red.clave(6);
  sala = new Sala(codigo, previo); sala.alGuardar = d => Salto.yendo || mem(SS, 'et-sala', JSON.stringify(d));
  const [a, b] = Red.lazo(); sala.conectar(b, true); usar(a);
  red = Red.anfitrion(codigo, { alEnlace: e => sala.conectar(e), alQR(txt, modo) { cli.qr = { txt, modo }; sala.modo = modo; sala.cambio(); } });
}
function invitado(txt) {
  codigo = txt; montarEspera('Entrando a la sala…'); reconectar();
}
function reconectar() {
  clearTimeout(tReintento); if (final || cli.enlace) return; if (intento) intento.cerrar();
  const local = codigo.includes('!');
  if (local && perdida) return aviso('Se perdió la conexión', 'Pide al anfitrión su QR y escanéalo de nuevo.', [['Escanear', () => escanear('sala')]]);
  intento = Red.entrar(codigo, {
    alEnlace: e => { velo.hidden = true; usar(e); },
    alError: m => {
      intento = null; if (final || cli.enlace) return;
      if (perdida && Date.now() - perdida < 120000) { tReintento = setTimeout(reconectar, 1500); return; }
      if (!local && m === 'No se pudo conectar' && ++fallos < 4) { reconectar(); return; } // a veces el primer intento no prende
      if (Salto.paciente(codigo)) { tReintento = setTimeout(reconectar, 1200); return; }
      fallos = 0; aviso(m, 'Revisa que el anfitrión tenga el juego abierto y que ambos tengan internet.', [['Reintentar', () => { velo.hidden = true; reconectar(); }], ['Crear mi sala', nuevaSala]]);
    },
    alRespuesta: r => { const q = h('div.qr'); Red.dibujarQR(q, location.href.split('#')[0] + '#' + r); montarEspera('Muéstrale este QR al anfitrión', q); }
  });
}
function nuevaSala() { mem(SS, 'et-sala', null); irA(''); }
function irA(cod) { history.replaceState(null, '', location.pathname + location.search + (cod ? '#' + cod : '')); location.reload(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) return; despierto(); if (!cli.esHost && !cli.enlace && perdida) reconectar(); });
addEventListener('hashchange', () => location.reload());

/* ── pantallas ── */
let viva = null, actual = '';
function montar() {
  const S = cli.sala, y = cli.mio, k = S.fase === 'lobby' || !y.rol ? 'lobby' : S.fase === 'fin' ? 'resumen' : y.rol, llave = k + '|' + y.eq;
  if (llave === actual) return; actual = llave;
  if (viva) viva.quitar(); raiz.replaceChildren(); raiz.className = 'p-' + k; raiz.style.setProperty('--eq', y.eq >= 0 && k !== 'lobby' ? EQUIPOS[y.eq].color : 'var(--neutro)');
  if (PANT[k] === lobby || k === 'resumen') scrollTo(0, 0); else { cli.foto = null; cli.previa = null; }
  try { viva = PANT[k](raiz, cli); }
  catch (e) { console.error(e); viva = null; raiz.replaceChildren(h('div.espera', null, h('p', null, 'Este celular no pudo abrir la vista 3D. Prueba con Chrome o Safari actualizado, o toma el puesto de cargador o mecánico.'), h('button.bt', { onclick: () => cli.enviar({ t: 'parar' }) }, 'Cambiar de puesto'))); }
}
function montarEspera(t, extra) { actual = 'espera'; if (viva) viva.quitar(); viva = null; raiz.className = 'p-espera'; raiz.replaceChildren(h('div.espera', null, h('h1', null, 'EXODIA ', h('span', null, 'TANK')), extra || h('div.oruga'), h('p', { role: 'status' }, t))); }

function capas() { // cuenta regresiva, pausa y pérdida de señal
  const S = cli.sala, y = cli.mio; let c = null;
  if (!S || final) { capa.hidden = true; return; }
  const mudoHost = cli.foto && S.fase === 'juego' && !S.pausa && y.rol && performance.now() - cli.foto.h > 2500;
  if (!cli.enlace) c = h('div', null, h('h2', null, 'SIN SEÑAL'), h('p', null, 'Reconectando. Tu puesto te espera.'));
  else if (S.fase === 'cuenta' && y.rol && cli.cu) c = h('div', null, h('p', null, y.eq >= 0 ? EQUIPOS[y.eq].nombre : ''), h('h2', null, ROL[y.rol].nombre), h('b.num', null, String(cli.cu)), h('p', null, ROL[y.rol].que), h('p.gr', null, ROL[y.rol].grita));
  else if (S.pausa && y.rol && S.fase === 'juego') c = h('div', null, h('h2', null, 'PAUSA'), h('p', null, S.pausa === 'anfitrion' ? (cli.esHost ? '' : 'El anfitrión pausó la partida.') : `El equipo ${EQUIPOS[+S.pausa.at(-1)].nombre} se quedó sin señal. Esperando…`), cli.esHost && S.pausa === 'anfitrion' ? h('button.bt', { onclick: () => cli.enviar({ t: 'pausa' }) }, 'SEGUIR') : null, cli.esHost ? h('button.bt.linea', { onclick: () => cli.enviar({ t: 'lobby' }) }, 'Volver a la sala') : null);
  else if (mudoHost) c = h('div', null, h('h2', null, 'ANFITRIÓN DORMIDO'), h('p', null, 'Que vuelva a abrir el juego en su celular.'));
  capa.hidden = !c; capa.style.setProperty('--eq', y.eq >= 0 ? EQUIPOS[y.eq].color : 'var(--neutro)'); if (c && (!capa.firstChild || capa.firstChild.innerHTML !== c.innerHTML)) capa.replaceChildren(c); // si no cambió, no se toca: así no se pierde un toque
}
setInterval(() => { if (cli.sala && cli.sala.fase === 'juego') capas(); }, 1000);

/* Entre dos fotos del anfitrión se interpola para que todo se vea fluido. */
const mez = (a, b, f) => a + (b - a) * f, ang = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;
const posee = (a, b, f) => !a || Math.hypot(a[1] - b[1], a[2] - b[2]) > 80 ? b : [b[0], mez(a[1], b[1], f), mez(a[2], b[2], f), ang(a[3], b[3], f), typeof b[4] === 'number' ? ang(a[4], b[4], f) : b[4]];
function suave(t) {
  const b = cli.foto, a = cli.previa || b, f = Math.min(1, (t - b.h) / Math.max(30, Math.min(120, b.h - a.h || 50))), l = (x, y) => (y || []).map(q => posee((x || []).find(z => z[0] === q[0]), q, f));
  return { yo: b.yo && posee(a.yo, b.yo, f), en: l(a.en, b.en), ba: l(a.ba, b.ba), ca: b.ca || [] };
}
let antes = performance.now();
(function cuadro(t) {
  const dt = Math.min(.1, Math.max(0, (t - antes) / 1000 || 0)); antes = t;
  if (viva && cli.foto && cli.sala && (cli.sala.fase === 'juego' || cli.sala.fase === 'cuenta') && actual.split('|')[0] === cli.mio.rol) try { viva.cuadro(performance.now(), cli.foto, suave(performance.now()), dt); } catch (e) { console.error(e); }
  requestAnimationFrame(cuadro);
})(antes);

/* ── hojas ── */
function aviso(t, p, bots) { hoja(h('h2', null, t), h('p', null, p), ...bots.map(([x, f], i) => h('button.bt' + (i ? '.linea' : ''), { onclick: f }, x))); velo.dataset.error = '1'; }
function hoja(...x) { delete velo.dataset.error; const d = h('div.hoja', { role: 'dialog', 'aria-modal': 'true', tabIndex: -1 }, ...x); velo.replaceChildren(d); velo.hidden = false; d.focus(); }
const cerrarHoja = () => { velo.hidden = true; };
document.body.append(metales());
const barra = barraPrueba(cli, hoja, cerrarHoja);
velo.onclick = e => { if (e.target === velo && cli.enlace) cerrarHoja(); };
function menu() {
  const S = cli.sala, y = cli.mio, b = [], q = h('div.qr'), fs = document.documentElement.requestFullscreen;
  if (S.fase !== 'lobby' && cli.qr && cli.qr.modo === 'linea') { Red.dibujarQR(q, cli.qr.txt); b.push(q, h('p', null, 'Escanéalo para entrar o reconectarte.')); }
  if (cli.esHost && S.fase === 'juego') b.push(h('button.bt', { onclick() { cli.enviar({ t: 'pausa' }); cerrarHoja(); } }, S.pausa ? 'SEGUIR' : 'PAUSAR'));
  const s = h('button.bt.linea', { onclick() { Son.silenciar(!Son.estaMudo()); poner(s, Son.estaMudo() ? 'Activar sonido' : 'Silenciar'); } }, Son.estaMudo() ? 'Activar sonido' : 'Silenciar'); b.push(s);
  if (fs) b.push(h('button.bt.linea', { onclick() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); cerrarHoja(); } }, 'Pantalla completa'));
  if (y.rol && S.fase !== 'lobby') b.push(h('button.bt.linea', { onclick() { cli.enviar({ t: 'parar' }); cerrarHoja(); } }, 'Dejar mi puesto'));
  if (cli.esHost && S.fase !== 'lobby') b.push(h('button.bt.linea', { onclick() { cli.enviar({ t: 'lobby' }); cerrarHoja(); } }, 'Terminar y volver a la sala'));
  if (cli.esHost && S.fase === 'lobby') b.push(h('button.bt.linea', { onclick: nuevaSala }, 'Crear sala nueva'));
  if (cli.esHost && !S.prueba && S.modo === 'linea') b.push(...cambiar());
  b.push(h('button.bt.linea', { onclick() { cli.enviar({ t: 'parar' }); setTimeout(Salto.menu, 150); } }, cli.esHost ? 'Cerrar sala e ir al menú' : 'Salir al menú'));
  b.push(h('button.bt.linea', { onclick: cerrarHoja }, 'Cerrar')); hoja(...b);
}
const cambiar = () => Salto.otros().map(j => h('button.bt.linea', { onclick() { Salto.nombre.guardar(cli.n); Salto.llevar(j.id, m => { for (const q of sala.jug.values()) if (q.enlace && !q.host) q.enlace.enviar(m); }); hoja(h('h2', null, j.nombre), h('p', null, 'Llevando a todos…')); } }, `Pasar todos a ${j.nombre}`));
function pedirCodigo() {
  const i = h('input.codigo', { maxLength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, placeholder: 'CÓDIGO', 'aria-label': 'Código de la sala' }), e = h('p.error', { role: 'status' });
  const ir = () => { const r = Red.leer(i.value.trim()); if (r && r.tipo === 'sala') { mem(SS, 'et-sala', null); irA(r.txt); } else poner(e, 'Son 6 letras o números.'); };
  hoja(h('h2', null, 'Unirme a otra sala'), h('button.bt', { onclick: () => escanear('sala') }, 'ESCANEAR QR'), i, e, h('button.bt.linea', { onclick: ir }, 'Entrar con código'), h('button.bt.linea', { onclick: cerrarHoja }, 'Cerrar')); i.onkeydown = ev => { if (ev.key === 'Enter') ir(); };
}
/* cada QR sin internet sirve para un solo invitado: se tapa hasta que esté listo el siguiente */
async function aceptar(txt) { const usado = cli.qr, ok = await red.aceptar(txt); if (ok && cli.qr === usado) { cli.qr = null; sala.cambio(); } return ok; }
async function escanear(que) {
  const v = h('video', { playsInline: true, muted: true }), p = h('p', { role: 'status' }, 'Apunta al QR'); let parar = null, fin = false;
  hoja(h('h2', null, que === 'sala' ? 'Escanear sala' : 'Escanear respuesta'), v, p, h('button.bt.linea', { onclick() { fin = true; if (parar) parar(); cerrarHoja(); } }, 'Cerrar'));
  try {
    parar = await Red.escanear(v, async txt => {
      if (fin || (que === 'sala' && Salto.deOtroJuego(txt))) return true; const r = Red.leer(txt);
      if (que === 'respuesta') { if (!r || r.tipo !== 'respuesta') { poner(p, 'Ese no es el QR de respuesta.'); return false; } if (await aceptar(r.txt)) { cerrarHoja(); return true; } poner(p, 'Ese QR ya venció. Que escanee el tuyo de nuevo.'); return false; }
      if (!r || r.tipo === 'respuesta') { poner(p, 'Ese no es el QR de una sala.'); return false; } mem(SS, 'et-sala', null); irA(r.txt); return true;
    }); if (fin) parar();
  } catch (_) { poner(p, 'No hay permiso para usar la cámara.'); }
}

/* ── pantalla siempre encendida, sonido con el primer toque ── */
let candado = null;
async function despierto() { try { if (navigator.wakeLock && (!candado || candado.released)) candado = await navigator.wakeLock.request('screen'); } catch (_) { } }
addEventListener('pointerdown', () => { Son.despertar(); despierto(); }, { capture: true });
addEventListener('pointerup', () => Son.despertar(), { capture: true });
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('beforeunload', e => { if (!Salto.yendo && cli.esHost && cli.sala && cli.sala.fase === 'juego') e.preventDefault(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('../sw.js').catch(() => { });

/* ── inicio ── */
(document.fonts ? document.fonts.load('20px Estencil') : Promise.resolve()).catch(() => { }).then(() => {
  const r = Red.leer(location.hash.slice(1)); let previo = null; try { previo = JSON.parse(mem(SS, 'et-sala')); } catch (_) { }
  if (r && r.tipo !== 'respuesta') invitado(r.txt);
  else anfitrion(!Salto.codigoHost && previo && Date.now() - previo.hora < 10 * 60000 ? previo : null);
});
