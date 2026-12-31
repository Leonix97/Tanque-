/* El juego completo. Vive en el celular anfitrión y no toca la pantalla: solo recibe mensajes y manda a cada quien lo suyo. */
import { CATEGORIAS } from './palabras.js';

export const MIN = 3, COLORES = ['#FFE600', '#2BFF88', '#21D4FD', '#FF7A00', '#FF6BB5', '#C9A2FF', '#FF5A4F', '#B6F000'];
export const AJUSTES = {
  tiempo: { t: 'Tiempo por ronda', op: [[0, 'Libre'], [120, '2 min'], [180, '3 min'], [300, '5 min']] },
  ayuda: { t: 'El impostor ve', op: [['nada', 'Nada'], ['categoria', 'La categoría']] },
  complices: { t: 'Si hay varios impostores', op: [[false, 'No se conocen'], [true, 'Se conocen']] }
};
const VACIAS = 3, T_VOTO = 75, T_CONTEO = 15;
export const maxImpostores = n => Math.max(1, Math.floor((n - 1) / 2));
export const llano = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '').replace(/^(el|la|los|las|un|una)(?=.{4})/, '');
const texto = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const azar = n => { const b = new Uint32Array(1); const tope = 4294967296 - 4294967296 % n; do crypto.getRandomValues(b); while (b[0] >= tope); return b[0] % n; };
export const barajar = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = azar(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };

export class Sala {
  constructor(cod, { previo = null, memoria = {} } = {}) {
    Object.assign(this, { cod, modo: null, jug: new Map(), fase: 'sala', quedan: null, empieza: null, ronda: 0, vacias: 0, palabra: null, cat: null, res: null, fin: null, partida: 0, quieren: new Set(), nBot: 0 });
    this.aj = { impostores: 1, cats: Object.keys(CATEGORIAS), propias: [], tiempo: 0, ayuda: 'nada', complices: false, ...(memoria.aj || {}) };
    this.aj.cats = this.aj.cats.filter(c => Object.hasOwn(CATEGORIAS, c)); this.usadas = memoria.usadas || [];
    if (previo) this.restaurar(previo);
  }
  /* si el anfitrión recarga, la partida sigue */
  guardar() { const { cod, fase, quedan, empieza, ronda, vacias, palabra, cat, res, fin, partida, aj, usadas } = this; return { hora: Date.now(), cod, fase, quedan, empieza, ronda, vacias, palabra, cat, res, fin, partida, aj, usadas, jug: [...this.jug.values()].map(({ enlace, ...j }) => j) }; }
  restaurar(p) { const { jug, hora, ...x } = p; void hora; Object.assign(this, x); for (const j of jug) this.jug.set(j.id, { ...j, enlace: j.bot ? BOT : null, cae: Date.now() }); }

