/* Una función por fase. Reciben cli (la conexión y el último mensaje de la sala) y devuelven lo que se ve. */
import { h, reloj } from './ui.js';
import { AJUSTES, MIN } from './sala.js';
import { CATEGORIAS } from './palabras.js';
import * as Red from './red.js';
import { sonar, vibrar } from './sonido.js';

export const MODO_PRUEBA = true; // muestra «Probar con robots» en la sala; pon false para esconderlo
const de = (S, id) => S.jug.find(j => j.id === id) || { n: '—', color: '#fff' };
const nom = (j, cl = '') => h('b.nom' + cl, { style: `--c:${j.color}` }, j.n);
const crono = S => S.quedan === null ? null : h('div.crono', { role: 'timer' }, reloj(S.quedan));
export const titulo = () => h('h1.logo', { 'aria-label': 'El Impostor' }, h('span', null, 'EL'), h('strong', null, 'IMPOSTOR'));
const pie = (...x) => h('footer.pie', null, ...x);
const mando = (cli, t, m, cl = '.linea') => cli.host ? h('button.bt' + cl, { onclick: () => cli.enviar(m) }, t) : null;
/* letra grande que se achica sola para que ninguna palabra se parta */
const cabe = (t, max, ancho = '88vw') => `font-size:min(${max}px, calc(${ancho} / ${(Math.max(...String(t).split(/\s+/).map(x => x.length)) * .93).toFixed(2)}))`;
const H2 = (t, max = 52, c = '') => h('h2', { style: cabe(t, max) + (c && ';--c:' + c) }, t);
const oculta = new Set(); // cartas ya miradas en esta partida

/* La carta. Se ve solo mientras el dedo aprieta, y por fuera es idéntica para todos:
   mismos colores y mismo tamaño, para que nadie sepa quién es quién mirando de lejos. */
export function carta(cli, chica) {
  const S = cli.S, s = S.sec; if (!s) return null;
  const com = s.com && s.com.length ? `Tu cómplice: ${s.com.join(', ')}` : '';
  const c = h('button.carta' + (chica ? '.chica' : ''), { 'aria-label': 'Mantén apretado para ver tu carta' },
    h('span.dorso', null, chica ? null : h('i.ojo'), h('b', null, chica ? 'Mantén para ver tu carta' : 'MANTÉN APRETADO'), chica ? null : h('small', null, 'Tápala con la mano')),
    h('span.cara', null, h('small', null, s.imp ? 'No tienes palabra' : 'La palabra es'), h('b', { style: chica ? null : cabe(s.imp ? 'ERES EL IMPOSTOR' : s.p, 36, 'min(290px, 74vw)') }, s.imp ? 'ERES EL IMPOSTOR' : s.p), h('small', null, s.imp ? com || (s.cat ? `Pista: ${s.cat}` : 'Disimula y descubre cuál es') : 'Hay ' + (S.aj.impostores > 1 ? `${S.aj.impostores} impostores` : 'un impostor') + ' en la mesa'), s.imp && com && s.cat ? h('small', null, `Pista: ${s.cat}`) : null));
  let dedo = null; const ver = v => { c.classList.toggle('abierta', v); if (v) { vibrar(15); if (!chica) { oculta.add(S.partida + cli.yo.id); const b = document.getElementById('listo'); if (b) b.disabled = false; } } };
  c.onpointerdown = e => { e.preventDefault(); dedo = e.pointerId; try { c.setPointerCapture(dedo); } catch (_) { } ver(true); }; c.onpointerup = c.onpointercancel = c.onlostpointercapture = e => { if (e.pointerId === dedo) { dedo = null; ver(false); } };
  c.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); ver(true); } }; c.onkeyup = () => ver(false); c.onblur = () => ver(false); return c;
}
const fuera = cli => cli.yo.juega && !cli.yo.vivo ? h('p.nota', null, 'Estás fuera. Mira, ríete y no digas nada.') : null;
const mirones = cli => !cli.yo.juega ? h('p.nota', null, 'La partida ya empezó. Entras en la siguiente.') : null;

