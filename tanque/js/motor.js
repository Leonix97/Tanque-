/* Simulación pura de la batalla: sin pantalla ni red. Solo la corre el anfitrión.
   crear() → estado · paso() avanza · accion() aplica lo que toca un jugador · vista() arma lo que cada rol puede ver. */
import { B, BALAS, MODULOS } from './config.js';
import { MAPAS, ANCHO, ALTO, SALIDAS } from './mapas.js';

const C = B.casilla, W = ANCHO * C, H = ALTO * C, TAU = Math.PI * 2;
export const MUNDO = { W, H };
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
const norm = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
const num = v => Number.isFinite(v) ? lim(v, -1, 1) : 0;
const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;

export function crear(mapa = 0, equipos = 2, orden = [0, 1, 2, 3]) { // orden: qué salida le tocó a cada equipo
  const tanque = eq => {
    const [cx, cy, rumbo] = SALIDAS[equipos][orden[eq]];
    return {
      eq, x: (cx + .5) * C, y: (cy + .5) * C, a: rumbo, to: 0, hp: B.vida,
      ent: { i: 0, d: 0, g: 0 }, vi: 0, vd: 0,
      mod: { oi: 0, od: 0, to: 0, ra: 0 },              // segundos que lleva roto (0 = sano)
      paso: 3, bala: 'clasica', t: 0, cupo: { gorda: BALAS.gorda.cupo, pollo: BALAS.pollo.cupo }, extra: 0,
      calor: 0, sobre: false, sopla: false, traba: 0,
      sel: 'casco', prog: 0, bloq: 0, parche: 0, tGolpe: -1,
      turbo: 0, tTurbo: 0, mareo: 0, rev: 0, tChoque: 0,
      barrido: 0, blips: {}, alerta: null, tAlerta: 2,
      st: { tiros: 0, aciertos: 0, clics: 0, choques: 0, propios: 0, arreglos: 0, mal: 0, cajas: 0, pollos: 0 }
    };
  };
  return { mapa, filas: MAPAS[mapa].filas, vm: 1, tanques: Array.from({ length: equipos }, (_, i) => tanque(i)), balas: [], cajas: [], tCaja: 6, t: 0, queda: B.tiempo, subita: false, previo: null, fin: null, gana: null, id: 1, ev: [] };
}

/* rivales en pie y el más cercano */
export const rivales = (e, eq) => e.tanques.filter(t => t.eq !== eq && t.hp > 0);
export const cercano = (e, eq) => { const t = e.tanques[eq], d = o => Math.hypot(o.x - t.x, o.y - t.y); return rivales(e, eq).sort((a, b) => d(a) - d(b))[0] || null; };

/* ── terreno ── */
const casilla = (e, x, y) => x < 0 || y < 0 || x >= W || y >= H ? '#' : e.filas[(y / C | 0) * ANCHO + (x / C | 0)];
const muro = c => c === '#' || c === 'b';
function romper(e, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y / C | 0) * ANCHO + (x / C | 0);
  if (e.filas[i] === 'b') { e.filas = e.filas.slice(0, i) + '.' + e.filas.slice(i + 1); e.vm++; }
}
export function hayLinea(e, x1, y1, x2, y2) {
  const d = Math.hypot(x2 - x1, y2 - y1), n = Math.ceil(d / 8);
  for (let k = 1; k < n; k++) if (muro(casilla(e, x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n))) return false;
  return true;
}
function sacarDeMuros(e, t) {
  let toque = false; const R = B.radio;
  for (let vez = 0; vez < 2; vez++) {
    for (let cy = Math.floor((t.y - R) / C); cy <= Math.floor((t.y + R) / C); cy++) for (let cx = Math.floor((t.x - R) / C); cx <= Math.floor((t.x + R) / C); cx++) {
      if (!muro(casilla(e, (cx + .5) * C, (cy + .5) * C))) continue;
      const px = lim(t.x, cx * C, cx * C + C), py = lim(t.y, cy * C, cy * C + C);
      const dx = t.x - px, dy = t.y - py, d = Math.hypot(dx, dy);
      if (d >= R) continue;
      toque = true;
      if (d > .001) { t.x += dx / d * (R - d); t.y += dy / d * (R - d); }
      else { t.x += t.x < (cx + .5) * C ? -R : R; }
    }
  }
  t.x = lim(t.x, R, W - R); t.y = lim(t.y, R, H - R);
  return toque;
}

