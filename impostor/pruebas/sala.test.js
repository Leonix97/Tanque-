/* node pruebas/sala.test.js — reglas, secretos y miles de partidas al azar. */
import assert from 'node:assert';
import { Sala, maxImpostores } from '../js/sala.js';
import { CATEGORIAS } from '../js/palabras.js';
let total = 0; const vistas = new Map(); for (const [k, c] of Object.entries(CATEGORIAS)) { assert(c.l.length >= 25, k + ' ' + c.l.length); for (const p of c.l) { assert(p.length <= 24, p); if (vistas.has(p)) console.log('repetida', p, k, vistas.get(p)); vistas.set(p, k); total++; } }
console.log(total, 'palabras en', Object.keys(CATEGORIAS).length, 'categorías');
const armar = (n, aj = {}) => { const s = new Sala('TEST22'), g = []; Object.assign(s.aj, aj); for (let i = 0; i < n; i++) { const e = { cerrar() { }, enviar(m) { if (m.t === 'sala') c.m = JSON.parse(JSON.stringify(m)); } }, c = { e, id: 'j' + i, di: m => e.alMensaje(m) }; s.conectar(e, i === 0); c.di({ t: 'hola', id: c.id, n: 'Jug' + i }); g.push(c); } return [s, g]; };
{ const [s, g] = armar(2); g[0].di({ t: 'iniciar' }); assert.equal(s.fase, 'sala'); }
assert.deepEqual([3, 4, 5, 6, 7, 10].map(maxImpostores), [1, 1, 2, 2, 3, 4]);
{ // un invitado no puede mandar; nombres repetidos se distinguen
  const [s, g] = armar(4); g[1].di({ t: 'iniciar' }); assert.equal(s.fase, 'sala'); g[1].di({ t: 'nombre', n: 'jug0' }); assert.equal(s.jug.get('j1').n, 'jug0 2'); g[0].di({ t: 'ajuste', k: 'impostores', v: 9 }); assert.equal(s.aj.impostores, 1);
  g[0].di({ t: 'iniciar' }); s.jug.get('j2').enlace = null; const e = { cerrar() { }, enviar(m) { e.m = m; } }; s.conectar(e); e.alMensaje({ t: 'hola', id: 'otro', n: 'Jug2' }); assert.equal(e.m.yo, 'j2', 'vuelve a su puesto aunque cambie de navegador'); assert(e.m.sec);
}
const azar = n => Math.random() * n | 0, cuenta = { inocentes: 0, impostores: 0 }, _ = 0;
for (let k = 0; k < 600; k++) {
  const n = 3 + azar(8), ayuda = ['nada', 'categoria'][azar(2)], [s, g] = armar(n, { impostores: 1 + azar(maxImpostores(n)), ayuda, complices: !!azar(2) });
  g[0].di({ t: 'iniciar' }); assert.equal(s.fase, 'reparto'); let pasos = 0, fa = '';
  const revisa = () => { for (const c of g) { const j = s.jug.get(c.id), t = JSON.stringify({ ...c.m, sec: 0, propias: 0 }); if (s.fase === 'final') continue; assert(!c.m.jug.some(q => q.imp !== undefined)); if (j.imp) { assert(c.m.sec.imp && !JSON.stringify(c.m).includes('"' + s.palabra + '"'), 'la palabra llegó al impostor'); if (ayuda === 'nada') assert.equal(c.m.sec.cat, null); } else { assert.equal(c.m.sec.p, s.palabra); assert(!c.m.sec.imp); } assert(!t.includes('"imp":true') || (c.m.res && c.m.res.imp)); } };
  while (s.fase !== 'final') {
    assert(pasos++ < 60000, 'partida sin final'); if (pasos % 25 === 1 || s.fase !== fa) revisa(); fa = s.fase; const c = g[azar(n)], f = s.fase;
    if (Math.random() < .02) g[0].di({ t: 'saltar' }); else if (Math.random() < .02) s.tic(20 + azar(100));
    else c.di(f === 'reparto' ? { t: 'listo' } : f === 'charla' ? { t: 'quiero' } : f === 'voto' ? { t: 'voto', a: Math.random() < .15 ? 'nadie' : 'j' + azar(n) } : { t: 'x' }); if (f === 'conteo') s.tic(13);
  }
  cuenta[s.fin.gana]++; assert.equal(s.fin.imps.length, s.aj.impostores); assert(g.every(c => c.m.fin.palabra === s.palabra)); const p0 = s.palabra; g[0].di({ t: 'iniciar' }); assert.equal(s.fase, 'reparto'); assert.notEqual(s.palabra, p0);
}
console.log('600 partidas al azar', cuenta, 'Sala OK');