/* ── sala ── */
export function sala(cli) {
  const S = cli.S, pres = S.jug.filter(j => j.ok).length, A = S.aj, faltan = MIN - pres, todas = Object.keys(CATEGORIAS).length;
  const ops = (t, v, l, k) => h('div.aj', null, h('span', null, t), h('div.ops', { role: 'group', 'aria-label': t }, l.map(([x, n, no]) => h('button', { 'aria-pressed': x === v, disabled: !cli.host || no, onclick: () => cli.enviar({ t: 'ajuste', k, v: x }) }, n))));
  const qr = h('div.qr'); if (cli.qr) Red.dibujarQR(qr, cli.qr.txt); const local = cli.qr && cli.qr.modo === 'local';
  const nombre = h('input', { maxLength: 14, value: cli.n, autocomplete: 'off', spellcheck: false, enterkeyhint: 'done', 'aria-label': 'Tu nombre', onchange() { cli.nombrar(this.value); }, onkeydown(e) { if (e.key === 'Enter') this.blur(); } }); nombre.id = 'nombre';
  const sinPal = !A.cats.length && !A.propias;
  return [h('div.dos', null, h('section', null, titulo(),
    cli.qr || cli.host ? h('div.entrada' + (cli.host ? '' : '.mini'), null, h('div.marcoqr' + (cli.qr ? '' : '.espera'), null, qr), h('div', null, h('b.cod', null, !cli.qr ? 'Armando QR…' : local ? 'SIN INTERNET' : S.cod), h('p', null, !cli.qr ? 'Un momento.' : local ? 'Cada quien escanea este QR y te muestra otro. Escanéalo tú y ya está dentro.' : 'Escanéalo con la cámara para entrar.'), local && cli.host ? h('button.bt.linea', { onclick: cli.escanearRespuesta }, 'Escanear respuesta') : null)) : null,
    h('label.campo', null, 'Tu nombre', nombre),
    h('ul.gente', { 'aria-label': 'Jugadores' }, S.jug.map(j => h('li' + (j.ok ? '' : '.ausente'), { style: `--c:${j.color}` }, h('b', null, j.n), j.id === cli.yo.id ? h('small', null, 'tú') : j.pts ? h('small', null, `${j.pts} pt`) : null, cli.host && j.id !== cli.yo.id ? h('button', { 'aria-label': 'Sacar a ' + j.n, onclick: () => cli.enviar({ t: 'sacar', id: j.id }) }, '×') : null))),
    cli.host ? h('button.bt.linea', { onclick: cli.menu }, 'Cambiar de juego') : null, cli.host ? h('button.bt.linea', { onclick: cli.unirme }, 'Unirme a otra sala') : null, cli.host && MODO_PRUEBA ? h('button.bt.linea', { onclick: () => cli.enviar({ t: 'robots', v: !S.jug.some(j => j.bot) }) }, S.jug.some(j => j.bot) ? 'Quitar robots' : 'Probar con robots') : null),
    h('section.ajustes', null, ops('Impostores', A.impostores, [1, 2, 3, 4].map(n => [n, String(n), n > S.tope]), 'impostores'), S.tope < 4 ? h('p.pista', null, `Con ${S.tope * 2 + 3} jugadores se abren ${S.tope + 1}.`) : null,
      Object.entries(AJUSTES).filter(([k]) => k !== 'complices' || S.tope > 1).map(([k, a]) => ops(a.t, A[k], a.op, k)),
      h('div.aj', null, h('span', null, `Categorías (${A.cats.length} de ${todas})`), h('div.chips', null, Object.entries(CATEGORIAS).map(([k, c]) => h('button', { 'aria-pressed': A.cats.includes(k), disabled: !cli.host, onclick: () => cli.enviar({ t: 'ajuste', k: 'cat', v: k }) }, c.n)), h('button.mas', { disabled: !cli.host, onclick: () => cli.enviar({ t: 'ajuste', k: 'todas' }) }, A.cats.length === todas ? 'Quitar todas' : 'Todas'))),
      cli.host ? h('button.bt.linea', { onclick: cli.propias }, A.propias ? `Palabras propias (${A.propias})` : 'Agregar palabras propias') : null)),
    pie(h('p', { role: 'status' }, faltan > 0 ? `Falta${faltan > 1 ? 'n' : ''} ${faltan} para jugar` : sinPal ? 'Elige al menos una categoría' : cli.host ? `${pres} en la mesa` : 'Espera a que el anfitrión empiece'), cli.host ? h('button.bt', { disabled: faltan > 0 || sinPal, onclick: () => cli.enviar({ t: 'iniciar' }) }, 'REPARTIR') : null)];
}