/* ── daño ── */
function herir(e, t, dano, de, x, y) {
  if (e.fin !== null || t.hp <= 0) return;
  dano = Math.max(1, Math.round(dano)); t.hp = Math.max(0, t.hp - dano); t.rev = 1.6;
  const rel = norm(Math.atan2(y - t.y, x - t.x) - t.a);
  e.ev.push({ k: 'impacto', eq: t.eq, x: r1(x), y: r1(y), dano, rel: r3(rel) });
  const tir = e.tanques[de]; if (de === t.eq) tir.st.propios++; else tir.st.aciertos++;
  if (t.hp <= 0) { e.ev.push({ k: 'muerto', eq: t.eq, x: r1(t.x), y: r1(t.y) }); const q = e.tanques.filter(o => o.hp > 0); if (q.length < 2) acabar(e, q.length ? q[0].eq : -1); return; }
  if (Math.random() < B.probRoto) {
    const sanos = Object.keys(MODULOS).filter(m => !t.mod[m] && (m !== 'ra' || t.hayVigia));
    if (sanos.length) { const m = sanos[Math.random() * sanos.length | 0]; t.mod[m] = .01; e.ev.push({ k: 'roto', eq: t.eq, m }); }
  }
}
function acabar(e, gana) { if (e.fin === null) { e.fin = 0; e.gana = gana; } }
function explotar(e, b, x, y) {
  const R = BALAS.gorda.radio;
  e.ev.push({ k: 'boom', x: r1(x), y: r1(y), r: R });
  for (let dy = -R; dy <= R; dy += C / 2) for (let dx = -R; dx <= R; dx += C / 2) if (Math.hypot(dx, dy) <= R) romper(e, x + dx, y + dy);
  for (const t of e.tanques) { const d = Math.max(0, Math.hypot(t.x - x, t.y - y) - B.radio); if (d < R) herir(e, t, BALAS.gorda.dano * (1 - d / R * .7), b.eq, x, y); }
}

function moverBala(e, b, dt) {
  const def = BALAS[b.tipo], n = Math.ceil(def.vel * dt / 6);
  for (let k = 0; k < n; k++) {
    const px = b.x, py = b.y;
    b.x += Math.cos(b.a) * def.vel * dt / n; b.y += Math.sin(b.a) * def.vel * dt / n;
    for (const t of e.tanques) {
      if (t.hp <= 0 || (t.eq === b.eq && !b.reb)) continue;
      if (Math.hypot(t.x - b.x, t.y - b.y) > B.radio + 3) continue;
      if (b.tipo === 'gorda') explotar(e, b, b.x, b.y);
      else {
        const rel = Math.abs(norm(Math.atan2(b.y - t.y, b.x - t.x) - t.a)); // 0 = le dieron de frente
        herir(e, t, def.dano * (rel < .8 ? .8 : rel > 2.3 ? 1.45 : 1), b.eq, b.x, b.y);
        if (b.tipo === 'pollo') { t.mareo = B.mareo; e.ev.push({ k: 'mareo', eq: t.eq }); }
      }
      return false;
    }
    const c = casilla(e, b.x, b.y);
    if (muro(c)) {
      if (b.tipo === 'gorda') { explotar(e, b, px, py); return false; }
      if (b.tipo === 'pollo' && b.reb < def.rebotes) {
        const mx = muro(casilla(e, b.x, py)), my = muro(casilla(e, px, b.y));
        const vx = Math.cos(b.a) * (mx || !my ? -1 : 1), vy = Math.sin(b.a) * (my || !mx ? -1 : 1);
        b.a = Math.atan2(vy, vx); b.x = px; b.y = py; b.reb++;
        e.ev.push({ k: 'rebote', x: r1(px), y: r1(py) }); continue;
      }
      romper(e, b.x, b.y); e.ev.push({ k: 'boom', x: r1(px), y: r1(py), r: 14 }); return false;
    }
  }
  return true;
}

