/* Arranque, conexión y cambio de pantallas. */
import * as Red from './red.js';
import * as Salto from '../../comun/salto.js';
import { Sala } from './sala.js';
import * as V from './vistas.js';
import { h, poner, reloj } from './ui.js';
import * as Son from './sonido.js';

const raiz = document.getElementById('app'), velo = document.getElementById('velo'), LS = window.localStorage, SS = window.sessionStorage;
const mem = (d, k, v) => { try { if (v === undefined) return d.getItem(k); if (v === null) d.removeItem(k); else d.setItem(k, v); } catch (_) { } return null; }, json = (d, k) => { try { return JSON.parse(mem(d, k)); } catch (_) { return null; } };
const cli = {
  id: mem(LS, 'im-id'), n: Salto.nombre.leer('im-nombre'), S: null, yo: {}, host: false, qr: null, enlace: null,
  enviar(o) { if (this.enlace) this.enlace.enviar(o); }, nombrar(n) { n = n.trim().slice(0, 14); if (!n) return; this.n = n; Salto.nombre.guardar(n); this.enviar({ t: 'nombre', n }); },
  escanearRespuesta: () => escanear('respuesta'), unirme, propias, menu: () => menu()
};
if (!cli.id) mem(LS, 'im-id', cli.id = Red.clave(12));

/* ── conexión ── */
Red.juego('impostor');
let sala = null, red = null, intento = null, perdida = 0, codigo = '', final = false, fallos = 0, tR;
function usar(e) {
  cli.enlace = e; perdida = fallos = 0; let oido = false; e.alMensaje = m => { if (cli.enlace !== e) return; oido = true; recibir(m); };
  e.alCerrar = () => { if (cli.enlace !== e) return; cli.enlace = null; if (!final && !cli.host) { perdida = perdida || Date.now(); tR = setTimeout(reconectar, 700); senal(); } };
  (function hola() { if (oido || cli.enlace !== e) return; e.enviar({ t: 'hola', id: cli.id, n: cli.n }); setTimeout(hola, 1200); })();
}
function recibir(m) {
  if (m.t === 'sala') {
    if (velo.dataset.error && !final) cerrar(); m.hora = performance.now(); const antes = cli.S; cli.S = m; cli.yo = m.jug.find(j => j.id === m.yo) || {}; if (cli.yo.n && m.fase === 'sala' && cli.yo.n !== cli.n && document.activeElement?.id !== 'nombre') cli.n = cli.yo.n;
    if (!cli.host && m.modo === 'linea') cli.qr = { txt: location.href.split('#')[0] + '#' + m.cod, modo: 'linea' }; efectos(antes, m); pintar(antes); senal();
  } else if (m.t === 'ir') { if (Salto.seguir(m, cli.n)) final = true; } else if (m.t === 'fuera') { final = true; aviso('Abriste el juego en otra pestaña', 'Sigue jugando allá.', []); } else if (m.t === 'sacado') { final = true; aviso('Te sacaron de la sala', 'Pregúntale al anfitrión qué pasó.', [['Crear mi sala', nueva]]); }
}
function anfitrion(previo) {
  cli.host = true; codigo = previo ? previo.cod : Salto.codigoHost || Red.clave(6); sala = new Sala(codigo, { previo, memoria: json(LS, 'im-memoria') || {} });
  let t; const guardar = () => { clearTimeout(t); t = null; if (yendo || Salto.yendo) return; const d = sala.guardar(); mem(SS, 'im-sala', JSON.stringify(d)); mem(LS, 'im-memoria', JSON.stringify({ aj: d.aj, usadas: d.usadas })); };
  sala.alGuardar = () => { if (!t) t = setTimeout(guardar, 60); }; addEventListener('pagehide', () => { if (t) guardar(); });
  const [a, b] = Red.lazo(); sala.conectar(b, true); usar(a); red = Red.anfitrion(codigo, { alEnlace: e => sala.conectar(e), alQR(txt, modo) { cli.qr = { txt, modo }; sala.modo = modo; sala.cambio(); } });
  let u = performance.now(); setInterval(() => { const n = performance.now(), dt = Math.min(2, (n - u) / 1000); u = n; sala.tic(dt); }, 250);
}
function espera(t, x) { raiz.className = 'f-espera'; raiz.replaceChildren(h('div.centro', null, V.titulo(), x || h('div.giro'), h('p', { role: 'status' }, t))); }
function invitado(txt) {
  codigo = txt; const ir = () => { espera('Entrando a la sala…'); reconectar(); }; if (cli.n) return ir();
  const i = h('input.grande', { maxLength: 14, placeholder: 'Tu nombre', autocomplete: 'off', enterkeyhint: 'go', 'aria-label': 'Tu nombre' }), ok = () => { const n = i.value.trim(); if (!n) return i.focus(); cli.n = n; Salto.nombre.guardar(n); ir(); }; i.onkeydown = e => { if (e.key === 'Enter') ok(); };
  raiz.className = 'f-espera'; raiz.replaceChildren(h('div.centro', null, V.titulo(), h('p', null, '¿Cómo te dicen en la mesa?'), i, h('button.bt', { onclick: ok }, 'ENTRAR')));
}
function reconectar() {
  clearTimeout(tR); if (final || cli.enlace) return; if (intento) intento.cerrar(); const local = codigo.includes('!');
  if (local && perdida) return aviso('Se perdió la conexión', 'Pide al anfitrión su QR y escanéalo de nuevo.', [['ESCANEAR', () => escanear('sala')]]);
  intento = Red.entrar(codigo, {
    alEnlace: e => { cerrar(); usar(e); },
    alError: m => {
      intento = null; if (final || cli.enlace) return; if (perdida && Date.now() - perdida < 300000) { tR = setTimeout(reconectar, 1500); return; } if (!local && m === 'No se pudo conectar' && ++fallos < 4) return reconectar();
      if (Salto.paciente(codigo)) { tR = setTimeout(reconectar, 1200); return; }
      fallos = 0; aviso(m, 'Revisa que el anfitrión tenga el juego abierto y que los dos tengan internet.', [['REINTENTAR', () => { cerrar(); reconectar(); }], ['Crear mi sala', nueva]]);
    },
    alRespuesta: r => { const q = h('div.qr'); Red.dibujarQR(q, location.href.split('#')[0] + '#' + r); espera('Muéstrale este QR al anfitrión.', h('div.marcoqr', null, q)); }
  });
}
function nueva() { mem(SS, 'im-sala', null); irA(''); }
let yendo = false; function irA(c) { yendo = true; history.replaceState(null, '', location.pathname + location.search + (c ? '#' + c : '')); location.reload(); }
addEventListener('hashchange', () => location.reload()); document.addEventListener('visibilitychange', () => { if (document.hidden) { raiz.querySelectorAll('.abierta').forEach(c => c.classList.remove('abierta')); return; } despierto(); if (!cli.host && !cli.enlace && perdida) reconectar(); });
function senal() { let b = document.getElementById('senal'); const v = !cli.host && !cli.enlace && cli.S && !final; if (v && !b) document.body.append(h('div', { role: 'status' }, 'Sin señal. Reconectando…')), document.body.lastChild.id = 'senal'; else if (!v && b) b.remove(); }