/* ── reparto de identidades ── */
export function reparto(cli) {
  const S = cli.S, y = cli.yo, j = S.jug.filter(q => q.juega && q.ok), f = j.filter(q => !q.listo);
  return [h('div.centro', null, mirones(cli) || H2(y.listo ? 'YA LA TIENES' : 'TU CARTA', 36), y.juega ? carta(cli) : null, h('p', { role: 'status' }, f.length ? `Falta${f.length > 1 ? 'n' : ''} ${f.map(q => q.n).join(', ')}` : 'Todos listos')),
    pie(y.juega && !y.listo ? (() => { const b = h('button.bt', { disabled: !oculta.has(S.partida + y.id), onclick: () => cli.enviar({ t: 'listo' }) }, 'LA TENGO'); b.id = 'listo'; return b; })() : null, y.listo ? mando(cli, 'Empezar sin esperar', { t: 'saltar' }) : null)];
}

/* ── ronda hablada: aquí el celular se deja en la mesa ── */
export function charla(cli) {
  const S = cli.S, y = cli.yo, e = de(S, S.empieza), mio = e.id === y.id, v = S.jug.filter(j => j.vivo && j.ok).length, m = Math.floor(v / 2) + 1, t = mio ? 'TÚ' : e.n;
  return [h('div.centro', null, h('p.sobre', null, `Ronda ${S.ronda}`), h('div', null, h('p', null, mio ? 'Empiezas' : 'Empieza'), h('h2.turno', { style: `--c:${e.color};${cabe(t, 76)}`, role: 'status' }, t)), h('p', null, 'Por turnos, cada quien dice en voz alta una palabra relacionada. Sigan hacia la derecha.'), crono(S), h('ul.fila', { 'aria-label': 'Siguen en juego' }, S.jug.filter(j => j.juega).map(j => h('li' + (j.vivo ? '' : '.hecho'), { style: `--c:${j.color}` }, j.n))), fuera(cli) || mirones(cli)),
    pie(y.vivo ? h('button.bt' + (S.quiero ? '.hecho' : ''), { 'aria-pressed': !!S.quiero, onclick: () => cli.enviar({ t: 'quiero' }) }, S.quiero ? 'LISTO PARA VOTAR' : 'A VOTAR') : null, h('p', { role: 'status' }, `${S.quieren} de ${m} para abrir la votación`), y.juega ? carta(cli, true) : null, mando(cli, 'Abrir votación ya', { t: 'saltar' }))];
}
/* ── votación ── */
export function voto(cli) {
  const S = cli.S, y = cli.yo, v = S.jug.filter(j => j.vivo), f = v.filter(j => j.ok && !j.voto), b = (id, t, c) => h('button.cand' + (S.miVoto === id ? '.on' : ''), { style: `--c:${c};${cabe(t, 24, 'min(270px, 39vw)')}`, 'aria-pressed': S.miVoto === id, disabled: !y.vivo, onclick() { vibrar(20); sonar('toque'); cli.enviar({ t: 'voto', a: id }); } }, t);
  return [h('div.centro', null, H2(y.vivo ? '¿A QUIÉN SACAN?' : 'ESTÁN VOTANDO'), crono(S), h('div.cands', null, v.filter(j => j.id !== y.id).map(j => b(j.id, j.n, j.color)), b('nadie', 'A nadie', '#fff')), fuera(cli) || mirones(cli)),
    pie(h('p', { role: 'status' }, f.length ? `Falta${f.length > 1 ? 'n' : ''} ${f.map(j => j.n).join(', ')}` : 'Contando…'), y.juega ? carta(cli, true) : null, mando(cli, 'Cerrar votación', { t: 'saltar' }))];
}
/* ── conteo: los votos salen uno por uno y luego el veredicto ── */
export function conteo(cli) {
  const S = cli.S, r = S.res, g = new Map(); for (const [d, a] of r.v) { if (!g.has(a)) g.set(a, []); g.get(a).push(d); } let k = 0; const l = [...g].sort((a, b) => a[1].length - b[1].length), q = r.fuera && de(S, r.fuera), fin = .5 + r.v.length * .28 + .7;
  return [h('div.centro.conteo', { style: `--fin:${fin}s` }, h('ul.votos', null, l.map(([a, d]) => h('li', null, a === 'nadie' ? h('b.nom', { style: '--c:#fff' }, 'A nadie') : nom(de(S, a)), h('span', null, d.map(x => h('i', { style: `--c:${de(S, x).color};--d:${.4 + k++ * .28}s` }, de(S, x).n)))))), r.v.length ? null : h('p', null, 'Nadie votó.'),
    h('div.veredicto', { role: 'status' }, q ? (q.id === cli.yo.id ? [H2('HAS SIDO EXPULSADO', 72, '#FF5A4F'), h('p', null, r.imp ? 'Te descubrieron.' : 'Eras inocente. No digas la palabra.')] : [h('p', null, `${q.n} ha sido expulsado`), H2(r.imp ? 'ERA EL IMPOSTOR' : 'NO ERA EL IMPOSTOR', 72, r.imp ? '#2BFF88' : '#FF5A4F')]) : [H2(r.empate ? 'EMPATE' : 'NADIE SALE'), h('p', null, r.vacias >= r.tope ? 'Era la última oportunidad.' : r.tope - r.vacias === 1 ? 'Si la próxima tampoco sacan a nadie, gana el impostor.' : 'Se sigue jugando.')])),
    pie(mando(cli, 'SEGUIR', { t: 'saltar' }, ''))];
}
/* ── final ── */
export function final(cli) {
  const S = cli.S, f = S.fin, imp = f.gana === 'impostores', y = cli.yo, var_ = f.imps.length > 1, tabla = S.jug.slice().sort((a, b) => b.pts - a.pts);
  return [h('div.centro.final' + (imp ? '.malo' : ''), null, h('p.sobre', null, y.juega ? (y.gano ? 'Ganaste' : 'Perdiste') : 'Fin de la partida'), H2(imp ? (var_ ? 'GANAN LOS IMPOSTORES' : 'GANA EL IMPOSTOR') : 'GANAN LOS INOCENTES'), h('p', null, f.porque),
    h('div.datos', null, h('div', null, h('small', null, 'La palabra'), h('b', { style: cabe(f.palabra, 26, 'min(230px, 38vw)') }, f.palabra), h('small', null, f.cat)), h('div', null, h('small', null, var_ ? 'Impostores' : 'Impostor'), f.imps.map(i => h('b.nom', { style: `--c:${de(S, i).color};${cabe(de(S, i).n, 22, 'min(230px, 38vw)')}` }, de(S, i).n)))),
    h('ol.tabla', { 'aria-label': 'Puntos' }, tabla.map(j => h('li', { style: `--c:${j.color}` }, h('b', null, j.n), j.gano ? h('small', null, '+' + j.gano) : null, h('strong', null, String(j.pts)))))),
    pie(cli.host ? h('div.par', null, mando(cli, 'Ajustes', { t: 'volver' }), mando(cli, 'OTRA', { t: 'iniciar' }, '')) : h('p', null, 'El anfitrión reparte de nuevo.'))];
}
