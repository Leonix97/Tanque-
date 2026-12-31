/* Texturas y modelos 3D hechos por código: no hay imágenes ni archivos que descargar. x = adelante, y = arriba. */
import * as T from '../lib/three.js';
import { EQUIPOS } from './config.js';

let semilla = 11; export const az = (a = 1, b) => { semilla = semilla * 16807 % 2147483647; const r = semilla / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
export const sembrar = s => { semilla = s; };

export function textura(n, pintar, { rep, alto = n, color = true } = {}) {
  const c = document.createElement('canvas'); c.width = n; c.height = alto; pintar(c.getContext('2d'), n, alto);
  const t = new T.CanvasTexture(c); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1] ?? rep[0]); } return t;
}
/* manchas que se repiten sin costura */
function manchas(x, n, cant, r0, r1, colores, al) {
  for (let i = 0; i < cant; i++) {
    const px = az(n), py = az(n), r = az(r0, r1), c = colores[az(colores.length) | 0];
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (px + dx + r < 0 || px + dx - r > n || py + dy + r < 0 || py + dy - r > n) continue; const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, r); g.addColorStop(0, `rgba(${c},${al})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px + dx - r, py + dy - r, r * 2, r * 2); }
  }
}
const granos = (x, n, cant, colores, al, t = 2) => { for (let i = 0; i < cant; i++) { x.fillStyle = `rgba(${colores[az(colores.length) | 0]},${az(al * .3, al)})`; x.fillRect(az(n), az(n), az(1, t), az(1, t)); } };

export const tex = {
  suelo: () => textura(512, (x, n) => { x.fillStyle = '#9a8560'; x.fillRect(0, 0, n, n); manchas(x, n, 60, 40, 150, ['120,98,64', '176,154,112', '104,92,62', '150,126,84'], .4); granos(x, n, 9000, ['70,56,36', '205,186,146', '110,90,58'], .5, 3); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(78,64,44,${az(.15, .4)})`; x.beginPath(); x.ellipse(az(n), az(n), az(1, 3), az(.8, 2), az(3), 0, 7); x.fill(); } }, { rep: [24, 14.7] }),
  concreto: () => textura(256, (x, n) => { x.fillStyle = '#8b8a83'; x.fillRect(0, 0, n, n); manchas(x, n, 30, 20, 90, ['110,108,100', '160,158,150', '92,88,78'], .4); granos(x, n, 4000, ['50,50,48', '200,198,190'], .35); x.strokeStyle = 'rgba(40,38,34,.55)'; x.lineWidth = 2; x.strokeRect(1, 1, n - 2, n - 2); x.beginPath(); x.moveTo(0, n / 2); x.lineTo(n, n / 2); x.stroke(); for (const [a, b] of [[.2, .22], [.8, .22], [.2, .75], [.8, .75]]) { x.fillStyle = 'rgba(30,28,25,.7)'; x.beginPath(); x.arc(a * n, b * n, 5, 0, 7); x.fill(); } for (let i = 0; i < 9; i++) { const g = x.createLinearGradient(0, 0, 0, n * .7); g.addColorStop(0, 'rgba(60,44,28,.4)'); g.addColorStop(1, 'rgba(60,44,28,0)'); x.fillStyle = g; x.fillRect(az(n), 0, az(3, 14), n * .7); } }),
  ladrillo: () => textura(256, (x, n) => { x.fillStyle = '#8c7e6b'; x.fillRect(0, 0, n, n); const f = 10, a = n / f; for (let i = 0; i < f; i++) for (let j = -1; j < 5; j++) { const w = n / 5; x.fillStyle = `rgb(${az(118, 165) | 0},${az(62, 88) | 0},${az(44, 60) | 0})`; x.fillRect(j * w + (i % 2) * w / 2 + 2, i * a + 2, w - 4, a - 4); } manchas(x, n, 18, 20, 70, ['40,28,20', '190,160,130'], .28); granos(x, n, 3500, ['40,26,20', '210,170,140'], .4); }),
  lodo: () => textura(256, (x, n) => { x.fillStyle = '#4a3a28'; x.fillRect(0, 0, n, n); manchas(x, n, 40, 12, 60, ['34,26,18', '96,78,56', '58,46,32'], .5); granos(x, n, 1500, ['20,14,8', '130,110,84'], .4); }),
  follaje: () => textura(256, (x, n) => { for (let i = 0; i < 1100; i++) { const a = az(6.28), r = Math.sqrt(az()) * n * .44, px = n / 2 + Math.cos(a) * r, py = n * .52 + Math.sin(a) * r * .95, l = az(.45, 1.1) * (1.15 - (py / n) * .6); x.fillStyle = `rgb(${74 * l | 0},${98 * l | 0},${44 * l | 0})`; x.beginPath(); x.ellipse(px, py, az(4, 9), az(2, 4), az(3.1), 0, 7); x.fill(); } }),
  pasto: () => textura(128, (x, n) => { for (let i = 0; i < 95; i++) { const l = az(.55, 1.05); x.strokeStyle = `rgb(${158 * l | 0},${142 * l | 0},${88 * l | 0})`; x.lineWidth = az(1, 2.4); const b = az(n * .38, n * .62); x.beginPath(); x.moveTo(b, n); x.quadraticCurveTo(b + az(-12, 12), n * .5, b + az(-46, 46), az(n * .06, n * .5)); x.stroke(); } }),
  pintura: () => textura(256, (x, n) => { x.fillStyle = '#d4d4d4'; x.fillRect(0, 0, n, n); manchas(x, n, 16, 30, 70, ['120,116,104', '140,136,120'], .75); granos(x, n, 1800, ['60,54,44', '255,250,240'], .35); for (let i = 0; i < 24; i++) { const y = az(n); x.strokeStyle = `rgba(70,50,30,${az(.2, .5)})`; x.beginPath(); x.moveTo(az(n), y); x.lineTo(az(n), y + az(-20, 20)); x.stroke(); } }, { rep: [.035] }),
  humo: () => textura(128, (x, n) => { for (let i = 0; i < 26; i++) { const a = az(6.28), d = az(n * .22), r = az(n * .12, n * .26), px = n / 2 + Math.cos(a) * d, py = n / 2 + Math.sin(a) * d, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); } }),
  fuego: () => textura(128, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,235,1)'); g.addColorStop(.25, 'rgba(255,214,110,.95)'); g.addColorStop(.55, 'rgba(255,120,30,.55)'); g.addColorStop(1, 'rgba(180,30,0,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); }),
  sombra: () => textura(64, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, n * .12, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); }),
  cielo: () => textura(1024, (x, n, a) => {
    const g = x.createLinearGradient(0, 0, 0, a); g.addColorStop(0, '#4f7ea8'); g.addColorStop(.36, '#9dbccb'); g.addColorStop(.5, '#d9cdae'); g.addColorStop(1, '#c9b78f'); x.fillStyle = g; x.fillRect(0, 0, n, a);
    for (let i = 0; i < 46; i++) { const px = az(n), py = az(a * .12, a * .42), w = az(40, 170); for (let j = 0; j < 14; j++) { const qx = px + az(-w, w) * .7, r = az(10, 34); for (const d of [-n, 0, n]) { const h = x.createRadialGradient(qx + d, py + az(-6, 6), 0, qx + d, py, r); h.addColorStop(0, 'rgba(255,250,238,.17)'); h.addColorStop(1, 'rgba(255,250,238,0)'); x.fillStyle = h; x.fillRect(qx + d - r, py - r * .5, r * 2, r); } } }
  }, { alto: 512 }),
  cerros: () => textura(2048, (x, n, a) => {
    for (const [base, amp, c1, c2, nieve] of [[.62, .5, '#8f9ea3', '#b9b8a6', 1], [.4, .3, '#7d7b68', '#b0a180', 0]]) {
      const F = [1, 2, 3, 5, 8, 13, 21, 34].map((f, i) => [f, az(6.28), 1 / (i + 1.4)]), y = i => { let s = 0; for (const [f, p, m] of F) s += Math.abs(Math.sin(i / n * Math.PI * f + p)) * m; return a - a * (base * .45 + amp * s * .3); };
      const g = x.createLinearGradient(0, 0, 0, a); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.beginPath(); x.moveTo(0, a); const y0 = y(0), y1 = y(n); for (let i = 0; i <= n; i += 3) { const m = Math.max(0, (i - n * .92) / (n * .08)); x.lineTo(i, y(i) * (1 - m) + y0 * m); } x.lineTo(n, a); x.fill();
      if (nieve) { x.save(); x.clip(); for (let i = 0; i < n; i += 3) { const h = y(i); if (h < a * .33) { x.fillStyle = 'rgba(244,246,244,.8)'; x.fillRect(i, h, 3, (a * .33 - h) * az(.5, 1.1)); } } x.restore(); }
    }
  }, { alto: 256 })
};

