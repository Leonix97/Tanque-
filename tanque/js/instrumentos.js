/* Lo que hay dentro del tanque: ópticas con su silueta, relojes, palancas, cerrojo y llave. */
import { B } from './config.js';
import { ANCHO } from './mapas.js';
import { MUNDO } from './motor.js';
import { h, clase } from './ui.js';
import { vibrar } from './sonido.js';

const TAU = Math.PI * 2, C = B.casilla;
export const METROS = 2; // una unidad del juego = 2 m en los instrumentos
export function lienzo(caja, cl = '') { // canvas 2D que siempre llena su caja
  const cv = document.createElement('canvas'), o = { cv, cx: cv.getContext('2d'), w: 1, h: 1, v: 0 }; cv.className = cl; caja.append(cv);
  const medir = () => { const r = caja.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); o.w = Math.max(1, r.width); o.h = Math.max(1, r.height); cv.width = Math.round(o.w * k); cv.height = Math.round(o.h * k); o.k = k; o.v++; };
  const ob = new ResizeObserver(medir); ob.observe(caja); medir();
  o.limpiar = () => { o.cx.setTransform(o.k, 0, 0, o.k, 0, 0); o.cx.globalAlpha = 1; o.cx.globalCompositeOperation = 'source-over'; o.cx.clearRect(0, 0, o.w, o.h); };
  o.quitar = () => ob.disconnect(); return o;
}
export function svg(t, cl = '') { const d = document.createElement('div'); d.className = 'svg ' + cl; d.innerHTML = t; return d; } // solo para dibujos fijos, nunca con texto de jugadores

/* ── telémetro: qué tan lejos está lo que hay en el centro ── */
export function distancia(mapa, x, y, a, en, tope = 700) {
  const c = Math.cos(a), s = Math.sin(a);
  for (let d = 18; d < tope; d += 4) { const px = x + c * d, py = y + s * d; if (px < 0 || py < 0 || px >= MUNDO.W || py >= MUNDO.H) return d; const q = mapa[(py / C | 0) * ANCHO + (px / C | 0)]; if (q === '#' || q === 'b') return d; for (const e of en) if (Math.hypot(e[1] - px, e[2] - py) < 15) return d; }
  return tope;
}