  /* ── conexiones ── */
  conectar(enlace, host = false) {
    let j = null;
    enlace.alMensaje = m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hola' && !j) {
        const id = texto(m.id, 24), n = texto(m.n, 14) || 'Sin nombre'; if (!id) return;
        /* mismo celular, o la misma persona que volvió desde otro navegador: recupera su puesto */
        j = this.jug.get(id) || (n !== 'Sin nombre' && [...this.jug.values()].find(q => !q.enlace && !q.host && llano(q.n) === llano(n)));
        if (!j) { j = { id, n: this.unico(n), pts: 0, juega: false, vivo: false, imp: false, color: this.color() }; this.jug.set(id, j); }
        if (j.enlace && j.enlace !== enlace) { const v = j.enlace; j.enlace = null; v.alCerrar = null; v.enviar({ t: 'fuera' }); setTimeout(() => v.cerrar(), 300); }
        j.enlace = enlace; j.host = host; j.cae = 0; this.cambio();
      } else if (j && j.enlace === enlace) this.mensaje(j, m);
    };
    enlace.alCerrar = () => { if (j && j.enlace === enlace) { j.enlace = null; j.cae = Date.now(); this.revisar(); this.cambio(); } };
  }
  unico(n, yo) { let x = n, k = 2; while ([...this.jug.values()].some(j => j !== yo && llano(j.n) === llano(x) && j.n)) x = n.slice(0, 12) + ' ' + k++; return x; }
  color() { const u = [...this.jug.values()].map(j => j.color); return COLORES.slice().sort((a, b) => u.filter(c => c === a).length - u.filter(c => c === b).length)[0]; }
  get todos() { return [...this.jug.values()]; }
  get vivos() { return this.todos.filter(j => j.vivo); }
  presentes(l) { return l.filter(j => j.enlace); }

  mensaje(j, m) {
    const f = this.fase;
    if (m.t === 'nombre' && f === 'sala') { const n = texto(m.n, 14); if (n) { j.n = this.unico(n, j); this.cambio(); } }
    else if (m.t === 'listo' && f === 'reparto' && j.juega && !j.listo) { j.listo = true; this.revisar(); this.cambio(); }
    else if (m.t === 'quiero' && f === 'charla' && j.vivo) { this.quieren.has(j.id) ? this.quieren.delete(j.id) : this.quieren.add(j.id); this.revisar(); this.cambio(); }
    else if (m.t === 'voto' && f === 'voto' && j.vivo) { const a = m.a === 'nadie' ? 'nadie' : this.vivos.find(q => q.id === m.a && q !== j) ? m.a : null; if (a) { j.voto = a; this.revisar(); this.cambio(); } }
    if (j.host) this.mando(j, m);
  }
  mando(j, m) { // solo el anfitrión
    const f = this.fase;
    if (m.t === 'ajuste' && f === 'sala') {
      if (m.k === 'impostores' && Number.isInteger(m.v)) this.aj.impostores = Math.max(1, Math.min(maxImpostores(this.presentes(this.todos).length), m.v));
      else if (m.k === 'cat' && Object.hasOwn(CATEGORIAS, m.v)) { const c = this.aj.cats; this.aj.cats = c.includes(m.v) ? c.filter(x => x !== m.v) : [...c, m.v]; }
      else if (m.k === 'todas') this.aj.cats = this.aj.cats.length === Object.keys(CATEGORIAS).length ? [] : Object.keys(CATEGORIAS);
      else if (m.k === 'propias') this.aj.propias = [...new Set(String(m.v).split(/[,\n]/).map(x => texto(x, 28)).filter(Boolean))].slice(0, 200);
      else if (Object.hasOwn(AJUSTES, m.k) && AJUSTES[m.k].op.some(o => o[0] === m.v)) this.aj[m.k] = m.v; else return;
      this.cambio();
    }
    else if (m.t === 'iniciar' && (f === 'sala' || f === 'final')) this.iniciar();
    else if (m.t === 'volver') { this.fase = 'sala'; this.quedan = null; this.res = this.fin = null; for (const q of this.todos) { q.juega = q.vivo = q.imp = false; if (q.bot && !this.robots) this.jug.delete(q.id); } this.cambio(); }
    else if (m.t === 'sacar' && m.id !== j.id) this.sacar(m.id);
    else if (m.t === 'robots') { for (const q of this.todos) if (q.bot) this.jug.delete(q.id); if (m.v) for (const n of ['Robotina', 'Tuercas', 'Chispa', 'Lata']) { const id = 'robot' + ++this.nBot; this.jug.set(id, { id, n, pts: 0, bot: true, enlace: BOT, color: this.color() }); } this.cambio(); }
    else if (m.t === 'saltar') { // destraba la fase en curso
      if (f === 'reparto') this.hablar(); else if (f === 'charla') this.votar(); else if (f === 'voto') this.contar(); else if (f === 'conteo') this.seguir();
    }
  }
  sacar(id) {
    const q = this.jug.get(id); if (!q) return; const v = q.enlace; q.enlace = null;
    if (v && !q.bot) { v.alCerrar = null; v.enviar({ t: 'sacado' }); setTimeout(() => v.cerrar(), 300); }
    if (this.fase === 'sala' || this.fase === 'final' || !q.juega) this.jug.delete(id);
    else { q.vivo = false; q.ido = true; if (this.empieza === q.id) this.sortear(); if (!this.gano() && this.fase !== 'conteo') this.revisar(); }
    this.cambio();
  }

  /* ── partida ── */
  elegir() {
    const l = [...this.aj.cats.flatMap(c => CATEGORIAS[c].l.map(p => [p, CATEGORIAS[c].n])), ...this.aj.propias.map(p => [p, 'Palabras propias'])]; if (!l.length) return false;
    let q = l.filter(([p]) => !this.usadas.includes(p)); if (!q.length) { const s = new Set(l.map(x => x[0])); this.usadas = this.usadas.filter(p => !s.has(p)); q = l.filter(([p]) => p !== this.palabra); if (!q.length) q = l; }
    /* primero se sortea la categoría, para que todas salgan parejo */
    const cs = [...new Set(q.map(x => x[1]))], c = cs[azar(cs.length)], r = q.filter(x => x[1] === c);[this.palabra, this.cat] = r[azar(r.length)]; this.usadas.push(this.palabra); return true;
  }
  iniciar() {
    const g = this.presentes(this.todos); if (g.length < MIN || !this.elegir()) return this.cambio();
    for (const j of this.todos) { if (!j.enlace && !j.host) { this.jug.delete(j.id); continue; } Object.assign(j, { juega: !!j.enlace, vivo: !!j.enlace, imp: false, listo: false, voto: null, ido: false, gano: 0, h: 0 }); }
    const n = Math.min(this.aj.impostores, maxImpostores(g.length)); for (const j of barajar(g).slice(0, n)) j.imp = true;
    Object.assign(this, { empieza: null, ronda: 0, vacias: 0, res: null, fin: null, fase: 'reparto', quedan: null }); this.partida++; this.cambio();
  }
  /* la ronda es hablada: la app solo sortea quién empieza y lleva el reloj */
  sortear() { const l = this.presentes(this.vivos), q = l.filter(j => j.id !== this.empieza); this.empieza = ((q.length ? q : l)[azar(Math.max(1, (q.length ? q : l).length))] || {}).id || null; }
  hablar() { this.ronda++; this.quieren.clear(); this.sortear(); this.ir('charla', this.aj.tiempo || null); }
  ir(f, t) { this.fase = f; this.quedan = t; for (const j of this.todos) j.h = 0; this.cambio(); }
  votar() { for (const j of this.todos) j.voto = null; this.ir('voto', T_VOTO); }
  contar() {
    const v = this.vivos.filter(j => j.voto).map(j => [j.id, j.voto]), c = {}; for (const [, a] of v) c[a] = (c[a] || 0) + 1;
    const m = Math.max(0, ...Object.values(c)), l = Object.keys(c).filter(k => c[k] === m), fuera = m && l.length === 1 && l[0] !== 'nadie' ? l[0] : null, q = fuera && this.jug.get(fuera);
    this.vacias = fuera ? 0 : this.vacias + 1; if (q) q.vivo = false;
    this.res = { v, fuera, imp: !!(q && q.imp), empate: l.length > 1, vacias: this.vacias, tope: VACIAS }; this.ir('conteo', T_CONTEO);
  }
  gano(porque) {
    const i = this.todos.filter(j => j.vivo && j.imp).length, n = this.todos.filter(j => j.vivo && !j.imp).length;
    if (!i) return this.terminar('inocentes', 'Sacaron a todos los impostores.'); if (i >= n) return this.terminar('impostores', i > 1 || n > 1 ? 'Ya son tantos como los inocentes.' : 'Quedó mano a mano y ya no hay cómo sacarlo.'); if (this.vacias >= VACIAS) return this.terminar('impostores', `Pasaron ${VACIAS} votaciones seguidas sin sacar a nadie.`); return false;
  }
  seguir() { if (!this.gano()) this.hablar(); }
  terminar(gana, porque) {
    for (const j of this.todos) if (j.juega) { const g = (gana === 'impostores') === !!j.imp; j.gano = g ? (j.imp ? 3 : 1) : 0; j.pts += j.gano; }
    this.fin = { gana, porque, palabra: this.palabra, cat: this.cat, imps: this.todos.filter(j => j.imp).map(j => j.id) }; this.ir('final', null); return true;
  }
  /* ¿ya respondieron todos los que están conectados? */
  revisar() {
    const f = this.fase, ok = (l, p) => { const c = this.presentes(l); return c.length > 0 && c.every(p); };
    if (f === 'reparto' && ok(this.todos.filter(j => j.juega), j => j.listo)) this.hablar();
    else if (f === 'charla' && this.quieren.size > this.presentes(this.vivos).length / 2) this.votar();
    else if (f === 'voto' && ok(this.vivos, j => j.voto)) this.contar();
  }
  tic(dt) {
    const h = Date.now(); if (this.fase === 'sala' || this.fase === 'final') { for (const j of this.todos) if (!j.enlace && !j.host && h - j.cae > 25000) { this.jug.delete(j.id); this.cambio(); } }
    for (const j of this.todos) if (j.bot) this.robot(j, dt);
    if (this.quedan === null) return; this.quedan -= dt; if (this.quedan > 0) return;
    const f = this.fase; if (f === 'charla') this.votar(); else if (f === 'voto') this.contar(); else if (f === 'conteo') this.seguir();
  }
  robot(j, dt) { // modo prueba: hace lo mínimo para que la partida avance con un solo celular
    if (!j.juega || (j.h = (j.h || 0) + dt) < 2.2) return; const f = this.fase; j.h = Math.random();
    if (f === 'reparto' && !j.listo) this.mensaje(j, { t: 'listo' });
    else if (f === 'voto' && j.vivo && !j.voto) { const l = this.vivos.filter(q => q !== j); this.mensaje(j, { t: 'voto', a: l[azar(l.length)].id }); }
  }

  /* ── lo que recibe cada quien. Los secretos ajenos nunca salen de aquí antes del final ── */
  cambio() {
    const n = this.presentes(this.todos).length, tope = maxImpostores(n), f = this.fase, abierto = f === 'final'; if (this.aj.impostores > tope && n >= MIN && f === 'sala') this.aj.impostores = tope;
    const base = {
      t: 'sala', cod: this.cod, modo: this.modo, fase: f, partida: this.partida, quedan: this.quedan, empieza: this.empieza, ronda: this.ronda, quieren: this.quieren.size, res: this.res, fin: this.fin, tope,
      aj: { ...this.aj, propias: this.aj.propias.length }, jug: this.todos.map(j => ({ id: j.id, n: j.n, color: j.color, ok: !!j.enlace, host: !!j.host, bot: !!j.bot, pts: j.pts, juega: !!j.juega, vivo: !!j.vivo, ido: !!j.ido, listo: !!j.listo, voto: !!j.voto, gano: j.gano || 0, imp: abierto ? !!j.imp : undefined }))
    };
    for (const j of this.todos) if (j.enlace && !j.bot) {
      const m = { ...base, yo: j.id }; if (f !== 'sala' && j.juega) {
        m.sec = j.imp ? { imp: true, cat: this.aj.ayuda === 'categoria' ? this.cat : null, com: this.aj.complices ? this.todos.filter(q => q.imp && q !== j).map(q => q.n) : [] } : { p: this.palabra };
        if (f === 'voto') m.miVoto = j.voto; if (f === 'charla') m.quiero = this.quieren.has(j.id);
      }
      if (j.host) m.propias = this.aj.propias; j.enlace.enviar(m);
    }
    if (this.alGuardar) this.alGuardar(this.guardar());
  }
}
const BOT = { enviar() { }, cerrar() { } };