/* ── un paso de simulación. trip[eq] = {cargador, vigia} dice qué puestos extra tienen a alguien conectado ── */
export function paso(e, dt, trip) {
  e.t += dt;
  if (e.fin !== null) e.fin += dt;
  else {
    e.queda -= dt;
    if (e.queda <= 0) {
      if (!e.subita) { e.subita = true; e.queda = B.subita; e.previo = e.tanques.map(t => t.hp); for (const t of e.tanques) t.hp = Math.min(t.hp, B.vidaSubita); e.ev.push({ k: 'subita' }); }
      else { const n = t => t.hp * 1000 + e.previo[t.eq], l = e.tanques.filter(t => t.hp > 0).sort((a, b) => n(b) - n(a)); acabar(e, n(l[0]) > n(l[1]) ? l[0].eq : -1); }
    }
  }
  for (const t of e.tanques) {
    const tr = trip[t.eq]; t.hayVigia = tr.vigia;
    if (t.hp <= 0) { t.caido = (t.caido || 0) + dt; continue; }
    /* orugas */
    let { i, d } = t.ent; if (t.mareo > 0) { t.mareo -= dt; [i, d] = [-i, -d]; }
    if (Math.abs(i - d) < .14) i = d = (i + d) / 2;       // ayuda para ir recto
    if (t.mod.oi) i *= .3; if (t.mod.od) d *= .3;
    if (t.tTurbo > 0) t.tTurbo -= dt; else if (tr.cargador) t.turbo = Math.min(1, t.turbo + dt / B.turboCarga);
    const f = (t.tTurbo > 0 ? B.turboFuerza : 1) * (casilla(e, t.x, t.y) === 'l' ? .5 : 1), s = Math.min(1, dt * 7);
    t.vi += (i - t.vi) * s; t.vd += (d - t.vd) * s;
    const v = (t.vi + t.vd) / 2 * B.velocidad * f;
    t.a = norm(t.a + (t.vi - t.vd) * B.giro * dt);
    const ax = t.x, ay = t.y;
    t.x += Math.cos(t.a) * v * dt; t.y += Math.sin(t.a) * v * dt;
    t.tChoque -= dt;
    const borde = t.x < B.radio || t.y < B.radio || t.x > W - B.radio || t.y > H - B.radio;
    if (sacarDeMuros(e, t) || borde) {
      const real = Math.hypot(t.x - ax, t.y - ay) / dt;
      if (Math.abs(v) > 30 && real < Math.abs(v) * .6 && t.tChoque <= 0) { t.st.choques++; e.ev.push({ k: 'choque', eq: t.eq }); }
      if (Math.abs(v) > 30) t.tChoque = .8;
    }
    /* torreta */
    const g = t.ent.g; t.to = norm(t.to + Math.sign(g) * Math.abs(g) ** 1.7 * B.torreta * (t.mod.to ? .3 : 1) * dt);
    /* carga y calor */
    t.traba = Math.max(0, t.traba - dt); t.rev = Math.max(0, t.rev - dt);
    if (tr.cargador) {
      if (t.paso === 1.5 && (t.t += dt) >= BALAS[t.bala].empuje) { t.paso = 2; t.t = 0; }
      t.calor = Math.max(0, t.calor - (t.sopla ? B.calorSopla : B.calorBaja) * dt);
      if (t.sobre && t.calor <= B.calorVuelve) { t.sobre = false; e.ev.push({ k: 'frio', eq: t.eq }); }
    } else {
      t.calor = 0; t.sobre = t.sopla = false;
      if (t.paso !== 3 && (t.t += dt) >= B.recargaAuto) { t.paso = 3; t.t = 0; t.bala = t.extra > 0 ? (t.extra--, 'gorda') : 'clasica'; e.ev.push({ k: 'listo', eq: t.eq }); }
    }
    /* módulos rotos */
    for (const m in t.mod) if (t.mod[m]) {
      t.mod[m] += dt;
      if (t.mod[m] > (tr.cargador ? B.reparaSoloConMecanico : B.reparaSolo) || (m === 'ra' && !tr.vigia)) { t.mod[m] = 0; if (t.sel === m) t.prog = 0; e.ev.push({ k: 'arreglado', eq: t.eq, m }); }
    }
    t.bloq = Math.max(0, t.bloq - dt);
    /* radar y alerta de ruido */
    const antes = t.barrido, giro = dt * TAU / B.radarVuelta; t.barrido = (t.barrido + giro) % TAU;
    if (!t.mod.ra && tr.vigia) for (const o of rivales(e, t.eq)) {
      const ang = Math.atan2(o.y - t.y, o.x - t.x), oculto = casilla(e, o.x, o.y) === 'v' && Math.hypot(o.x - t.x, o.y - t.y) > B.matorral, pasa = (norm(ang - antes) + TAU) % TAU <= giro;
      if ((pasa && !oculto) || e.subita) { t.blips[o.eq] = { x: r1(o.x), y: r1(o.y), t: e.t }; if (pasa) e.ev.push({ k: 'ping', eq: t.eq }); }
    }
    const o = cercano(e, t.eq);
    if (o && (t.tAlerta -= dt) <= 0) {
      t.tAlerta = B.alertaCada; const dist = Math.hypot(o.x - t.x, o.y - t.y);
      t.alerta = { rel: r3(norm(Math.atan2(o.y - t.y, o.x - t.x) - t.a)), d: dist < 260 ? 0 : dist < 560 ? 1 : 2, t: e.t }; if (!tr.vigia) e.ev.push({ k: 'ruido', eq: t.eq });
    }
    /* cajas */
    e.cajas = e.cajas.filter(c => {
      if (Math.hypot(c.x - t.x, c.y - t.y) > B.radio + 13) return true;
      if (c.c === 'kit') t.hp = Math.min(e.subita ? B.vidaSubita : B.vida, t.hp + 20);
      else if (tr.cargador) { t.cupo.gorda += 2; t.cupo.pollo += 2; } else t.extra += 2;
      t.st.cajas++; e.ev.push({ k: 'caja', eq: t.eq, c: c.c, x: c.x, y: c.y }); return false;
    });
  }
  /* tanque contra tanque */
  e.tanques.forEach((p, k) => { for (const q of e.tanques.slice(k + 1)) {
    if (p.hp <= 0 || q.hp <= 0) continue; const dx = q.x - p.x, dy = q.y - p.y, dd = Math.hypot(dx, dy) || 1;
    if (dd < B.radio * 2) { const f = (B.radio * 2 - dd) / 2 / dd; p.x -= dx * f; p.y -= dy * f; q.x += dx * f; q.y += dy * f; sacarDeMuros(e, p); sacarDeMuros(e, q); }
  } });
  e.balas = e.balas.filter(b => moverBala(e, b, dt));
  if ((e.tCaja -= dt) <= 0) {
    e.tCaja = B.cajaCada;
    if (e.cajas.length < B.cajasMax) for (let k = 0; k < 60; k++) {
      const x = ((Math.random() * ANCHO | 0) + .5) * C, y = ((Math.random() * ALTO | 0) + .5) * C;
      if (muro(casilla(e, x, y)) || e.tanques.some(t => Math.hypot(t.x - x, t.y - y) < 150) || e.cajas.some(c => c.x === x && c.y === y)) continue;
      e.cajas.push({ id: e.id++, x, y, c: Math.random() < .5 ? 'kit' : 'muni' }); break;
    }
  }
}

