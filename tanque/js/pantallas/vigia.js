/* Puesto del vigía: radar de pulso y binoculares. En los dos, 12 es el frente del tanque. */
import { B, CLAVES } from '../config.js';
import { ANCHO } from '../mapas.js';
import { sector, MUNDO } from '../motor.js';
import { mundo } from '../mundo3d.js';
import { lienzo, ocular, distancia, tornillo, rajas, METROS } from '../instrumentos.js';
import { h, marco, poner, clase, decir, tocar } from '../ui.js';
import { sonar } from '../sonido.js';

const TAU = Math.PI * 2, C = B.casilla, N = 340, ALC = 620, norm = a => Math.atan2(Math.sin(a), Math.cos(a)); let modo = 'radar';
export default function (raiz, cli) {
  const m = marco(raiz, cli, 'vigia'), caja = h('div.vista'), dir = h('b'), nota = h('small'), mu = mundo();
  const br = tocar(h('button', null, 'RADAR'), () => elegir('radar')), bb = tocar(h('button', null, 'BINOCULARES'), () => elegir('bino'));
  m.cuerpo.classList.add('vigia'); m.cuerpo.append(caja, h('div.selector', { role: 'group', 'aria-label': 'Instrumento' }, br, bb), h('div.lectura', { role: 'status' }, dir, nota));
  const G = lienzo(caja, 'mascara'), L = lienzo(caja, 'mascara'), ecos = Array.from({ length: N }, () => ({ t: -9e9, l: [] })); let ult = null, blips = {}, cruz = [], cur = null, llave = '', mira = null, dedo = null, x0 = 0, montado = false;
  function elegir(q) { if (q !== modo) sonar('clanc'); modo = q; clase(br, 'on', q === 'radar'); clase(bb, 'on', q === 'bino'); br.setAttribute('aria-pressed', q === 'radar'); bb.setAttribute('aria-pressed', q === 'bino'); llave = ''; if (q === 'bino' && !montado) { mu.montar(caja); montado = true; } mu.cv.style.display = q === 'bino' ? '' : 'none'; G.limpiar(); L.limpiar(); }
  caja.onpointerdown = ev => { ev.preventDefault(); dedo = ev.pointerId; x0 = ev.clientX; try { caja.setPointerCapture(dedo); } catch (_) { } if (modo === 'radar') medir(ev); };
  caja.onpointermove = ev => { if (ev.pointerId !== dedo) return; if (modo === 'radar') medir(ev); else if (mira !== null) { mira = norm(mira - (ev.clientX - x0) / G.w * .75); x0 = ev.clientX; } }; caja.onpointerup = caja.onpointercancel = ev => { if (ev.pointerId === dedo) dedo = null; };
  const geo = () => { const R = Math.min(G.w, G.h) / 2 - 4; return { cx: G.w / 2, cy: G.h / 2, R, r: R - (R > 130 ? 30 : 24) }; };
  function medir(ev) { const q = caja.getBoundingClientRect(), { cx, cy, r } = geo(), dx = ev.clientX - q.left - cx, dy = ev.clientY - q.top - cy, d = Math.hypot(dx, dy); if (d < r) cur = { a: Math.atan2(dy, dx) + Math.PI / 2, d: d / r * ALC }; }

  /* un rayo del pulso: rebota en el primer muro y roza los matorrales */
  function rayo(i, X, Y, t) {
    const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a), l = []; let mata = 0;
    for (let d = 14; d < ALC; d += 5) { const x = X + c * d, y = Y + s * d; if (x < 0 || y < 0 || x >= MUNDO.W || y >= MUNDO.H) { l.push([x, y, .5, 5]); break; } const q = cli.mapa[(y / C | 0) * ANCHO + (x / C | 0)]; if (q === '#' || q === 'b') { l.push([x, y, q === '#' ? .8 : .6, 6], [x + c * 7, y + s * 7, .3, 6]); break; } if (q === 'v' && !mata && Math.random() < .6) { mata = 1; l.push([x + c * Math.random() * 24, y + s * Math.random() * 24, .28, 4]); } }
    if (Math.random() < .35) { const d = 20 + Math.random() * ALC; l.push([X + c * d, Y + s * d, .16, 2.5]); } ecos[i].t = t; ecos[i].l = l;
  }
  function radar(t, s, p) {
    const x = G.cx, { cx, cy, R, r } = geo(); if (r < 30) return; const [, X, Y, a] = p.yo, k = r / ALC, nc = cli.sala.aj.claves, cl = CLAVES[nc], n = cl.length, V = B.radarVuelta, viv = e => Math.exp(-e / (V * 520));
    /* marco de acero con las direcciones grabadas: se pinta una sola vez */
    const kk = 'r' + L.v + nc; if (kk !== llave) {
      llave = kk; const z = L.cx; L.limpiar(); z.fillStyle = '#1c1b17'; z.fillRect(0, 0, L.w, L.h); let g = z.createLinearGradient(cx - R, cy - R, cx + R, cy + R); g.addColorStop(0, '#8d897c'); g.addColorStop(.5, '#4b483f'); g.addColorStop(1, '#23211d'); z.fillStyle = g; z.beginPath(); z.arc(cx, cy, R, 0, TAU); z.fill(); z.strokeStyle = '#0a0908'; z.lineWidth = 3; z.stroke();
      z.textAlign = 'center'; z.textBaseline = 'middle'; for (let i = 0; i < 72; i++) { const q = i / 72 * TAU; z.strokeStyle = 'rgba(255,248,231,.55)'; z.lineWidth = i % 6 ? 1 : 2; z.beginPath(); z.moveTo(cx + Math.cos(q) * (r + 2), cy + Math.sin(q) * (r + 2)); z.lineTo(cx + Math.cos(q) * (r + (i % 6 ? 5 : 8)), cy + Math.sin(q) * (r + (i % 6 ? 5 : 8))); z.stroke(); }
      cl.forEach((c, i) => { const q = i / n * TAU; z.save(); z.translate(cx, cy); z.rotate(q); z.translate(0, -(r + (R - r) * .62)); if (n > 8) z.rotate(-q); else if (q > 1.7 && q < 4.6) z.rotate(Math.PI); z.font = `${n > 8 ? 18 : 14}px Estencil`; z.fillStyle = i ? '#fff8e7' : '#ffd21f'; z.fillText(c, 0, 1); z.restore(); });
      for (const [u, v] of [[14, 14], [L.w - 14, 14], [14, L.h - 14], [L.w - 14, L.h - 14]]) tornillo(z, u, v, 6);
      z.globalCompositeOperation = 'destination-out'; z.beginPath(); z.arc(cx, cy, r, 0, TAU); z.fill(); z.globalCompositeOperation = 'source-over'; g = z.createRadialGradient(cx, cy, r * .6, cx, cy, r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); z.fillStyle = g; z.beginPath(); z.arc(cx, cy, r + 1, 0, TAU); z.fill(); g = z.createLinearGradient(cx - r, cy - r, cx, cy); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); z.fillStyle = g; z.beginPath(); z.ellipse(cx - r * .3, cy - r * .45, r * .55, r * .36, -.6, 0, TAU); z.fill();
    }
    G.limpiar(); x.save(); x.beginPath(); x.arc(cx, cy, r + 1, 0, TAU); x.clip(); const f = x.createRadialGradient(cx, cy, 0, cx, cy, r); f.addColorStop(0, '#0c2413'); f.addColorStop(1, '#030a05'); x.fillStyle = f; x.fillRect(0, 0, G.w, G.h);
    if (s.rr) { for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(110,255,140,${Math.random() * .7})`; x.fillRect(Math.random() * G.w, Math.random() * G.h, 3 + Math.random() * 26, 2); } x.restore(); poner(dir, 'RADAR ROTO'); poner(nota, 'Pídeselo al mecánico'); ult = null; return; }
    /* posición real del haz, adelantada para que no salte entre mensajes */
    const haz = s.bd + (performance.now() - s.h) / 1000 * TAU / V, i1 = Math.floor(haz / TAU * N); if (ult === null || i1 - ult > N || i1 < ult - N / 2) ult = i1 - 1; if (i1 < ult) ult -= N; for (let i = ult + 1; i <= i1; i++) rayo(((i % N) + N) % N, X, Y, t); 
    for (const [bx, by, c] of s.ca) { const ia = Math.round(((Math.atan2(by - Y, bx - X) + TAU) % TAU) / TAU * N) % N; for (let i = ult + 1; i <= i1; i++) if (((i % N) + N) % N === ia) { cruz = cruz.filter(q => q.k !== bx + ',' + by); cruz.push({ k: bx + ',' + by, x: bx, y: by, c, t }); } } ult = ((i1 % N) + N) % N;
    for (const b of s.bp) blips[b[3]] = { x: b[0], y: b[1], t: t - b[2] * 1000 }; for (const q in blips) if (!s.bp.some(b => b[3] === +q)) delete blips[q];
    x.strokeStyle = 'rgba(90,220,120,.22)'; x.lineWidth = 1; for (let i = 1; i < 5; i++) { x.beginPath(); x.arc(cx, cy, r * i / 4, 0, TAU); x.stroke(); } x.beginPath(); for (let i = 0; i < 4; i++) { const q = i * Math.PI / 4; x.moveTo(cx - Math.cos(q) * r, cy - Math.sin(q) * r); x.lineTo(cx + Math.cos(q) * r, cy + Math.sin(q) * r); } x.stroke();
    x.translate(cx, cy); x.rotate(-a - Math.PI / 2); // desde aquí todo gira con el casco: arriba es el frente
    for (let i = 0; i < 34; i++) { x.fillStyle = `rgba(80,255,120,${.2 * (1 - i / 34) ** 1.6})`; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, haz - (i + 1) * .03, haz - i * .03 + .004); x.fill(); } x.strokeStyle = 'rgba(190,255,200,.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(haz) * r, Math.sin(haz) * r); x.stroke();
    const eco = (ex, ey, al, g, an) => { const dx = (ex - X) * k, dy = (ey - Y) * k, d = Math.hypot(dx, dy); if (d > r) return; x.save(); x.rotate(Math.atan2(dy, dx)); x.globalAlpha = al; x.fillRect(d - g / 2, -an / 2, g, an); x.restore(); };
    x.fillStyle = '#7dff9a'; for (const e of ecos) { const v = viv(t - e.t); if (v < .03) continue; for (const [ex, ey, q, g] of e.l) eco(ex, ey, q * v, g * k + 1.5, Math.max(2.5, Math.hypot(ex - X, ey - Y) * k * TAU / N * 1.25)); }
    for (const blip of Object.values(blips)) { const v = viv(t - blip.t); x.fillStyle = '#e6ffe9'; x.shadowColor = '#7dff9a'; x.shadowBlur = 14; eco(blip.x, blip.y, Math.min(1, v * 1.5), 10, 24); eco(blip.x, blip.y, v * .6, 17, 34); x.shadowBlur = 0; }
    for (const q of cruz) { const v = viv(t - q.t); if (v < .03 || !s.ca.some(c => c[0] === q.x && c[1] === q.y)) continue; const dx = (q.x - X) * k, dy = (q.y - Y) * k; if (Math.hypot(dx, dy) > r) continue; x.save(); x.translate(dx, dy); x.rotate(a + Math.PI / 2); x.globalAlpha = Math.min(1, v * 1.4); x.fillStyle = '#ffe27a'; x.fillRect(-8, -2, 16, 4); x.fillRect(-2, -8, 4, 16); x.restore(); }
    x.restore(); x.globalAlpha = 1; x.fillStyle = '#c8ffd2'; x.beginPath(); x.moveTo(cx, cy - 9); x.lineTo(cx + 5, cy + 6); x.lineTo(cx - 5, cy + 6); x.fill(); x.strokeStyle = 'rgba(200,255,210,.5)'; x.setLineDash([3, 5]); x.beginPath(); x.moveTo(cx, cy - 12); x.lineTo(cx, cy - r); x.stroke(); x.setLineDash([]);
    if (cur) { const q = cur.a - Math.PI / 2, d = cur.d * k, px = cx + Math.cos(q) * d, py = cy + Math.sin(q) * d; x.strokeStyle = '#ffd21f'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(q) * r, cy + Math.sin(q) * r); x.stroke(); x.beginPath(); x.arc(px, py, 11, 0, TAU); x.stroke(); poner(dir, decir(nc, sector(cur.a, n))); poner(nota, `${Math.round(cur.d * METROS / 10) * 10} metros`); } else { poner(dir, 'TOCA UN ECO'); poner(nota, 'Eco grande: tanque. Cruz: caja'); }
  }
  function bino(t, s, p, dt) {
    if (G.h < 60) return;
    const [, X, Y, a] = p.yo, nc = cli.sala.aj.claves, cl = CLAVES[nc]; if (mira === null) mira = a; const w = G.w, hh = G.h, R = Math.min(w / 3.35, hh / 2 - 14), sep = Math.min(R * .64, w / 2 - R - 12), ci = [[w / 2 - sep, hh / 2], [w / 2 + sep, hh / 2]], hp = s.hp[cli.mio.eq], k = 'b' + L.v + rajas(hp); if (k !== llave) { llave = k; ocular(L, ci, R, hp, 'rgba(80,110,130,.07)'); }
    const an = 2 * (R + sep), v = [w / 2 - an / 2, hh / 2 - R, an, R * 2]; mu.mapa(cli.mapa, cli.sala.ronda); mu.escena(p, dt, { foco: [X + Math.cos(mira) * 290, Y + Math.sin(mira) * 290, 330], bruma: [150, B.vistaBinocular * 1.12] }); mu.ver({ x: X, y: Y, alto: 16.3, a: mira + Math.sin(t / 900) * .0022, inc: -.012 + Math.sin(t / 700) * .0018, h: .52 }, v);
    const x = G.cx, cx = w / 2, cy = hh / 2; G.limpiar(); x.strokeStyle = 'rgba(10,10,8,.8)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(cx - R * .5, cy); x.lineTo(cx + R * .5, cy); x.moveTo(cx, cy - R * .12); x.lineTo(cx, cy + R * .3); for (let i = -5; i <= 5; i++) { const q = i * R * .1; x.moveTo(cx + q, cy - (i % 5 ? 5 : 10)); x.lineTo(cx + q, cy + (i % 5 ? 0 : 6)); } x.stroke();
    poner(dir, decir(nc, sector(mira - a, cl.length))); poner(nota, `${Math.round(distancia(cli.mapa, X, Y, mira, p.en) * METROS / 10) * 10} metros · desliza para girar`);
  }
  elegir(modo);
  return { evento(v) { if (montado) mu.evento(v); }, cuadro(t, s, p, dt) { m.cuadro(s); if (modo === 'radar') radar(t, s, p); else bino(t, s, p, dt); }, quitar() { G.quitar(); L.quitar(); mu.soltar(); mu.cv.style.display = ''; } };
}
