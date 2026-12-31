/* La sala vive en el celular anfitrión: puestos, rondas, reemplazos y envío de lo que ve cada quien. */
import { ROLES, OBLIGATORIOS, ROL, AJUSTES, AJUSTES_INI, B, ORDENES, RETOS, TRAGOS } from './config.js';
import { MAPAS } from './mapas.js';
import * as M from './motor.js';
import { robot } from './robots.js';

const azar = l => l[Math.random() * l.length | 0];
const PASO = 1 / 40;
const texto = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

export class Sala {
  constructor(cod, previo) {
    this.cod = cod; this.modo = null; this.jug = new Map(); this.aj = { ...AJUSTES_INI };
    this.fuera = []; this.fase = 'lobby'; this.pts = [0, 0]; this.ronda = 0; this.e = null; this.pausa = null; this.resumen = null; this.mapas = [];
    this.prueba = null; this.orden = null; this.cuenta = 0; this.resto = 0; this.antes = performance.now(); this.n = 0; this.vista = {};
    if (previo) this.restaurar(previo);
    this.reloj = setInterval(() => this.tic(), 1000 / 40);
  }

  get eqs() { return Array.from({ length: this.aj.equipos }, (_, i) => i); }
  /* ── memoria: si el anfitrión recarga la página, la partida sigue donde estaba ── */
  guardar() {
    const j = [...this.jug.values()].filter(j => !j.bot).map(({ id, n, eq, rol }) => ({ id, n, eq, rol }));
    return { fuera: this.fuera, prueba: this.prueba, cod: this.cod, hora: Date.now(), jug: j, aj: this.aj, fase: this.fase, pts: this.pts, ronda: this.ronda, resumen: this.resumen, mapas: this.mapas, e: this.e && this.fase === 'juego' ? { ...this.e, ev: [] } : null };
  }
  restaurar(p) {
    for (const j of p.jug) if (!j.rol || j.rol === 'pantalla' || ROLES.includes(j.rol)) this.jug.set(j.id, { ...j, enlace: null, cae: Date.now(), ev: [] });
    Object.assign(this, { aj: { ...AJUSTES_INI, ...p.aj }, pts: p.pts, ronda: p.ronda, resumen: p.resumen, mapas: p.mapas, fase: p.fase, e: p.e, prueba: p.prueba || null, fuera: p.fuera || [] });
    if (this.e && !this.e.tanques[0].blips) { this.e = null; } // guardada con una versión anterior
    if (this.fase === 'cuenta' || (this.fase === 'juego' && !p.e)) this.fase = 'lobby';
    if (this.fase === 'juego') this.pausa = 'anfitrion';
  }