/* ── lo que hace cada puesto. humano = hay un cargador de verdad ── */
export function accion(e, eq, rol, m, { fuerza = 1, cargador = false } = {}) {
  const t = e.tanques[eq]; if (!t || t.hp <= 0 || e.fin !== null) return;
  if (rol === 'piloto') { t.ent.i = num(m.i) * fuerza; t.ent.d = num(m.d) * fuerza; }
  else if (rol === 'artillero') {
    if (m.g !== undefined) t.ent.g = num(m.g) * (fuerza < 1 ? .7 : 1);
    if (m.fuego) disparar(e, t, cargador);
  } else if (rol === 'cargador') {
    if (m.sopla !== undefined) t.sopla = !!m.sopla;
    taller(e, t, eq, m);
    if (t.sopla) return;
    if (m.abrir && t.paso === 0) { t.paso = 1; e.ev.push({ k: 'clanc', eq }); }
    else if (m.meter && t.paso === 1 && Object.hasOwn(BALAS, m.meter) && (m.meter === 'clasica' || t.cupo[m.meter] > 0)) {
      t.bala = m.meter; if (m.meter !== 'clasica') t.cupo[m.meter]--; t.paso = 1.5; t.t = 0; e.ev.push({ k: 'clanc', eq });
    } else if (m.cerrar && t.paso === 2) { t.paso = 3; e.ev.push({ k: 'listo', eq }); }
  }
}
/* el mismo cargador atiende el taller: llave, parches y turbo */
function taller(e, t, eq, m) {
  if (m.turbo && t.turbo >= 1) { t.turbo = 0; t.tTurbo = B.turboDura; e.ev.push({ k: 'turbo', eq }); }
  if (m.sel && (m.sel === 'casco' || Object.hasOwn(MODULOS, m.sel)) && m.sel !== t.sel) { t.sel = m.sel; t.prog = 0; }
  if (m.golpe && t.bloq <= 0 && e.t - t.tGolpe > .02) {
    t.tGolpe = e.t;
    if (t.sel === 'casco') {
      if (t.parche >= B.parcheMax || t.hp >= B.vida || e.subita) return;
      if (++t.prog >= B.golpesParche) { t.prog = 0; t.hp = Math.min(B.vida, t.hp + 2); t.parche += 2; }
    } else if (!t.mod[t.sel]) { t.bloq = B.bloqueoMal; t.prog = 0; t.st.mal++; e.ev.push({ k: 'falla', eq }); }
    else if (++t.prog >= B.golpesArreglo) { t.mod[t.sel] = 0; t.prog = 0; t.st.arreglos++; e.ev.push({ k: 'arreglado', eq, m: t.sel }); }
  }
}
function disparar(e, t, cargador) {
  if (t.traba > 0) return;
  if (t.paso !== 3 || t.sobre) {
    if (cargador) { t.traba = B.trabaClic; t.st.clics++; } // con cargador humano, disparar sin preguntar cuesta
    e.ev.push({ k: 'clic', eq: t.eq }); return;
  }
  const a = t.a + t.to, L = B.radio + 9; let x = t.x + Math.cos(a) * L, y = t.y + Math.sin(a) * L;
  if (muro(casilla(e, x, y))) { x = t.x; y = t.y; }
  e.balas.push({ id: e.id++, x, y, a, eq: t.eq, tipo: t.bala, reb: 0 });
  t.st.tiros++; if (t.bala === 'pollo') t.st.pollos++;
  e.ev.push({ k: 'tiro', eq: t.eq, x: r1(x), y: r1(y), a: r3(a), tipo: t.bala });
  t.paso = 0; t.t = 0; t.rev = 1.6;
  if (cargador) { t.calor += B.calorTiro; if (t.calor >= 100) { t.calor = 100; t.sobre = true; e.ev.push({ k: 'calor', eq: t.eq }); } }
}

