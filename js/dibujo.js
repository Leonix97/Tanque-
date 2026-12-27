/* Todo lo que se pinta en un canvas: arena, tanques, mira y radar. */
import { B, EQUIPOS } from './config.js';
import { ANCHO, ALTO } from './mapas.js';
import { MUNDO } from './motor.js';
export const TINTA = '#15120E', HUESO = '#FFF8E7', SUELO = '#CDB98C';
const C = B.casilla, TAU = Math.PI * 2;

export function lienzo(caja) { // canvas que siempre llena su caja
  const cv = document.createElement('canvas'), o = { cv, cx: cv.getContext('2d'), w: 1, h: 1 }; caja.append(cv);
  const medir = () => { const r = caja.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); o.w = Math.max(1, r.width); o.h = Math.max(1, r.height); cv.width = Math.round(o.w * k); cv.height = Math.round(o.h * k); o.k = k; };
  const ob = new ResizeObserver(medir); ob.observe(caja); medir();
  o.limpiar = color => { o.cx.setTransform(o.k, 0, 0, o.k, 0, 0); o.cx.globalAlpha = 1; o.cx.fillStyle = color; o.cx.fillRect(0, 0, o.w, o.h); };
  o.quitar = () => ob.disconnect(); return o;
}

let hoja = null, hojaDe = '';
export function terreno(filas) { // se pinta una vez por mapa y se reutiliza
  if (hojaDe === filas && hoja) return hoja;
  const k = 2; hoja = hoja || document.createElement('canvas'); hoja.width = MUNDO.W * k; hoja.height = MUNDO.H * k; hojaDe = filas;
  const x = hoja.getContext('2d'); x.scale(k, k); x.fillStyle = SUELO; x.fillRect(0, 0, MUNDO.W, MUNDO.H);
  let s = 7; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
  x.fillStyle = 'rgba(21,18,14,.10)'; for (let i = 0; i < 420; i++) x.fillRect(az() * MUNDO.W, az() * MUNDO.H, 2 + az() * 5, 2);
  for (let cy = 0; cy < ALTO; cy++) for (let cx = 0; cx < ANCHO; cx++) {
    const c = filas[cy * ANCHO + cx], X = cx * C, Y = cy * C;
    if (c === '#') { x.fillStyle = '#2B2823'; x.fillRect(X, Y, C, C); x.fillStyle = '#4C473F'; x.fillRect(X + 3, Y + 3, C - 6, C - 10); x.fillStyle = '#2B2823'; for (const [a, b] of [[8, 8], [C - 12, 8], [8, C - 16], [C - 12, C - 16]]) x.fillRect(X + a, Y + b, 4, 4); }
    else if (c === 'b') { x.fillStyle = '#7A2E1B'; x.fillRect(X, Y, C, C); x.fillStyle = '#B4492C'; for (let f = 0; f < 4; f++) for (let q = -1; q < 3; q++) { const bx = X + q * 20 + (f % 2) * 10 + 1, a = Math.max(X, bx), z = Math.min(X + C, bx + 18); if (z > a) x.fillRect(a, Y + f * 10 + 1, z - a, 8); } }
    else if (c === 'l') { x.fillStyle = '#8A6B42'; x.fillRect(X, Y, C, C); x.strokeStyle = '#6E5230'; x.lineWidth = 3; for (let f = 0; f < 3; f++) { x.beginPath(); x.moveTo(X + 6, Y + 9 + f * 11); x.quadraticCurveTo(X + 20, Y + 3 + f * 11, X + 34, Y + 9 + f * 11); x.stroke(); } }
  }
  for (let cy = 0; cy < ALTO; cy++) for (let cx = 0; cx < ANCHO; cx++) if (filas[cy * ANCHO + cx] === 'v') { // matorral encima, con copas que se montan
    for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#4F7A33' : '#3C6127'; x.beginPath(); x.arc(cx * C + 8 + az() * 24, cy * C + 8 + az() * 24, 11 + az() * 5, 0, TAU); x.fill(); }
  }
  x.strokeStyle = TINTA; x.lineWidth = 4; x.strokeRect(2, 2, MUNDO.W - 4, MUNDO.H - 4);
  return hoja;
}
export const pintarSuelo = (x, filas) => { if (filas) x.drawImage(terreno(filas), 0, 0, MUNDO.W, MUNDO.H); };