/* ── pintado: se rehace la pantalla, pero sin cortar a quien está escribiendo o mirando su carta ── */
let pend = false, dedos = 0;
function pintar(antes) {
  const S = cli.S, misma = antes && antes.fase === S.fase && antes.partida === S.partida && antes.ronda === S.ronda, act = document.activeElement, esc = act && act.tagName === 'INPUT' && raiz.contains(act) ? act : null;
  if (misma && (dedos > 0 || raiz.querySelector('.carta.abierta'))) { pend = true; return; } // si no, se perdería el toque en curso pend = false;
  const y = scrollY, g = misma && esc ? { id: esc.id, v: esc.value, a: esc.selectionStart, b: esc.selectionEnd } : null;
  raiz.className = 'f-' + S.fase + (misma ? ' quieta' : ''); raiz.replaceChildren(h('button.menu', { 'aria-label': 'Menú', onclick: menu }, '☰'), ...V[S.fase](cli));
  if (g && g.id) { const e = document.getElementById(g.id); if (e) { e.value = g.v; e.focus({ preventScroll: true }); try { e.setSelectionRange(g.a, g.b); } catch (_) { } } } scrollTo(0, misma ? y : 0);
}
const suelta = () => { dedos = 0; setTimeout(() => { if (pend && !dedos && cli.S) pintar(cli.S); }, 60); }; addEventListener('pointerdown', () => { dedos = 1; }, { capture: true }); addEventListener('pointerup', suelta, { capture: true }); addEventListener('pointercancel', suelta, { capture: true });
let uS = -1; setInterval(() => { const S = cli.S, c = raiz.querySelector('.crono'); if (!S || !c || S.quedan === null) return; const q = Math.max(0, S.quedan - (performance.now() - S.hora) / 1000), t = Math.ceil(q); poner(c, reloj(q)); c.classList.toggle('poco', t <= 10); if (t !== uS && t <= 5 && t > 0 && S.fase !== 'conteo') Son.sonar('tic'); uS = t; }, 200);
function efectos(a, S) {
  if (!a || a.partida !== S.partida) { if (S.fase === 'reparto') { Son.sonar('reparto'); Son.vibrar(60); } return; }
  if (a.fase === S.fase) return;
  if (S.fase === 'charla' && S.empieza === cli.yo.id) { Son.sonar('turno'); Son.vibrar([80, 60, 80]); } else if (S.fase === 'voto') { Son.sonar('voto'); Son.vibrar(120); } else if (S.fase === 'conteo') { Son.sonar('tambor'); setTimeout(() => { if (cli.S.fase === 'conteo') { Son.sonar(S.res.imp && S.res.fuera !== cli.yo.id ? 'bien' : 'mal'); Son.vibrar([60, 40, 160]); } }, (1.2 + S.res.v.length * .28) * 1000); } else if (S.fase === 'final') Son.sonar(cli.yo.gano ? 'bien' : 'mal');
}