  /* ── entradas y salidas ── */
  conectar(enlace, esHost = false) {
    let j = null;
    enlace.alMensaje = m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hola' && !j) {
        const id = texto(m.id, 24); if (!id) return;
        j = this.jug.get(id) || { id, eq: -1, rol: null, ev: [] };
        if (j.enlace && j.enlace !== enlace) { const v = j.enlace; j.enlace = null; v.alCerrar = null; v.enviar({ t: 'fuera' }); setTimeout(() => v.cerrar(), 300); }
        j.enlace = enlace; j.n = texto(m.n, 12) || 'Soldado'; j.cae = 0; j.ev = []; j.vm = 0; j.host = esHost;
        if (esHost && !j.rol) j.rol = 'pantalla';
        this.jug.set(id, j); this.cambio();
      } else if (j && j.enlace === enlace) this.mensaje(j, m, esHost);
    };
    enlace.alCerrar = () => { if (j && j.enlace === enlace) { j.enlace = null; j.cae = Date.now(); this.soltar(j); this.cambio(); } };
  }
  mensaje(j, m, esHost) {
    if (m.t === 'in') return this.entrada(j, m);
    if (m.t === 'nombre') { j.n = texto(m.n, 12) || j.n; return this.cambio(); }
    if (m.t === 'sentar') return this.sentar(j, m.eq, m.rol);
    if (m.t === 'parar') { this.soltar(j); j.rol = null; j.eq = -1; return this.cambio(); }
    if (!esHost) return;
    if (m.t === 'ajuste' && Object.hasOwn(AJUSTES, m.k) && AJUSTES[m.k].op.some(o => o[0] === m.v)) { if (m.k === 'equipos') { if (this.fase !== 'lobby') return; this.equipos(m.v); } else this.aj[m.k] = m.v; this.cambio(); }
    else if (m.t === 'iniciar' && this.fase === 'lobby' && !this.falta().length) { this.pts = this.eqs.map(() => 0); this.ronda = 0; this.nueva(); }
    else if (m.t === 'seguir' && this.fase === 'fin') { if (this.falta().length) return; if (this.resumen.final) { this.pts = this.eqs.map(() => 0); this.ronda = 0; } if (this.aj.rotar) this.rotar(); this.nueva(); }
    else if (m.t === 'prueba') this.probar(j, m);
    else if (m.t === 'lobby') { this.prueba = null; this.fase = 'lobby'; this.e = null; this.pausa = null; this.resumen = null; this.cambio(); }
    else if (m.t === 'pausa' && this.fase === 'juego') { this.pausa = this.pausa ? null : 'anfitrion'; this.cambio(); }
  }
  equipos(n) { this.aj.equipos = n; this.pts = this.eqs.map(() => 0); for (const j of [...this.jug.values()]) if (j.eq >= n) { if (j.bot) this.jug.delete(j.id); else { j.eq = -1; j.rol = null; } } }
  ocupa(eq, rol) { return [...this.jug.values()].find(j => j.eq === eq && j.rol === rol); }
  vivo(eq, rol) { const j = this.ocupa(eq, rol); return !!(j && j.enlace); }
  abierto(eq, rol, sin) { // los puestos extra se abren cuando el equipo ya tiene piloto y artillero
    return !!this.prueba || OBLIGATORIOS.includes(rol) || OBLIGATORIOS.every(r => { const o = this.ocupa(eq, r); return o && o !== sin; });
  }
  sentar(j, eq, rol) {
    if (rol === 'pantalla') { this.soltar(j); j.eq = -1; j.rol = rol; j.vm = 0; return this.cambio(); }
    if (!this.eqs.includes(eq) || !ROLES.includes(rol)) return;
    const o = this.ocupa(eq, rol);
    if ((o && o !== j && o.enlace && !o.bot) || !this.abierto(eq, rol, j)) return this.cambio();
    if (o && o.bot) { this.jug.delete(o.id); this.soltar(o); } else if (o && o !== j) { o.rol = null; o.eq = -1; }
    this.soltar(j); j.eq = eq; j.rol = rol; j.vm = 0; j.ev = []; this.cambio();
  }
  /* ── modo prueba (temporal): un solo celular y robots en lo demás ── */
  probar(j, m) {
    if (m.v === false) return this.mensaje(j, { t: 'lobby' }, true);
    if (m.v) {
      this.prueba = { enemigo: 'quieto', infinita: true, extras: false, equipos: this.aj.equipos }; this.pts = this.eqs.map(() => 0); this.ronda = 0;
      if (j.eq < 0) { const o = this.ocupa(0, 'piloto'); if (o && o.enlace) return; this.sentar(j, 0, 'piloto'); }
      this.rellenar(); return this.nueva();
    }
    if (!this.prueba) return;
    for (const k in m.set || {}) if (Object.hasOwn(this.prueba, k)) this.prueba[k] = m.set[k];
    if (m.set && [2, 3, 4].includes(m.set.equipos) && m.set.equipos !== this.aj.equipos) { this.equipos(m.set.equipos); this.rellenar(); return this.nueva(); }
    if (m.haz === 'otra') return this.nueva();
    if (m.haz && this.e && this.fase === 'juego') { if (m.haz === 'orden') { this.orden = null; this.tOrden = 0; this.forzar = true; } else M.truco(this.e, Math.max(0, j.eq), m.haz); }
    this.cambio();
  }
  rellenar() {
    for (const b of [...this.jug.values()]) if (b.bot && (!this.prueba || (!this.prueba.extras && !OBLIGATORIOS.includes(b.rol)))) { this.jug.delete(b.id); this.soltar(b); }
    if (!this.prueba) return;
    for (const eq of this.eqs) for (const rol of this.prueba.extras ? ROLES : OBLIGATORIOS) if (!this.ocupa(eq, rol)) {
      const id = 'robot' + (this.nBot = (this.nBot || 0) + 1); this.jug.set(id, { id, n: 'Robot', eq, rol, bot: true, mem: {}, ev: [], enlace: { enviar() { }, cerrar() { }, lleno: () => true } });
    }
  }
  robots() {
    for (const j of this.jug.values()) if (j.host && j.eq >= 0) this.mio = j.eq;
    for (const b of this.jug.values()) if (b.bot) {
      if (b.eq !== (this.mio || 0) && this.prueba.enemigo === 'quieto') this.soltar({ eq: b.eq, rol: b.rol });
      else robot(this.e, b.eq, b.rol, b.mem, this.vivo(b.eq, 'cargador'));
    }
    if (this.prueba.infinita && !this.e.subita && this.e.fin === null) { this.e.queda = B.tiempo; for (const t of this.e.tanques) if (t.hp > 0 && t.hp <= 36) t.hp = B.vida; }
  }

  soltar(j) { // nadie deja una palanca pegada al irse
    if (!this.e || j.eq < 0) return; const t = this.e.tanques[j.eq];
    if (j.rol === 'cargador') t.sopla = false;
    if (j.rol === 'piloto' || !this.vivo(j.eq, 'piloto')) t.ent.i = t.ent.d = 0;
    if (j.rol === 'artillero' || !this.vivo(j.eq, 'artillero')) t.ent.g = 0;
  }
  falta() {
    const f = []; for (const eq of this.eqs) for (const r of OBLIGATORIOS) if (!this.vivo(eq, r)) f.push([eq, r]); return f;
  }
  /* quién cubre a un piloto o artillero caído: primero el puesto con las manos más libres */
  respaldo(eq) {
    const libres = ['vigia', 'cargador', 'artillero', 'piloto'].map(r => this.ocupa(eq, r)).filter(j => j && j.enlace), r = {};
    for (const q of OBLIGATORIOS) if (!this.vivo(eq, q) && libres.length) r[q] = libres.length > 1 ? libres.shift() : libres[0];
    return r;
  }
  trip(eq) { return { cargador: this.vivo(eq, 'cargador'), vigia: this.vivo(eq, 'vigia') }; }

  entrada(j, m) {
    if (this.fase !== 'juego' || this.pausa || j.eq < 0 || !this.e) return;
    const op = { cargador: this.vivo(j.eq, 'cargador') };
    j.ultima = performance.now();
    if (m.r === j.rol) M.accion(this.e, j.eq, j.rol, m, op);
    else if (OBLIGATORIOS.includes(m.r) && this.respaldo(j.eq)[m.r] === j) M.accion(this.e, j.eq, m.r, m, { ...op, fuerza: B.respaldo });
  }

  /* ── rondas ── */
  nueva() {
    if (!this.mapas.length) this.mapas = MAPAS.map((_, i) => i).sort(() => Math.random() - .5);
    this.ronda++; this.e = M.crear(this.mapas.pop(), this.aj.equipos, this.eqs.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(x => x[1])); this.fuera = []; this.fase = 'cuenta'; this.cuenta = this.prueba ? 2 : this.ronda === 1 ? 7 : 5; this.pausa = null; this.resumen = null;
    this.orden = null; this.tOrden = 16; for (const j of this.jug.values()) { j.vm = 0; j.ev = []; }
    this.cambio();
  }
  rotar() {
    for (const eq of this.eqs) {
      const g = ROLES.map(r => this.ocupa(eq, r)).filter(j => j && j.enlace), p = g.map(j => j.rol);
      g.forEach((j, i) => { j.rol = p[(i + 1) % p.length]; });
    }
  }
  terminar() {
    const { gana, tanques } = this.e; if (gana >= 0) this.pts[gana]++;
    const final = gana >= 0 && this.pts[gana] >= this.aj.puntos, med = [];
    const quien = (eq, r) => { const j = this.ocupa(eq, r); return j ? j.n : ROL[r].nombre; };
    const mayor = (k, r, min, f) => { const l = tanques.map(t => t.st[k]), v = Math.max(...l), eq = l.indexOf(v); if (v >= min) med.push({ eq, txt: f(quien(eq, r), v) }); };
    mayor('choques', 'piloto', 2, (n, v) => `${n} chocó ${v} veces. Brevete anulado.`);
    mayor('clics', 'artillero', 1, (n, v) => `${n} disparó sin bala ${v} ${v > 1 ? 'veces' : 'vez'}. ¡Pregunta primero!`);
    mayor('propios', 'artillero', 1, n => `${n} le dio a su propio tanque. Condecorado por error.`);
    mayor('mal', 'cargador', 2, (n, v) => `${n} arregló ${v} veces lo que no estaba roto.`);
    mayor('pollos', 'cargador', 2, (n, v) => `${n} mandó ${v} pollos al frente.`);
    for (const t of tanques) if (t.st.tiros >= 3) med.push({ eq: t.eq, txt: `${quien(t.eq, 'artillero')}: ${t.st.aciertos} de ${t.st.tiros} disparos dieron en el blanco.` });
    mayor('arreglos', 'cargador', 1, (n, v) => `${n} hizo ${v} ${v > 1 ? 'reparaciones' : 'reparación'} bajo fuego.`);
    const c = this.aj.castigo;
    this.resumen = { gana, final, med: med.slice(0, 4), castigo: gana < 0 ? (c === 'nada' ? null : 'Empate: todos los equipos se dan la mano y piden perdón.') : c === 'reto' ? azar(RETOS) : c === 'trago' ? azar(TRAGOS) : null };
    this.fase = 'fin'; this.orden = null; this.cambio();
  }

  /* ── reloj ── */
  tic() {
    const h = performance.now(), dt = Math.min(.25, (h - this.antes) / 1000); this.antes = h; this.n++;
    for (const j of this.jug.values()) if (!j.enlace && !j.host && this.fase === 'lobby' && Date.now() - j.cae > 12000) { this.jug.delete(j.id); this.cambio(); }
    if (this.fase === 'cuenta') { this.cuenta -= dt; if (this.cuenta <= 0) { this.fase = 'juego'; this.cambio(); } }
    if (this.fase === 'juego') {
      const solo = this.eqs.find(eq => this.e.tanques[eq].hp > 0 && !ROLES.some(r => this.vivo(eq, r))); // un equipo entero sin señal: se espera
      if (solo !== undefined && !this.pausa) { this.pausa = 'equipo' + solo; this.cambio(); }
      else if (solo === undefined && this.pausa && this.pausa !== 'anfitrion') { this.pausa = null; this.cambio(); }
      if (!this.pausa) {
        const tr = this.eqs.map(q => this.trip(q)); if (this.prueba && this.n % 4 === 0) this.robots();
        for (const j of this.jug.values()) if (j.enlace && j.eq >= 0 && h - (j.ultima || h) > 900) { this.soltar(j); j.ultima = 0; } // celular congelado con la palanca puesta
        for (this.resto += dt; this.resto >= PASO; this.resto -= PASO) M.paso(this.e, PASO, tr);
        this.ordenes(dt);
        if (this.e.ev.length) { for (const j of this.jug.values()) if (j.enlace && j.rol && !j.bot) j.ev.push(...M.eventosPara(this.e.ev, j.eq, this.ve(j), tr[j.eq])); this.e.ev = []; }
        for (const t of this.e.tanques) if (t.caido > 2.4 && this.e.fin === null && !this.fuera.includes(t.eq)) { this.fuera.push(t.eq); this.cambio(); } // tanque perdido: su tripulación pasa a mirar la arena
        if (this.e.fin > 2.4) { this.enviarVistas(true); this.terminar(); }
      }
    }
    if (this.n % 2 === 0 && (this.fase === 'juego' || this.fase === 'cuenta')) this.enviarVistas();
    if (this.n % 40 === 0 && this.alGuardar && this.fase !== 'lobby') this.alGuardar(this.guardar());
  }
  ordenes(dt) {
    if (!this.aj.ordenes && !this.forzar) { this.orden = null; return; }
    if ((this.tOrden -= dt) <= 0) {
      if (this.orden) { this.orden = null; this.forzar = false; this.tOrden = B.ordenCada - B.ordenDura; }
      else { let o; do o = azar(ORDENES); while (o === this.ultOrden); this.orden = this.ultOrden = o; this.tOrden = B.ordenDura; for (const j of this.jug.values()) j.ev.push({ k: 'orden' }); }
    }
  }
  ve(j) { return this.fuera.includes(j.eq) ? 'pantalla' : j.rol; }
  enviarVistas(todo) {
    const re = this.eqs.map(q => this.respaldo(q)), tr = this.eqs.map(q => this.trip(q));
    for (const j of this.jug.values()) {
      if (!j.enlace || !j.rol || j.bot || (!todo && j.enlace.lleno())) continue;
      if (j.vm !== this.e.vm) { j.vm = this.e.vm; j.enlace.enviar({ t: 'mapa', filas: this.e.filas, nombre: MAPAS[this.e.mapa].nombre }); }
      const s = M.vista(this.e, j.eq, this.ve(j), tr[j.eq], this.fuera.includes(j.eq) ? 'todo' : this.aj.arena); s.t = 's';
      if (this.fase === 'cuenta') s.cu = Math.ceil(this.cuenta);
      if (this.orden) s.or = this.orden;
      if (j.eq >= 0 && !this.fuera.includes(j.eq)) { const c = OBLIGATORIOS.filter(q => re[j.eq][q] === j); if (c.length) s.re = c; }
      if (j.ev.length) { s.ev = j.ev; j.ev = []; }
      j.enlace.enviar(s);
    }
  }

  cambio() {
    this.rellenar();
    const jug = [...this.jug.values()].map(j => ({ id: j.id, n: j.n, eq: j.eq, rol: j.rol, ok: !!j.enlace }));
    const base = {
      t: 'sala', fuera: this.fuera, prueba: this.prueba, cod: this.cod, modo: this.modo, fase: this.fase, jug, aj: this.aj, pts: this.pts, ronda: this.ronda, falta: this.falta(), pausa: this.pausa, resumen: this.resumen,
      ext: this.eqs.map(eq => this.abierto(eq, 'cargador')), cub: this.eqs.map(eq => { const r = this.respaldo(eq), s = {}; for (const k in r) s[k] = r[k].n; return s; })
    };
    for (const j of this.jug.values()) if (j.enlace) { j.ultima = 0; j.enlace.enviar({ ...base, yo: j.id }); }
    if (this.alGuardar) this.alGuardar(this.guardar());
  }
  cerrar() { clearInterval(this.reloj); for (const j of this.jug.values()) if (j.enlace) { j.enlace.enviar({ t: 'fin' }); j.enlace.cerrar(); } }
}