export function tanque(x, [eq, px, py, a, to], n = 0) {
  const col = EQUIPOS[eq].color; x.save(); x.translate(px, py); x.rotate(a);
  x.fillStyle = TINTA; x.fillRect(-18, -17, 36, 9); x.fillRect(-18, 8, 36, 9);
  x.fillStyle = '#6b655a'; const d = ((n % 6) + 6) % 6; for (let i = -18; i < 18; i += 6) { const q = i + d; if (q < 16) { x.fillRect(q, -16, 2, 7); x.fillRect(q, 9, 2, 7); } }
  x.fillStyle = col; x.strokeStyle = TINTA; x.lineWidth = 2; x.beginPath(); x.moveTo(-15, -10); x.lineTo(12, -10); x.lineTo(18, 0); x.lineTo(12, 10); x.lineTo(-15, 10); x.closePath(); x.fill(); x.stroke();
  x.rotate(to); x.fillStyle = TINTA; x.fillRect(4, -3.5, 25, 7); x.fillRect(25, -5, 6, 10);
  x.fillStyle = HUESO; x.beginPath(); x.arc(0, 0, 8.5, 0, TAU); x.fill(); x.stroke();
  x.fillStyle = TINTA; // orejas: redondas = cuyes, largas = llamas (se distinguen sin depender del color)
  if (eq === 0) { x.beginPath(); x.arc(-5, -5, 3.4, 0, TAU); x.arc(-5, 5, 3.4, 0, TAU); x.fill(); } else { x.fillRect(-9, -6, 9, 3.4); x.fillRect(-9, 2.6, 9, 3.4); }
  x.restore();
}
export function bala(x, [, px, py, a, tipo], ahora) {
  x.save(); x.translate(px, py);
  if (tipo === 'pollo') { x.rotate(ahora / 60); x.fillStyle = '#FFD21F'; x.strokeStyle = TINTA; x.lineWidth = 1.5; x.beginPath(); x.ellipse(0, 0, 8, 5.5, 0, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.arc(8, -2, 4, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#E0301E'; x.fillRect(11, -3, 4, 3); }
  else { x.rotate(a); x.fillStyle = HUESO; x.globalAlpha = .6; x.fillRect(tipo === 'gorda' ? -20 : -26, -2, 20, 4); x.globalAlpha = 1; x.fillStyle = TINTA; x.beginPath(); x.ellipse(0, 0, tipo === 'gorda' ? 8 : 7, tipo === 'gorda' ? 6 : 3.4, 0, 0, TAU); x.fill(); }
  x.restore();
}
export function caja(x, [px, py, c], ahora) {
  const s = 1 + Math.sin(ahora / 180) * .08; x.save(); x.translate(px, py); x.scale(s, s); x.fillStyle = HUESO; x.strokeStyle = TINTA; x.lineWidth = 2.5; x.fillRect(-12, -12, 24, 24); x.strokeRect(-12, -12, 24, 24);
  if (c === 'kit') { x.fillStyle = '#E0301E'; x.fillRect(-3, -8, 6, 16); x.fillRect(-8, -3, 16, 6); } else { x.fillStyle = TINTA; for (const i of [-6, 0, 6]) { x.fillRect(i - 2, -3, 4, 10); x.beginPath(); x.arc(i, -3, 2, Math.PI, 0); x.fill(); } }
  x.restore();
}

/* explosiones y humo: cada pantalla lleva las suyas */
export class Chispas {
  constructor() { this.l = []; }
  evento(v, h) {
    if (v.x === undefined) return;
    if (v.k === 'boom' || v.k === 'muerto') this.l.push({ x: v.x, y: v.y, r: v.k === 'muerto' ? 90 : v.r, h, d: v.k === 'muerto' ? 1300 : 420 });
    else if (v.k === 'impacto') this.l.push({ x: v.x, y: v.y, r: 26, h, d: 350 }, { x: v.x, y: v.y, txt: '-' + v.dano, h, d: 1100 });
    else if (v.k === 'tiro') this.l.push({ x: v.x, y: v.y, r: 15, h, d: 180 });
    else if (v.k === 'rebote') this.l.push({ x: v.x, y: v.y, txt: '¡PÍO!', h, d: 600 });
  }
  pintar(x, h, giro = 0) {
    this.l = this.l.filter(p => h - p.h < p.d);
    for (const p of this.l) {
      const f = (h - p.h) / p.d; x.save(); x.translate(p.x, p.y);
      if (p.txt) { x.rotate(giro); x.globalAlpha = 1 - f * f; x.font = '24px Estencil'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = TINTA; x.fillStyle = HUESO; x.strokeText(p.txt, 0, -20 - f * 26); x.fillText(p.txt, 0, -20 - f * 26); }
      else { const R = p.r * (.35 + .65 * Math.sqrt(f)); for (const [k, c] of [[1, TINTA], [.82, '#FF4A1C'], [.6, '#FFD21F'], [.34, HUESO]]) { x.globalAlpha = 1 - f ** 3; x.fillStyle = c; x.beginPath(); const n = 11; for (let i = 0; i < n * 2; i++) { const q = R * k * (i % 2 ? .68 : 1), an = i / n * Math.PI + p.x; x.lineTo(Math.cos(an) * q, Math.sin(an) * q); } x.closePath(); x.fill(); } }
      x.restore();
    }
  }
}
/* corona de direcciones (12, 3, 6… o animales) alrededor de un punto; frente = ángulo en pantalla del frente del tanque */
export function corona(x, cx, cy, r, claves, frente, tam, viva = -1, fondo = HUESO, dentro = null) {
  x.textAlign = 'center'; x.textBaseline = 'middle';
  claves.forEach((t, i) => {
    const a = frente + i / claves.length * TAU; let px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; const on = i === viva, s = on ? tam * 1.35 : tam;
    x.font = `${s}px Estencil`; const w = Math.max(x.measureText(t).width + s * .5, s * 1.3), al = s * 1.25;
    if (dentro && (px < w / 2 || px > dentro.w - w / 2 || py < al / 2 || py > dentro.h - al / 2)) { if (!on) return; px = Math.max(w / 2, Math.min(dentro.w - w / 2, px)); py = Math.max(al / 2, Math.min(dentro.h - al / 2, py)); }
    x.fillStyle = on ? '#FFD21F' : i === 0 ? fondo : TINTA; x.fillRect(px - w / 2, py - al / 2, w, al); if (!on && i) { x.strokeStyle = fondo; x.lineWidth = 1.5; x.strokeRect(px - w / 2, py - al / 2, w, al); }
    x.fillStyle = on || i === 0 ? TINTA : fondo; x.fillText(t, px, py + s * .06);
  });
}