/* ── vidrios: se pintan una vez y se rehacen solo si cambia el tamaño o se rajan más ── */
function goma(x, w, hh) { const g = x.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#26241f'); g.addColorStop(.5, '#121110'); g.addColorStop(1, '#1e1c18'); x.fillStyle = g; x.fillRect(0, 0, w, hh); let s = 5; for (let i = 0; i < w * hh / 90; i++) { s = s * 16807 % 2147483647; const px = s % w; s = s * 16807 % 2147483647; x.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.22)'; x.fillRect(px, s % hh, 1.5, 1.5); } }
function rajar(x, cx, cy, R, n) {
  let s = 91; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < n; k++) { const px = cx + (r() - .5) * R * 1.5, py = cy + (r() - .5) * R * .8; for (let i = 0; i < 9; i++) { let a = r() * TAU, qx = px, qy = py; x.beginPath(); x.moveTo(qx, qy); for (let j = 0; j < 6; j++) { a += (r() - .5) * .7; const l = R * (.06 + r() * .14); qx += Math.cos(a) * l; qy += Math.sin(a) * l; x.lineTo(qx, qy); } x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.3; x.stroke(); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = .6; x.stroke(); } x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); }
}
export const rajas = hp => hp > 70 ? 0 : hp > 45 ? 1 : hp > 25 ? 2 : 4;
const bloque = (x, [a, b, w, q], r = 12, inc = .035) => { const i = w * inc; x.beginPath(); x.moveTo(a + i + r, b); x.lineTo(a + w - i - r, b); x.quadraticCurveTo(a + w - i, b, a + w - i * .8, b + r); x.lineTo(a + w, b + q - r); x.quadraticCurveTo(a + w, b + q, a + w - r, b + q); x.lineTo(a + r, b + q); x.quadraticCurveTo(a, b + q, a, b + q - r); x.lineTo(a + i * .8, b + r); x.quadraticCurveTo(a + i, b, a + i + r, b); x.closePath(); };
export function tornillo(x, px, py, r = 5) { const g = x.createRadialGradient(px - r * .4, py - r * .4, 0, px, py, r); g.addColorStop(0, '#a9a497'); g.addColorStop(1, '#3a3731'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.strokeStyle = '#14120f'; x.lineWidth = r * .32; x.beginPath(); x.moveTo(px - r * .6, py - r * .4); x.lineTo(px + r * .6, py + r * .4); x.stroke(); }
export function placa(x, t, px, py, tam) { x.font = `${tam}px Estencil`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(t).width + tam; x.fillStyle = '#0c0b0a'; x.fillRect(px - w / 2 - 1.5, py - tam * .72 - 1.5, w + 3, tam * 1.44 + 3); x.fillStyle = '#d9d2bd'; x.fillRect(px - w / 2, py - tam * .72, w, tam * 1.44); x.fillStyle = '#15120e'; x.fillText(t, px, py + tam * .06); }

export function ventanas(w, h) { const a = Math.round(h * .6), m = 14, s = w * .325; return { centro: [m, 12, w - m * 2, a - 22], izq: [m, a + 14, s - 8, h - a - 28], der: [w - m - s + 8, a + 14, s - 8, h - a - 28], reloj: [s + 12, a + 2, w - s * 2 - 24, h - a - 4] }; }
export function periscopio(L, v, claves, hp) {
  const { cx: x, w, h: hh } = L; L.limpiar(); goma(x, w, hh); const vs = [v.centro, v.izq, v.der];
  for (const q of vs) { bloque(x, [q[0] - 7, q[1] - 7, q[2] + 14, q[3] + 14], 17); const g = x.createLinearGradient(0, q[1] - 7, 0, q[1] + q[3] + 7); g.addColorStop(0, '#5c5951'); g.addColorStop(.12, '#2c2a26'); g.addColorStop(.9, '#1a1815'); g.addColorStop(1, '#6a665c'); x.fillStyle = g; x.fill(); x.strokeStyle = '#000'; x.lineWidth = 1.5; x.stroke(); }
  x.globalCompositeOperation = 'destination-out'; for (const q of vs) { bloque(x, q); x.fillStyle = '#000'; x.fill(); } x.globalCompositeOperation = 'source-over';
  vs.forEach((q, i) => {
    x.save(); bloque(x, q); x.clip(); x.fillStyle = 'rgba(96,140,112,.13)'; x.fillRect(...q);
    const [a, b, qw, qh] = q; for (const [g, f] of [[x.createLinearGradient(a, 0, a + 26, 0), 0], [x.createLinearGradient(a + qw, 0, a + qw - 26, 0), 0], [x.createLinearGradient(0, b, 0, b + 24), 0], [x.createLinearGradient(0, b + qh, 0, b + qh - 18), 0]]) { void f; g.addColorStop(0, 'rgba(0,0,0,.72)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(...q); }
    x.fillStyle = 'rgba(235,255,240,.07)'; x.beginPath(); x.moveTo(a + qw * .12, b); x.lineTo(a + qw * .3, b); x.lineTo(a + qw * .14, b + qh); x.lineTo(a - qw * .04, b + qh); x.fill(); x.fillRect(a, b + qh * .06, qw, 2);
    if (!i || hp <= 45) rajar(x, a + qw / 2, b + qh / 2, i ? qh * .8 : qh, i ? 1 : rajas(hp)); x.restore(); bloque(x, q); x.strokeStyle = 'rgba(0,0,0,.9)'; x.lineWidth = 3; x.stroke();
  });
  const n = claves.length, l = n > 8 ? [0, 10, 2] : [0, 7, 1], t = n > 8 ? 15 : 12; vs.forEach((q, i) => placa(x, claves[l[i]], q[0] + q[2] / 2, i ? hh - 8 : q[1] - 1, t));
  for (const [a, b] of [[8, 8], [w - 8, 8], [8, hh * .6 + 1], [w - 8, hh * .6 + 1]]) tornillo(x, a, b, 5);
}
/* tubo óptico: todo negro menos el círculo (o los dos círculos de unos binoculares) */
export function ocular(L, circ, R, hp, tinte) {
  const { cx: x, w, h: hh } = L; L.limpiar(); goma(x, w, hh);
  const sil = m => { x.beginPath(); for (const c of circ) { x.moveTo(c[0] + R + m, c[1]); x.arc(c[0], c[1], R + m, 0, TAU); } };
  for (const [m, c] of [[13, '#3d3a34'], [10, '#100f0d'], [5, '#2a2824'], [2, '#000']]) { sil(m); x.fillStyle = c; x.fill(); }
  x.globalCompositeOperation = 'destination-out'; sil(0); x.fillStyle = '#000'; x.fill(); x.globalCompositeOperation = 'source-over'; x.save(); sil(0); x.clip(); x.fillStyle = tinte; x.fillRect(0, 0, w, hh);
  if (circ.length === 1) { const [a, b] = circ[0], g = x.createRadialGradient(a, b, R * .72, a, b, R); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.92)'); x.fillStyle = g; x.fillRect(0, 0, w, hh); }
  else { x.shadowColor = '#000'; x.shadowBlur = R * .32; x.lineWidth = 8; x.lineJoin = 'round'; x.strokeStyle = '#000'; x.beginPath(); const [a, b] = circ, e = Math.acos(Math.min(1, (b[0] - a[0]) / 2 / R)); x.arc(a[0], a[1], R + 4, e, TAU - e); x.arc(b[0], b[1], R + 4, Math.PI + e, Math.PI - e + TAU); x.closePath(); for (let i = 0; i < 3; i++) x.stroke(); x.shadowBlur = 0; }
  rajar(x, circ[0][0], circ[0][1], R, Math.min(2, rajas(hp))); x.restore();
}
export function reticulo(x, cx, cy, R, zoom) { // hilos con milésimas, como en una mira de carro
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip(); x.strokeStyle = 'rgba(12,10,8,.92)'; x.fillStyle = 'rgba(12,10,8,.92)'; x.lineWidth = 1.6;
  const p = R / 9 * (zoom > 1 ? 1.35 : 1); x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx - p * .8, cy); x.moveTo(cx + p * .8, cy); x.lineTo(cx + R, cy); x.moveTo(cx, cy + p * .8); x.lineTo(cx, cy + R * .8);
  for (let i = 1; i < 8; i++) { const q = i % 2 ? 5 : 10; for (const s of [-1, 1]) { x.moveTo(cx + s * i * p, cy - q); x.lineTo(cx + s * i * p, cy + (i % 2 ? 0 : q)); } if (i < 7) { x.moveTo(cx - (i % 2 ? 5 : 11), cy + i * p); x.lineTo(cx + (i % 2 ? 5 : 11), cy + i * p); } } x.stroke();
  x.font = '600 11px Condensada'; x.textAlign = 'left'; x.textBaseline = 'middle'; for (const i of [2, 4, 6]) x.fillText(String(i * 2), cx + 15, cy + i * p);
  x.lineWidth = 2.4; x.strokeStyle = '#d3210f'; x.beginPath(); x.moveTo(cx - p * .5, cy + p * .55); x.lineTo(cx, cy); x.lineTo(cx + p * .5, cy + p * .55); x.stroke(); x.restore();
}

/* ── relojes ── */
export function esfera(x, cx, cy, r) { // caja redonda de acero con vidrio
  const g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, '#b5b0a2'); g.addColorStop(.5, '#5a564c'); g.addColorStop(1, '#24221d'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
  const f = x.createRadialGradient(cx, cy - r * .3, 0, cx, cy, r); f.addColorStop(0, '#26241f'); f.addColorStop(1, '#0b0a09'); x.fillStyle = f; x.beginPath(); x.arc(cx, cy, r * .9, 0, TAU); x.fill();
}
export function brillo(x, cx, cy, r) { const g = x.createLinearGradient(cx - r, cy - r, cx + r * .4, cy + r * .4); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r * .9, 0, TAU); x.fill(); }
/* alarma de ruido: un foquito por dirección y el velocímetro al centro */
export function alarma(x, w, hh, claves, viva, vel, t) {
  const r = Math.min(w, hh) / 2 - 1, cx = w / 2, cy = hh / 2, n = claves.length; esfera(x, cx, cy, r); x.textAlign = 'center'; x.textBaseline = 'middle';
  claves.forEach((c, i) => { const a = -Math.PI / 2 + i / n * TAU, on = i === viva && t % 420 < 290, px = cx + Math.cos(a) * r * .74, py = cy + Math.sin(a) * r * .74; if (on) { x.shadowColor = '#ff3a1c'; x.shadowBlur = 12; } x.fillStyle = on ? '#ff4a28' : '#4b1a12'; x.beginPath(); x.arc(px, py, r * .115, 0, TAU); x.fill(); x.shadowBlur = 0; x.fillStyle = '#e9e2cd'; x.font = `${Math.max(8, r * (n > 8 ? .17 : .15))}px Estencil`; x.fillText(n > 8 ? c : c.slice(0, 3), cx + Math.cos(a) * r * .51, cy + Math.sin(a) * r * .51); });
  x.fillStyle = '#e9e2cd'; x.font = `${r * .36}px Estencil`; x.fillText(String(Math.round(vel)), cx, cy - r * .03); x.font = `600 ${Math.max(8, r * .17)}px Condensada`; x.fillText('km/h', cx, cy + r * .22); brillo(x, cx, cy, r);
}
/* indicador de torreta: casco grabado fijo y aguja que apunta adonde mira el cañón */
export function azimut(x, w, hh, to, claves) {
  const r = Math.min(w, hh) / 2 - 1, cx = w / 2, cy = hh / 2, n = claves.length; esfera(x, cx, cy, r); x.strokeStyle = '#7d786a'; x.lineWidth = 1.5; x.strokeRect(cx - r * .2, cy - r * .3, r * .4, r * .6); x.beginPath(); x.moveTo(cx - r * .2, cy - r * .3); x.lineTo(cx, cy - r * .42); x.lineTo(cx + r * .2, cy - r * .3); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; claves.forEach((c, i) => { const a = -Math.PI / 2 + i / n * TAU; x.fillStyle = i % (n > 8 ? 3 : 2) ? '#a39d8b' : '#fff8e7'; x.font = `${Math.max(8, r * (n > 8 ? .21 : .16))}px Estencil`; x.fillText(n > 8 ? c : c.slice(0, 3), cx + Math.cos(a) * r * .73, cy + Math.sin(a) * r * .73); });
  x.save(); x.translate(cx, cy); x.rotate(to); x.fillStyle = '#ff5a2a'; x.beginPath(); x.moveTo(-3, r * .16); x.lineTo(-2, -r * .56); x.lineTo(0, -r * .64); x.lineTo(2, -r * .56); x.lineTo(3, r * .16); x.fill(); x.fillStyle = '#c9c3b1'; x.beginPath(); x.arc(0, 0, r * .1, 0, TAU); x.fill(); x.restore(); brillo(x, cx, cy, r);
}
export function aguja(titulo, zona = null) { // manómetro o termómetro en SVG; fijar(0..1)
  const pt = (f, r) => { const a = (-210 + f * 240) * Math.PI / 180; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; }; let m = ''; for (let i = 0; i <= 10; i++) { const [a, b] = pt(i / 10, 40), [c, d] = pt(i / 10, i % 5 ? 35 : 31); m += `M${a} ${b}L${c} ${d}`; }
  const arco = zona ? `<path d="M${pt(zona[0], 37)} A37 37 0 0 1 ${pt(zona[1], 37)}" fill="none" stroke="${zona[2]}" stroke-width="6"/>` : '';
  const e = svg(`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="url(#gAcero)"/><circle cx="50" cy="50" r="43.5" fill="#100f0d"/>${arco}<path d="${m}" stroke="#efe8d3" stroke-width="1.6"/><text x="50" y="76" text-anchor="middle" font-family="Estencil" font-size="10" fill="#efe8d3">${titulo}</text><g class="ag"><path d="M47.5 58 49 16h2l1.5 42z" fill="#ff5a2a"/></g><circle cx="50" cy="50" r="6" fill="url(#gAcero)"/><path d="M16 34A38 38 0 0 1 66 11 60 60 0 0 0 16 34" fill="#fff" opacity=".13"/></svg>`, 'aguja'), g = e.querySelector('.ag');
  e.fijar = f => { g.style.transform = `rotate(${-120 + Math.max(0, Math.min(1, f)) * 240}deg)`; }; e.fijar(0); return e;
}
/* degradados de metal que usan todos los dibujos SVG */
export function metales() { // y el grano de la pintura
  const c = document.createElement('canvas'), n = c.width = c.height = 160, x = c.getContext('2d'); for (let i = 0; i < 2600; i++) { x.fillStyle = i % 2 ? `rgba(0,0,0,${Math.random() * .13})` : `rgba(255,255,255,${Math.random() * .11})`; x.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 1.6, 1 + Math.random() * 1.6); } for (let i = 0; i < 5; i++) { x.strokeStyle = `rgba(40,34,26,${.12 + Math.random() * .2})`; x.beginPath(); const a = Math.random() * n, b = Math.random() * n; x.moveTo(a, b); x.lineTo(a + Math.random() * 30 - 15, b + Math.random() * 12 - 6); x.stroke(); }
  document.documentElement.style.setProperty('--grano', `url(${c.toDataURL()})`); return svg('<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="gAcero" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9c4b6"/><stop offset=".45" stop-color="#77736a"/><stop offset="1" stop-color="#2c2a25"/></linearGradient><linearGradient id="gVara" x1="0" x2="1"><stop offset="0" stop-color="#35322c"/><stop offset=".35" stop-color="#d8d3c4"/><stop offset=".6" stop-color="#8f8a7e"/><stop offset="1" stop-color="#25231f"/></linearGradient><linearGradient id="gPlancha" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a574e"/><stop offset="1" stop-color="#34322c"/></linearGradient><linearGradient id="gLaton" x1="0" x2="1"><stop offset="0" stop-color="#6b4712"/><stop offset=".3" stop-color="#f0cf7a"/><stop offset=".6" stop-color="#b98630"/><stop offset="1" stop-color="#543608"/></linearGradient><radialGradient id="gBase" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#f6dc94"/><stop offset=".6" stop-color="#b98630"/><stop offset="1" stop-color="#5f3f0c"/></radialGradient><radialGradient id="gBola" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#8d8a84"/><stop offset=".3" stop-color="#2c2a27"/><stop offset="1" stop-color="#050505"/></radialGradient><radialGradient id="gRoja" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#ff9a80"/><stop offset=".35" stop-color="#d8321f"/><stop offset="1" stop-color="#5a0f06"/></radialGradient><radialGradient id="gAnima" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000"/><stop offset=".7" stop-color="#0c0b0a"/><stop offset="1" stop-color="#4c483f"/></radialGradient></defs></svg>', 'metales'); }