/* ── MODO PRUEBA (temporal): fuerza una situación en el tanque eq ── */
export function truco(e, eq, que) {
  const t = e.tanques[eq], o = cercano(e, eq); if (e.fin !== null || t.hp <= 0 || !o) return;
  if (que === 'golpe') herir(e, t, 18, o.eq, t.x + Math.cos(t.a + 1.6) * B.radio, t.y + Math.sin(t.a + 1.6) * B.radio);
  else if (que === 'roto') { const l = Object.keys(t.mod).filter(m => !t.mod[m] && (m !== 'ra' || t.hayVigia)); if (l.length) { const m = l[Math.random() * l.length | 0]; t.mod[m] = .01; e.ev.push({ k: 'roto', eq, m }); } }
  else if (que === 'mareo') { t.mareo = B.mareo; e.ev.push({ k: 'mareo', eq }); }
  else if (que === 'calor') { t.calor = 100; t.sobre = true; e.ev.push({ k: 'calor', eq }); }
  else if (que === 'cajas') {
    const l = []; for (let i = 0; i < ANCHO * ALTO; i++) { const x = (i % ANCHO + .5) * C, y = ((i / ANCHO | 0) + .5) * C, d = Math.hypot(x - t.x, y - t.y); if (d > 50 && d < 130 && !muro(e.filas[i]) && hayLinea(e, t.x, t.y, x, y)) l.push([x, y]); }
    for (const c of ['kit', 'muni']) if (l.length) { const [x, y] = l.splice(Math.random() * l.length | 0, 1)[0]; e.cajas.push({ id: e.id++, x, y, c }); }
  } else if (que === 'subita') { if (!e.subita) e.queda = 0; }
  else if (que === 'ganar' || que === 'perder') for (const p of que === 'ganar' ? rivales(e, eq) : [t]) herir(e, p, 999, p === t ? o.eq : eq, p.x, p.y);
}

