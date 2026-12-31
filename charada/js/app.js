/* Charada: el celular va en la frente. Cabeza arriba = acertó, cabeza abajo = pasa. */
import { MAZOS } from './mazos.js';
import { postura, Gesto, FRENTE, SENSIBLE } from './gesto.js';
import { h, poner } from './ui.js';
import { sonar, vibrar, despertar } from './sonido.js';

const raiz = document.getElementById('app'), LS = window.localStorage, leer = (k, d) => { try { return JSON.parse(LS.getItem('ch-' + k)) ?? d; } catch (_) { return d; } }, guardar = (k, v) => { try { LS.setItem('ch-' + k, JSON.stringify(v)); } catch (_) { } };
const P = { aj: { mazos: ['actua', 'animales'], tiempo: 60, sens: 'normal', ...leer('aj', {}) }, eq: leer('eq', [{ n: 'Equipo 1', p: 0 }, { n: 'Equipo 2', p: 0 }]), turno: leer('turno', 0), usadas: leer('usadas', []) };
P.aj.mazos = P.aj.mazos.filter(k => Object.hasOwn(MAZOS, k)); if (P.turno >= P.eq.length) P.turno = 0;
const salvar = () => { guardar('aj', P.aj); guardar('eq', P.eq); guardar('turno', P.turno); guardar('usadas', P.usadas); };

/* ── sensor ── */
const sen = { hay: false, e: 0, lado: 0 }, gesto = new Gesto(); let R = null; // R = ronda en curso
addEventListener('deviceorientation', ev => {
  if (ev.beta === null || ev.gamma === null) return; const p = postura(ev.beta, ev.gamma), t = performance.now(); sen.hay = true; sen.e = p.e; sen.lado = p.lado; if (!R) return;
  if (R.fase === 'cuenta') R.muestras.push([t, p.e]); else if (R.fase === 'juego') { const g = gesto.leer(p.e, t); if (g) marcar(g); }
});
async function permiso() { const D = window.DeviceOrientationEvent; if (D && D.requestPermission) try { return await D.requestPermission() === 'granted'; } catch (_) { return false; } return !!D; }

/* ── inicio ── */
function inicio() {
  R = null; soltar(); const A = P.aj, uno = P.eq.length === 1, toca = P.eq[P.turno];
  const ops = (t, v, l, f) => h('div.aj', null, h('span', null, t), h('div.ops', { role: 'group', 'aria-label': t }, l.map(([x, n]) => h('button', { 'aria-pressed': x === v, onclick() { f(x); salvar(); inicio(); } }, n))));
  const y = scrollY, jugado = P.eq.some(e => e.p), max = Math.max(...P.eq.map(e => e.p));
  raiz.className = 'inicio'; raiz.replaceChildren(
    h('header', null, h('a', { href: '../', 'aria-label': 'Volver al menú' }, '←'), h('h1', null, 'CHARADA')),
    uno ? null : h('ul.equipos', null, P.eq.map((e, i) => h('li' + (i === P.turno ? '.toca' : ''), null, h('input', { value: e.n, maxLength: 14, 'aria-label': `Nombre del equipo ${i + 1}`, autocomplete: 'off', spellcheck: false, onchange() { e.n = this.value.trim().slice(0, 14) || `Equipo ${i + 1}`; salvar(); inicio(); }, onkeydown(k) { if (k.key === 'Enter') this.blur(); } }), h('b', { 'aria-label': e.p + ' puntos' }, String(e.p)), i === P.turno ? h('small', null, 'Le toca') : jugado && e.p === max ? h('small', null, 'Va ganando') : null))),
    h('div.mazos', { role: 'group', 'aria-label': 'Mazos' }, Object.entries(MAZOS).map(([k, m]) => h('button', { 'aria-pressed': A.mazos.includes(k), onclick() { A.mazos = A.mazos.includes(k) ? A.mazos.filter(x => x !== k) : [...A.mazos, k]; salvar(); inicio(); } }, m.n))),
    ops('Tiempo', A.tiempo, [[30, '30 s'], [60, '1 min'], [90, '1:30'], [120, '2 min']], v => { A.tiempo = v; }),
    ops('Equipos', P.eq.length, [[1, 'Sin equipos'], [2, '2'], [3, '3'], [4, '4']], v => { while (P.eq.length < v) P.eq.push({ n: `Equipo ${P.eq.length + 1}`, p: 0 }); P.eq.length = v; if (P.turno >= v) P.turno = 0; }),
    ops('Movimiento de cabeza', A.sens, [['suave', 'Corto'], ['normal', 'Normal'], ['firme', 'Amplio']], v => { A.sens = v; }),
    jugado ? h('button.linea', { onclick() { for (const e of P.eq) e.p = 0; P.turno = 0; salvar(); inicio(); } }, 'Empezar de cero') : null,
    h('footer', null, h('button.jugar', { disabled: !A.mazos.length, onclick: preparar }, !A.mazos.length ? 'ELIGE UN MAZO' : uno ? 'JUGAR' : 'JUEGA ' + toca.n.toUpperCase())));
  scrollTo(0, y);
}