/* junta piezas en una sola malla, cada una con su color */
export function fundir(piezas, suelo = 0) { // suelo: hasta qué altura se oscurece hacia abajo, como en la realidad
  let n = 0; const l = piezas.map(([g, c, x = 0, y = 0, z = 0]) => { const q = g.index ? g.toNonIndexed() : g; q.translate(x, y, z); n += q.attributes.position.count; return [q, new T.Color(c)]; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3); let o = 0;
  for (const [g, c] of l) { const k = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2); for (let i = 0; i < k; i++) { const q = suelo ? .5 + .5 * Math.min(1, Math.max(0, g.attributes.position.array[i * 3 + 1] / suelo)) ** .7 : 1; C.set([c.r * q, c.g * q, c.b * q], (o + i) * 3); } o += k; g.dispose(); }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(P, 3)); r.setAttribute('normal', new T.BufferAttribute(N, 3)); r.setAttribute('uv', new T.BufferAttribute(U, 2)); r.setAttribute('color', new T.BufferAttribute(C, 3)); return r;
}
const caja = (a, b, c) => new T.BoxGeometry(a, b, c), cil = (r, l, s = 12, r2 = r) => new T.CylinderGeometry(r2, r, l, s);
const tubo = (r, l, s, r2) => cil(r, l, s, r2).rotateZ(-Math.PI / 2); // cilindro acostado hacia adelante
const perfil = (pts, prof, bisel = 0) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: !!bisel, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 1 }); };