/* ── lo que ve cada rol: el anfitrión filtra, así un celular nunca recibe lo que su puesto no debe saber ── */
const pose = t => [t.eq, r1(t.x), r1(t.y), r3(t.a), r3(t.to)];
const verBala = b => [b.id, r1(b.x), r1(b.y), r3(b.a), b.tipo];
const verCaja = c => [c.x, c.y, c.c];
export function vista(e, eq, rol, tr, arena) {
  const s = { hp: e.tanques.map(t => t.hp), q: Math.ceil(Math.max(0, e.queda)), sb: e.subita ? 1 : 0, vm: e.vm };
  if (rol === 'pantalla') {
    s.en = e.tanques.filter(t => t.hp > 0 && (arena === 'todo' || t.rev > 0 || e.fin !== null)).map(pose);
    s.ba = e.balas.map(verBala); s.ca = e.cajas.map(verCaja);
    s.es = e.tanques.map(t => ({ ca: t.sobre ? 'sobre' : t.paso === 3 ? 'listo' : 'carga', ro: Object.keys(t.mod).filter(m => t.mod[m]), tu: t.tTurbo > 0 ? 1 : 0, ma: t.mareo > 0 ? 1 : 0 }));
    return s;
  }
  const t = e.tanques[eq], dist = (x, y) => Math.hypot(x - t.x, y - t.y);
  const ven = cumple => rivales(e, eq).filter(o => cumple(o) && !(casilla(e, o.x, o.y) === 'v' && dist(o.x, o.y) > B.matorral) && hayLinea(e, t.x, t.y, o.x, o.y)).map(pose);
  if (rol === 'piloto') {
    const R = B.vistaPiloto; s.yo = pose(t);
    s.en = ven(o => dist(o.x, o.y) < R);
    s.ba = e.balas.filter(b => dist(b.x, b.y) < R).map(verBala); s.ca = e.cajas.filter(c => dist(c.x, c.y) < R && hayLinea(e, t.x, t.y, c.x, c.y)).map(verCaja);
    s.ro = ['oi', 'od'].filter(m => t.mod[m]); s.ma = t.mareo > 0 ? 1 : 0; s.tu = t.tTurbo > 0 ? 1 : 0;
    if (!tr.vigia && t.alerta) s.al = [t.alerta.rel, t.alerta.d, r1(e.t - t.alerta.t)];
  } else if (rol === 'artillero') {
    const a = t.a + t.to, dentro = (x, y, m = 0) => { const d = dist(x, y); return d < B.vistaMira && Math.abs(norm(Math.atan2(y - t.y, x - t.x) - a)) < B.anguloMira + m / Math.max(d, 1); };
    s.yo = pose(t); s.en = ven(o => dentro(o.x, o.y, B.radio));
    s.ba = e.balas.filter(b => dentro(b.x, b.y, 4)).map(verBala); s.ca = e.cajas.filter(c => dentro(c.x, c.y, 8) && hayLinea(e, t.x, t.y, c.x, c.y)).map(verCaja);
    s.ro = t.mod.to ? ['to'] : [];
    s.cg = tr.cargador ? null : t.paso === 3 ? 1 : r3(t.t / B.recargaAuto); s.tb = r1(t.traba);
  } else if (rol === 'cargador') {
    s.ps = t.paso; s.pg = t.paso === 1.5 ? r3(t.t / BALAS[t.bala].empuje) : 0; s.bl = t.bala; s.mu = [t.cupo.gorda, t.cupo.pollo]; // ojo: «cu» es la cuenta regresiva
    s.co = Math.round(t.calor); s.so = t.sobre ? 1 : 0;
    s.nr = Object.values(t.mod).filter(Boolean).length; s.se = t.sel; s.pr = r3(t.prog / (t.sel === 'casco' ? B.golpesParche : B.golpesArreglo));
    s.bq = r1(t.bloq); s.tu = r3(t.turbo); s.tt = t.tTurbo > 0 ? 1 : 0; s.pa = t.parche >= B.parcheMax ? 1 : 0;
  } else if (rol === 'vigia') {
    s.yo = pose(t); s.rr = t.mod.ra ? 1 : 0; s.bd = r3(t.barrido);
    s.bp = t.mod.ra ? [] : rivales(e, eq).filter(o => t.blips[o.eq]).map(o => { const b = t.blips[o.eq]; return [b.x, b.y, r1(e.t - b.t), o.eq]; }); s.ca = t.mod.ra ? [] : e.cajas.map(verCaja);
    const R = B.vistaBinocular; s.en = ven(o => dist(o.x, o.y) < R); s.ba = e.balas.filter(b => dist(b.x, b.y) < R).map(verBala);
  }
  return s;
}