/* ── mandos que se arrastran ── */
const agarrar = (el, { al, mover, fin }) => { let dedo = null; el.onpointerdown = ev => { ev.preventDefault(); if (dedo !== null) return; dedo = ev.pointerId; try { el.setPointerCapture(dedo); } catch (_) { } vibrar(8); el.classList.add('on'); if (al) al(ev); if (mover) mover(ev); }; el.onpointermove = ev => { if (ev.pointerId === dedo && mover) mover(ev); }; el.onpointerup = el.onpointercancel = el.onlostpointercapture = ev => { if (ev.pointerId === dedo) { dedo = null; el.classList.remove('on'); if (fin) fin(ev); } }; };

export function timon(nombre, alMover) { // palanca de oruga: adelante, atrás y vuelve sola
  const d = svg('<svg viewBox="0 0 120 200"><rect x="14" y="4" width="92" height="192" rx="9" fill="url(#gPlancha)" stroke="#12110f" stroke-width="2"/><rect x="50" y="22" width="20" height="156" rx="10" fill="#070706" stroke="#8a867a" stroke-width="1.5"/><g fill="url(#gAcero)"><circle cx="25" cy="15" r="5"/><circle cx="95" cy="15" r="5"/><circle cx="25" cy="185" r="5"/><circle cx="95" cy="185" r="5"/></g><g font-family="Estencil" font-size="11" fill="#e9e2cd" text-anchor="middle"><text x="32" y="42">AV</text><text x="32" y="166">RE</text></g><path d="M78 34h12M78 67h8M78 100h14M78 133h8M78 166h12" stroke="#e9e2cd" stroke-width="2"/><ellipse class="base" cx="60" cy="112" rx="19" ry="13" fill="#191816" stroke="#000"/><path class="vara" stroke="url(#gVara)" stroke-width="13" stroke-linecap="round"/><path class="vara2" stroke="#cfcabb" stroke-width="3" stroke-linecap="round" opacity=".7"/><g class="puno"><ellipse cx="4" cy="12" rx="27" ry="22" fill="#000" opacity=".35"/><rect x="-25" y="-21" width="50" height="42" rx="19" fill="url(#gBola)" stroke="#000"/><path d="M-15 -9h30M-17 -1h34M-15 7h30" stroke="#000" stroke-width="2.4" opacity=".7"/><path d="M-13 -15q13 -5 24 0" stroke="#fff" stroke-width="2.5" opacity=".4" fill="none"/></g></svg>', 'dib'), el = h('div.mando.timon', { role: 'slider', 'aria-label': nombre, 'aria-valuenow': 0 }, d, h('b.falla', null, 'ROTA'));
  const pu = d.querySelector('.puno'), va = d.querySelector('.vara'), v2 = d.querySelector('.vara2');
  const poner = v => { const y = 100 - v * 60, e = 1 - v * .14; pu.setAttribute('transform', `translate(60 ${y}) scale(${e})`); va.setAttribute('d', `M60 112L60.1 ${y}`); v2.setAttribute('d', `M56 110L56.1 ${y}`); el.setAttribute('aria-valuenow', v.toFixed(1)); alMover(v); };
  agarrar(el, { mover(ev) { const r = el.getBoundingClientRect(), v = Math.max(-1, Math.min(1, -(ev.clientY - r.top - r.height / 2) / (r.height * .32))); poner(Math.abs(v) < .12 ? 0 : v); }, fin() { poner(0); } }); poner(0); return el;
}
export function manubrio(nombre, alMover) { // mandos de torreta: se ladea hacia donde quieres girar
  const d = svg('<svg viewBox="0 0 200 170"><rect x="4" y="4" width="192" height="162" rx="9" fill="url(#gPlancha)" stroke="#12110f" stroke-width="2"/><g fill="url(#gAcero)"><circle cx="15" cy="15" r="5"/><circle cx="185" cy="15" r="5"/><circle cx="15" cy="155" r="5"/><circle cx="185" cy="155" r="5"/></g><path d="M38 34A92 92 0 0 1 162 34" fill="none" stroke="#e9e2cd" stroke-width="2"/><path d="M34 24 30 40 46 38zM166 24l4 16-16-2z" fill="#e9e2cd"/><circle cx="100" cy="98" r="36" fill="#1a1916" stroke="#000" stroke-width="2"/><g class="giro"><path d="M46 98h108" stroke="url(#gPlancha)" stroke-width="24" stroke-linecap="round"/><path d="M46 91h108" stroke="#a9a497" stroke-width="3" opacity=".6"/><g stroke="#000"><rect x="27" y="52" width="30" height="86" rx="14" fill="url(#gBola)"/><rect x="143" y="52" width="30" height="86" rx="14" fill="url(#gBola)"/></g><path d="M33 74h18M33 84h18M33 94h18M33 104h18M33 114h18M149 74h18M149 84h18M149 94h18M149 104h18M149 114h18" stroke="#000" stroke-width="3"/><circle cx="42" cy="58" r="6" fill="url(#gRoja)"/><circle cx="158" cy="58" r="6" fill="url(#gRoja)"/><circle cx="100" cy="98" r="21" fill="url(#gAcero)" stroke="#000"/><path d="M88 98h24" stroke="#1a1916" stroke-width="4"/></g></svg>', 'dib'), el = h('div.mando.manubrio', { role: 'slider', 'aria-label': nombre, 'aria-valuenow': 0 }, d, h('b.falla', null, 'ROTA')), g = d.querySelector('.giro'); let x0 = 0;
  const poner = v => { g.setAttribute('transform', `rotate(${v * 34} 100 98)`); el.setAttribute('aria-valuenow', v.toFixed(1)); alMover(v); };
  agarrar(el, { al(ev) { x0 = ev.clientX; }, mover(ev) { const r = el.getBoundingClientRect(), v = Math.max(-1, Math.min(1, (ev.clientX - x0) / Math.min(90, r.width * .42))); poner(Math.abs(v) < .06 ? 0 : v); }, fin() { poner(0); } }); poner(0); return el; // se agarra donde sea: cuenta cuánto se arrastra
}
/* palanca de recorrido completo. quiere() dice hasta dónde puede ir (0 arriba, 1 abajo); alLlegar(extremo) avisa al tope */
export function corredera(nombre, dibujo, { quiere, alMover, alLlegar }) {
  const el = h('div.mando.corredera', { role: 'button', 'aria-label': nombre, tabIndex: 0 }, dibujo); let p = 0, en = 0, y0 = 0, p0 = 0, tomada = false, dado = false;
  const pon = v => { p = v; alMover(p); };
  agarrar(el, { al(ev) { y0 = ev.clientY; p0 = p; tomada = true; dado = false; }, mover(ev) { if (dado) return; const r = el.getBoundingClientRect(), q = quiere(); let v = Math.max(0, Math.min(1, p0 + (ev.clientY - y0) / (r.height * .55))); if (q === null || q === en) v = en + (v - en) * .08; pon(v); if (q !== null && q !== en && Math.abs(v - q) < .1) { dado = true; en = q; pon(q); vibrar(30); alLlegar(q); } }, fin() { tomada = false; } });
  el.onkeydown = ev => { const q = quiere(); if ((ev.key === 'Enter' || ev.key === ' ') && q !== null && q !== en) { en = q; alLlegar(q); } };
  el.paso = (dt, real) => { if (real !== undefined && !tomada) en = real; if (!tomada || dado) { const d = en - p; if (Math.abs(d) > .002) pon(p + d * Math.min(1, dt * 14)); } }; el.soltar = v => { en = v; dado = false; tomada = false; }; pon(0); return el;
}
export function llave(alDiente) { // tuerca: se gira la llave en círculo; solo aprieta hacia la derecha
  const d = svg('<svg viewBox="-110 -110 220 220"><rect x="-106" y="-106" width="212" height="212" rx="10" fill="url(#gPlancha)" stroke="#12110f" stroke-width="2"/><g fill="url(#gAcero)"><circle cx="-92" cy="-92" r="6"/><circle cx="92" cy="-92" r="6"/><circle cx="-92" cy="92" r="6"/><circle cx="92" cy="92" r="6"/></g><circle r="84" fill="none" stroke="#1a1916" stroke-width="13"/><circle class="av" r="84" fill="none" stroke="#ffd21f" stroke-width="9" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90)"/><circle r="50" fill="#1a1916"/><g class="tu"><polygon points="34,0 17,29.4 -17,29.4 -34,0 -17,-29.4 17,-29.4" fill="url(#gAcero)" stroke="#000" stroke-width="2"/><circle r="17" fill="#3a3731" stroke="#000"/><path d="M-10 0h20" stroke="#0a0a09" stroke-width="4"/></g><g class="ll"><path d="M-9 -44 A46 46 0 1 0 9 -44 L15 -100 Q0 -108 -15 -100Z M30 -17 30 17 0 34 -30 17 -30 -17 0 -34Z" fill="url(#gVara)" fill-rule="evenodd" stroke="#000" stroke-width="1.5"/><rect x="-5" y="-96" width="10" height="42" rx="5" fill="#2c2a25" opacity=".55"/></g></svg>', 'dib'), el = h('div.mando.llave', { role: 'button', 'aria-label': 'Girar la llave', tabIndex: 0 }, d);
  const tu = d.querySelector('.tu'), ll = d.querySelector('.ll'), av = d.querySelector('.av'); let ant = null, a = .5, b = 0, junta = 0;
  const pinta = () => { ll.setAttribute('transform', `rotate(${a * 57.3})`); tu.setAttribute('transform', `rotate(${b * 57.3})`); };
  const ang = ev => { const r = el.getBoundingClientRect(); return Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2); };
  agarrar(el, { al(ev) { ant = ang(ev); a = ant + Math.PI / 2; pinta(); }, mover(ev) { const n = ang(ev), q = Math.atan2(Math.sin(n - ant), Math.cos(n - ant)); ant = n; if (el.trabada) return; a += q; if (q > 0) { b += q; junta += q; while (junta > .7) { junta -= .7; vibrar(12); alDiente(); } } pinta(); } });
  el.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); b += .7; a += .7; pinta(); alDiente(); } };
  el.avance = f => av.setAttribute('stroke-dasharray', `${f * 100} 100`); pinta(); return el;
}
export function rota(el, v) { clase(el, 'roto', v); }