/* ── hojas ── */
function hoja(...x) { delete velo.dataset.error; const d = h('div.hoja', { role: 'dialog', 'aria-modal': 'true', tabIndex: -1 }, ...x); velo.replaceChildren(d); velo.hidden = false; d.focus(); } function cerrar() { velo.hidden = true; delete velo.dataset.error; } velo.onclick = e => { if (e.target === velo && cli.enlace) cerrar(); };
function aviso(t, p, b) { hoja(h('h2', null, t), h('p', null, p), b.map(([x, f], i) => h('button.bt' + (i ? '.linea' : ''), { onclick: f }, x))); velo.dataset.error = '1'; }
const REGLAS = ['Todos reciben la misma palabra, menos el impostor.', 'Por turnos, cada quien dice en voz alta una sola palabra relacionada. Muy obvia, y el impostor la descubre. Muy rara, y sospechan de ti.', 'Discuten y cada quien vota en su celular. Quien tenga más votos queda expulsado. Con empate no sale nadie.', 'Los inocentes ganan si sacan a todos los impostores. Los impostores ganan si llegan a ser tantos como los inocentes, o si en tres votaciones seguidas no sale nadie.', 'Cada inocente ganador suma 1 punto. Cada impostor ganador suma 3.'];
function menu() {
  const S = cli.S, b = [], q = h('div.qr'), s = h('button.bt.linea', { onclick() { Son.silenciar(!Son.estaMudo()); poner(s, Son.estaMudo() ? 'Activar sonido' : 'Silenciar'); } }, Son.estaMudo() ? 'Activar sonido' : 'Silenciar');
  if (S.fase !== 'sala' && cli.qr && cli.qr.modo === 'linea') { Red.dibujarQR(q, cli.qr.txt); b.push(h('div.marcoqr', null, q), h('p', null, 'Escanéalo para entrar o recuperar tu puesto.')); }
  b.push(h('details', null, h('summary', null, 'Cómo se juega'), h('ol', null, REGLAS.map(r => h('li', null, r)))), s);
  if (cli.host && S.fase !== 'sala') { b.push(h('details', null, h('summary', null, 'Sacar a alguien'), S.jug.filter(j => j.id !== cli.yo.id).map(j => h('button.bt.linea', { onclick() { cli.enviar({ t: 'sacar', id: j.id }); cerrar(); } }, j.n))), h('button.bt.linea', { onclick() { cli.enviar({ t: 'volver' }); cerrar(); } }, 'Terminar partida')); }
  if (cli.host && S.fase === 'sala') b.push(h('button.bt.linea', { onclick: nueva }, 'Crear sala nueva')); if (cli.host && S.modo === 'linea') b.push(...Salto.otros().map(j => h('button.bt.linea', { onclick() { Salto.nombre.guardar(cli.n); Salto.llevar(j.id, m => { for (const q of sala.jug.values()) if (q.enlace && !q.host) q.enlace.enviar(m); }); hoja(h('h2', null, j.nombre), h('p', null, 'Llevando a todos…')); } }, `Pasar todos a ${j.nombre}`)));
  b.push(h('button.bt.linea', { onclick: Salto.menu }, cli.host ? 'Cerrar sala e ir al menú' : 'Salir al menú')); hoja(...b, h('button.bt', { onclick: cerrar }, 'CERRAR'));
}
function propias() { const t = h('textarea', { rows: 7, placeholder: 'Una por línea o separadas con comas', value: (cli.S.propias || []).join('\n'), 'aria-label': 'Palabras propias' }); hoja(h('h2', null, 'Palabras propias'), h('p', null, 'Apodos, lugares y chistes de tu grupo. Tú también juegas: pon varias para no saber cuál toca.'), t, h('button.bt', { onclick() { cli.enviar({ t: 'ajuste', k: 'propias', v: t.value }); cerrar(); } }, 'GUARDAR'), h('button.bt.linea', { onclick: cerrar }, 'Cancelar')); }
function unirme() {
  const i = h('input.grande', { maxLength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, placeholder: 'CÓDIGO', 'aria-label': 'Código' }), e = h('p', { role: 'status' }), ir = () => { const r = Red.leer(i.value.trim()); if (r && r.tipo === 'sala') { mem(SS, 'im-sala', null); irA(r.txt); } else poner(e, 'Son 6 letras o números.'); }; i.onkeydown = v => { if (v.key === 'Enter') ir(); };
  hoja(h('h2', null, 'Unirme a otra sala'), h('button.bt', { onclick: () => escanear('sala') }, 'ESCANEAR QR'), i, e, h('button.bt.linea', { onclick: ir }, 'Entrar con código'), h('button.bt.linea', { onclick: cerrar }, 'Cancelar'));
}
async function aceptar(txt) { const u = cli.qr, ok = await red.aceptar(txt); if (ok && cli.qr === u) { cli.qr = null; sala.cambio(); } return ok; }
async function escanear(que) {
  const v = h('video', { playsInline: true, muted: true }), p = h('p', { role: 'status' }, 'Apunta al QR'); let parar = null, fin = false; hoja(h('h2', null, que === 'sala' ? 'Escanear sala' : 'Escanear respuesta'), v, p, h('button.bt.linea', { onclick() { fin = true; if (parar) parar(); cerrar(); } }, 'Cancelar'));
  try {
    parar = await Red.escanear(v, async txt => {
      if (fin || (que === 'sala' && Salto.deOtroJuego(txt))) return true; const r = Red.leer(txt);
      if (que === 'respuesta') { if (!r || r.tipo !== 'respuesta') { poner(p, 'Ese no es el QR de respuesta.'); return false; } if (await aceptar(r.txt)) { cerrar(); return true; } poner(p, 'Ese QR ya venció. Que escanee el tuyo de nuevo.'); return false; }
      if (!r || r.tipo === 'respuesta') { poner(p, 'Ese no es el QR de una sala.'); return false; } mem(SS, 'im-sala', null); irA(r.txt); return true;
    }); if (fin) parar();
  } catch (_) { poner(p, 'No hay permiso para usar la cámara.'); }
}
let cand = null; async function despierto() { try { if (navigator.wakeLock && (!cand || cand.released)) cand = await navigator.wakeLock.request('screen'); } catch (_) { } }
addEventListener('pointerdown', () => { Son.despertar(); despierto(); }, { capture: true }); addEventListener('pointerup', () => Son.despertar(), { capture: true }); addEventListener('contextmenu', e => { if (e.target.closest('.carta')) e.preventDefault(); });
addEventListener('beforeunload', e => { if (!Salto.yendo && cli.host && cli.S && !['sala', 'final'].includes(cli.S.fase)) e.preventDefault(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('../sw.js').catch(() => { });

const r = Red.leer(location.hash.slice(1)), previo = json(SS, 'im-sala');
if (r && r.tipo !== 'respuesta') invitado(r.txt); else { if (!cli.n) cli.n = 'Anfitrión'; anfitrion(!Salto.codigoHost && previo && Date.now() - previo.hora < 20 * 60000 ? previo : null); }