/* ── ronda ── */
const lista = () => { const todas = [...new Set(P.aj.mazos.flatMap(k => MAZOS[k].l))], l = todas.filter(p => !P.usadas.includes(p)); if (l.length >= 25 || l.length === todas.length) return mezclar(l); const s = new Set(todas); P.usadas = P.usadas.filter(p => !s.has(p)); return mezclar(l).concat(mezclar(todas.filter(p => !l.includes(p)))); };
const mezclar = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
let bucle = 0, candado = null;
async function despierto() { try { if (navigator.wakeLock && (!candado || candado.released)) candado = await navigator.wakeLock.request('screen'); } catch (_) { } }
function soltar() { clearInterval(bucle); bucle = 0; if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); try { screen.orientation.unlock(); } catch (_) { } }

async function preparar() {
  despertar(); despierto(); const perm = permiso(); // el permiso y la pantalla completa deben pedirse en el mismo toque
  try { const f = document.documentElement.requestFullscreen; if (f && matchMedia('(pointer:coarse)').matches) f.call(document.documentElement, { navigationUI: 'hide' }).then(() => screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => { }); } catch (_) { }
  const ok = await perm; gesto.u = SENSIBLE[P.aj.sens];
  const grande = h('b'), chico = h('p', { role: 'status' }), reloj = h('i.reloj'), cont = h('i.cont'), giro = h('div.giro', null, reloj, cont, grande, chico), salir = h('button.salir', { 'aria-label': 'Salir' }, '×');
  salir.onclick = pausar; const pausa = h('div.pausa', { hidden: true }, h('b', null, '¿SALIR?'), h('div', null, h('button', { onclick: inicio }, 'SALIR'), h('button', { onclick: seguir }, 'SEGUIR'))); giro.append(pausa);
  raiz.className = 'ronda'; const manual = h('div.manual', { hidden: true }, h('button', { onclick: () => marcar('no') }, 'PASA ▼'), h('button', { onclick: () => marcar('si') }, 'ACERTÓ ▲')); raiz.replaceChildren(giro, salir, manual);
  R = { fase: 'listo', el: { giro, grande, chico, reloj, cont, manual, pausa }, lista: lista(), res: [], queda: P.aj.tiempo * 1000, lado: 0, desde: null, muestras: [], t: performance.now(), h0: performance.now(), sin: !ok, eq: P.turno, base: P.eq[P.turno].p, seg: 99 };
  scrollTo(0, 0); clearInterval(bucle); bucle = setInterval(tic, 40); tic();
}
/* Si el giro automático está bloqueado, el contenido se voltea por su cuenta para que el aliado lo lea derecho. */
function girar() { const w = innerWidth, a = innerHeight, r = w < a && R.lado ? 90 * R.lado : 0, g = R.el.giro.style, k = [w, a, r].join(); if (k === R.k) return; R.k = k; g.width = (r ? a : w) + 'px'; g.height = (r ? w : a) + 'px'; g.transform = `translate(-50%,-50%) rotate(${r}deg)`; if (R.txt) escribir(R.txt); }
function escribir(t) { // la letra más grande que entre
  const { grande, giro } = R.el, w = parseFloat(giro.style.width) * .9, a = parseFloat(giro.style.height) * .62; R.txt = t; poner(grande, t); let f = Math.min(a, 330); const cabe = () => { grande.style.fontSize = f + 'px'; return grande.scrollWidth <= w + 1 && grande.offsetHeight <= a; }; grande.style.maxWidth = w + 'px'; while (!cabe() && f > 18) f *= .93;
}
const color = c => { if (R.color !== c) { R.color = c; raiz.className = 'ronda ' + c; } };
function tic() {
  if (!R) return; const t = performance.now(), dt = Math.min(300, t - R.t), { chico, reloj, cont, manual } = R.el; R.t = t;
  if (!sen.hay && !R.sin && t - R.h0 > 1800) R.sin = true; if (sen.hay && R.sin && R.fase === 'listo') R.sin = false;
  const puesto = R.sin || (sen.lado !== 0 && Math.abs(sen.e) < FRENTE);
  if (R.fase === 'pausa') { R.lado = sen.lado; girar(); return; }
  if (R.fase === 'listo') {
    if (sen.lado) R.lado = sen.lado; girar(); color('listo');
    if (R.sin) { escribir('LISTOS'); poner(chico, 'Este equipo no detecta movimiento. Usa los botones o las flechas ▲ ▼.'); manual.hidden = false; if (t - R.h0 > 4300) contar(t); }
    else { escribir('A LA FRENTE'); poner(chico, sen.lado ? 'Pantalla hacia tu aliado. Quieto un segundo…' : 'Ponte el celular echado, con la pantalla hacia tu aliado.'); if (!puesto) R.desde = null; else if (R.desde === null) R.desde = t; else if (t - R.desde > 900) contar(t); }
  } else if (R.fase === 'cuenta') {
    girar(); if (!puesto) { R.fase = 'listo'; R.desde = null; R.h0 = t; return; } const q = Math.ceil((R.hasta - t) / 1000);
    if (q > 0) { if (q !== R.q) { R.q = q; sonar('cuenta'); escribir(String(q)); } } else { const m = R.muestras.filter(x => t - x[0] < 700).map(x => x[1]).sort((a, b) => a - b); gesto.calibrar(m.length ? m[m.length >> 1] : 0); gesto.armado = true; R.fase = 'juego'; sonar('ya'); vibrar(120); siguiente(); }
  } else if (R.fase === 'juego') {
    girar(); R.queda -= dt; const s = Math.max(0, Math.ceil(R.queda / 1000)); poner(reloj, s); poner(cont, R.res.filter(r => r.ok).length); raiz.classList.toggle('poco', s <= 5 && !R.marca); if (s !== R.seg) { R.seg = s; if (s <= 5 && s > 0) sonar('tic'); }
    if (R.queda <= 0) return terminar();
    if (R.marca) { const d = t - R.marca; if (d > 650 && (R.sin || gesto.armado)) siguiente(); else if (d > 1900) poner(chico, 'Cabeza al centro'); }
  }
}
function contar(t) { R.fase = 'cuenta'; R.hasta = t + 3000; R.q = 0; R.muestras = []; poner(R.el.chico, ''); color('listo'); }
function siguiente() { R.marca = 0; if (!R.lista.length) { P.usadas = []; R.lista = lista(); } R.pal = R.lista.shift(); P.usadas.push(R.pal); color('palabra'); poner(R.el.chico, ''); escribir(R.pal); }
function marcar(g) { // aquí llega cada gesto
  if (!R || R.fase !== 'juego' || R.marca) return; const ok = g === 'si'; R.res.push({ p: R.pal, ok }); R.pal = null; R.marca = performance.now(); sonar(g); vibrar(ok ? 90 : [40, 50, 40]); color(g); escribir(ok ? '¡BIEN!' : 'PASA'); poner(R.el.chico, R.res.at(-1).p); poner(R.el.cont, R.res.filter(r => r.ok).length);
}
function terminar() { if (R.pal) R.res.push({ p: R.pal, ok: false, aire: true }); R.fase = 'fin'; clearInterval(bucle); sonar('fin'); vibrar([200, 100, 200, 100, 300]); color('fin'); poner(R.el.chico, ''); escribir('¡TIEMPO!'); const r = R; setTimeout(() => { if (R === r) resumen(); }, 1900); }
/* la X pausa el tiempo; salir cancela la ronda sin sumar puntos, seguir la retoma desde la frente */
function pausar() { if (!R || R.fase === 'fin' || R.fase === 'pausa') return; devolver(); R.fase = 'pausa'; R.el.pausa.hidden = false; color('listo'); }
function devolver() { if (R.pal) { R.lista.unshift(R.pal); R.pal = null; } R.marca = 0; }
function seguir() { if (!R) return; despertar(); R.el.pausa.hidden = true; devolver(); R.fase = 'listo'; R.desde = null; R.h0 = R.t = performance.now(); }