export function tanque(eq, mat) {
  const base = ['#a08a58', '#66756c', '#74764a', '#8b8583'][eq], osc = ['#77663f', '#46524c', '#54562f', '#625d5e'][eq], eqc = EQUIPOS[eq].color, neg = '#1d1b18', ac = '#4a4740', g = new T.Group();
  const p = [[perfil([[-18, 6], [-17, 11.5], [7, 11.5], [18, 8], [17, 5], [13, 3.2], [-14, 3.2]], 20), base, 0, 0, -10]];
  for (const s of [-1, 1]) {
    p.push([caja(35, .8, 7.4), base, -.5, 11, s * 13.4], [caja(33, 4.4, .6), osc, -1, 8.6, s * 17], [caja(4, .8, 7.2).rotateZ(-.5), base, 17.6, 10.2, s * 13.4]);
    for (let i = -3; i <= 3; i++) p.push([caja(.25, 4.6, .8), neg, i * 5 - 1, 8.6, s * 17.05]);
    p.push([perfil([[-17.5, 5], [-14, .3], [13, .3], [18, 5], [15.5, 9.4], [-15.5, 9.4]], 5.6), neg, 0, 0, s * 13.3 - 2.8]);
    for (let i = 0; i < 26; i++) p.push([caja(.7, .5, 6), ac, -13.5 + i * 1.05, .25, s * 13.3]);
    p.push([tubo(1.1, 1.2, 10), '#efe6c8', 17.3, 9.6, s * 7.5], [caja(1.6, .4, 3.2), neg, 16.6, 10.9, s * 7.5], [caja(7, 2.4, 5), osc, -12, 12.6, s * 12.8], [caja(5, 1.6, 4), osc, -3, 12.2, s * 13]);
  }
  for (let i = 0; i < 7; i++) p.push([caja(.7, .3, 14), neg, -15.6 + i * 1.3, 11.6, 0]);
  p.push([caja(.6, .8, 14), osc, 12, 10.2, 0], [caja(3, .5, 5), osc, 2, 11.7, 0], [tubo(.5, 14, 8).rotateY(Math.PI / 2), ac, 15.5, 9.6, 0]);
  const casco = new T.Mesh(fundir(p, 10), mat); g.add(casco);
  const rg = fundir([[cil(2.7, 1.4, 16).rotateX(Math.PI / 2), neg], [cil(1.9, 1.7, 14).rotateX(Math.PI / 2), osc], [cil(.7, 2, 8).rotateX(Math.PI / 2), ac], [caja(3.2, .5, 1.8), ac]]), ruedas = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const r = new T.Mesh(rg, mat); r.position.set(-12.6 + i * 5, 3.1, s * 16); ruedas.push(r); g.add(r); }

  const torre = new T.Group(); torre.position.y = 11.6; g.add(torre);
  const q = [[perfil([[10, -4.5], [10, 4.5], [4, 8.6], [-9, 8.6], [-13, 6.4], [-13, -6.4], [-9, -8.6], [4, -8.6]], 4.6, .9).rotateX(-Math.PI / 2), base, 0, .9, 0], [cil(8.6, 1), neg, 0, .2, 0],
    [cil(3.2, 1.8, 14, 2.9), osc, -3, 7.1, 3.6], [cil(2.5, .5, 14), base, -3, 8.2, 3.6], [cil(2.2, .6, 14), osc, -2.5, 6.6, -3.8], [caja(5, 3.4, 13.4), osc, -15.4, 3.6, 0], [caja(3, 1.6, 2.4), neg, 5.4, 6.9, -4], [caja(.3, 1, 1.6), '#7fb0b8', 6.95, 7, -4],
    [caja(17.5, .22, 2.6), eqc, -3, 6.42, 0]];
  for (const s of [-1, 1]) { q.push([caja(6, 2.2, .3), eqc, -3.4, 3.4, s * 9.6]); for (let i = 0; i < 3; i++) q.push([tubo(.55, 2.6, 8).rotateZ(.5), neg, 3 - i * 1.5, 4.8, s * 9.8]); }
  for (const s of [-1, 1]) for (let i = 0; i <= eq; i++) q.push([caja(.8, 2.8, .4), '#fff8e7', -5.4 + i * 1.5, 3.4, s * 9.75]); // una raya por número de equipo
  for (let i = 0; i < 6; i++) q.push([caja(.8, .9, 1.3).translate(3.1, 0, 0).rotateY(i * 1.05), '#7fb0b8', -3, 7.6, 3.6]);
  q.push([tubo(.35, 9, 6), neg, 1.4, 9.6, 3.6], [caja(3, 1, 1), neg, -2, 9.5, 3.6]);
  const cuerpo = new T.Mesh(fundir(q), mat); torre.add(cuerpo);
  const mante = new T.Mesh(fundir([[caja(4, 4.2, 7), osc, 12, 3.4, 0]]), mat), canon = new T.Mesh(fundir([[tubo(1.25, 21, 14, 1.1), base, 23, 3.4, 0], [tubo(1.85, 5, 14), osc, 24, 3.4, 0], [tubo(1.7, 2.6, 14), neg, 33.4, 3.4, 0]]), mat); torre.add(canon, mante);
  const ant = new T.Mesh(fundir([[cil(.12, 18, 5), neg, -11, 15, -6]]), mat), ban = new T.Mesh(new T.PlaneGeometry(6, 3.2), new T.MeshLambertMaterial({ color: eqc, side: T.DoubleSide })); ban.position.set(-14, 22, -6); torre.add(ant, ban);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = o !== ban; } });
  return { g, torre, casco, cuerpo, canon, mante, ruedas, ban, ant };
}
export function pollo(mat) {
  const a = '#ffd21f', m = new T.Mesh(fundir([[new T.SphereGeometry(3.4, 14, 10).scale(1.35, 1, 1), a], [cil(1.3, 4, 10, 1.1).rotateZ(-.7), a, 4.3, 2.4, 0], [new T.SphereGeometry(1.8, 12, 8), a, 6, 4.4, 0], [new T.ConeGeometry(.8, 2, 8).rotateZ(-Math.PI / 2), '#e8731a', 8.2, 4.3, 0], [caja(2, 1.4, .5), '#c9240f', 5.8, 6.3, 0], [cil(.4, 4, 6), '#e8731a', -2, -4, 1.4], [cil(.4, 4, 6), '#e8731a', -2, -4, -1.4]]), mat); return m;
}
export const proyectil = mat => new T.Mesh(fundir([[tubo(1.1, 5, 10), '#c08a3a'], [new T.ConeGeometry(1.1, 3.4, 10).rotateZ(-Math.PI / 2), '#2b2823', 4.2, 0, 0]]), mat);
export function cajon(tipo, mat) {
  const p = [[caja(11, 8, 9), '#6d6a43', 0, 4, 0], [caja(11.4, 1, 9.4), '#4c4a2e', 0, 7.6, 0], [caja(11.4, 1, 9.4), '#4c4a2e', 0, .8, 0]];
  if (tipo === 'kit') for (const [a, b, c, x, y, z] of [[1.6, 5, 9.6, 0, 4.2, 0], [5, 1.6, 9.6, 0, 4.2, 0], [11.6, 5, 1.6, 0, 4.2, 0], [11.6, 1.6, 5, 0, 4.2, 0], [5, .4, 1.6, 0, 8.2, 0], [1.6, .4, 5, 0, 8.2, 0]]) p.push([caja(a, b, c), '#d8321f', x, y, z]);
  else for (let i = -1; i < 2; i++) p.push([cil(1, 5, 10), '#c08a3a', i * 3, 9.6, 0], [new T.ConeGeometry(1, 2.4, 10), '#2b2823', i * 3, 13.2, 0]);
  p.push([cil(.18, 22, 5), '#222', 5.4, 11, 4.4]); const g = new T.Group(); g.add(new T.Mesh(fundir(p), mat)); const b = new T.Mesh(new T.PlaneGeometry(6, 4), new T.MeshBasicMaterial({ color: tipo === 'kit' ? '#ff4a30' : '#ffd21f', side: T.DoubleSide })); b.position.set(2.4, 20, 4.4); g.add(b); g.children[0].castShadow = g.children[0].receiveShadow = true; return g;
}