/* Eventos (sonidos, golpes, chispas) que le llegan a cada puesto. */
export function eventosPara(evs, eq, rol, tr) {
  if (rol === 'pantalla') return evs;
  const out = [];
  for (const v of evs) {
    const mio = v.eq === eq;
    if (v.k === 'subita' || v.k === 'muerto' || v.k === 'impacto') out.push(v);
    else if (v.k === 'tiro') out.push(mio ? v : { k: 'tiroLejos' });
    else if (v.k === 'boom' || v.k === 'rebote') { if (rol === 'artillero' || rol === 'piloto' || rol === 'vigia') out.push(v); }
    else if (!mio) continue;
    else if (v.k === 'roto') out.push({ k: 'roto' });
    else if (v.k === 'ping') { if (rol === 'vigia') out.push({ k: 'ping' }); }
    else if (v.k === 'listo' || v.k === 'calor' || v.k === 'frio' || v.k === 'clanc') { if (rol === (tr.cargador ? 'cargador' : 'artillero')) out.push({ k: v.k }); }
    else if (v.k === 'ruido') { if (rol === 'piloto') out.push(v); }
    else if (v.k === 'falla') { if (rol === 'cargador') out.push(v); }
    else out.push({ k: v.k, c: v.c });
  }
  return out;
}

/* índice de la clave (reloj o animal) para un ángulo relativo al frente */
export const sector = (rel, n) => ((Math.round(rel / (TAU / n)) % n) + n) % n;
/* coordenada tipo «C4» (cuadros de 2×2 casillas) */
export const coord = (x, y) => 'ABCDEFGHIJKLMNOPQR'[lim(x / (C * 2) | 0, 0, ANCHO / 2 - 1)] + (lim(y / (C * 2) | 0, 0, ALTO / 2 - 1) + 1);