/* ── resultado ── */
function resumen() {
  soltar(); R.fase = 'resumen'; const r = R, e = P.eq[r.eq], uno = P.eq.length === 1, bien = r.res.filter(x => x.ok).length, no = r.res.length - bien, sig = (r.eq + 1) % P.eq.length; if (!uno) e.p = r.base + bien; P.turno = sig; salvar(); const y = raiz.className === 'resumen' ? scrollY : 0;
  raiz.className = 'resumen'; raiz.replaceChildren(h('p.quien', null, uno ? 'Resultado' : e.n), h('div.dos', null, h('div.bien', null, h('b', null, String(bien)), h('span', null, bien === 1 ? 'acertada' : 'acertadas')), h('div.mal', null, h('b', null, String(no)), h('span', null, no === 1 ? 'no salió' : 'no salieron'))),
    h('ul.salieron', null, r.res.map(x => h('li', null, h('button' + (x.ok ? '.ok' : ''), { 'aria-pressed': x.ok, onclick() { x.ok = !x.ok; resumen(); } }, h('i', { 'aria-hidden': 'true' }, x.ok ? '▲' : '▼'), h('b', null, x.p), x.aire && !x.ok ? h('small', null, 'sin tiempo') : null)))), r.res.length ? h('p.nota', null, 'Toca una palabra para corregirla.') : null,
    uno ? null : h('ol.tabla', { 'aria-label': 'Puntos' }, P.eq.slice().sort((a, b) => b.p - a.p).map(q => h('li', null, h('span', null, q.n), h('b', null, String(q.p))))),
    h('footer', null, h('button.linea', { onclick: inicio }, 'Mazos'), h('button.jugar', { onclick: preparar }, uno ? 'OTRA' : 'JUEGA ' + P.eq[sig].n.toUpperCase()))); scrollTo(0, y);
}
addEventListener('keydown', e => { if (!R || R.fase !== 'juego') return; if (e.key === 'ArrowUp') marcar('si'); else if (e.key === 'ArrowDown') marcar('no'); });
addEventListener('contextmenu', e => { if (R) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden || !R) return; despierto(); if (R.fase === 'juego' || R.fase === 'cuenta') seguir(); }); // una llamada no roba tiempo: se retoma desde la frente
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('../sw.js').catch(() => { });
document.fonts.load('40px Negra').catch(() => { }).then(inicio);
