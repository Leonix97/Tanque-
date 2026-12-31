/* Sala de espera y elección de puesto. También la usa quien llega con la partida empezada. */
import { EQUIPOS, ROLES, ROL, AJUSTES, MODO_PRUEBA } from '../config.js';
import * as Red from '../red.js';
import { h, poner } from '../ui.js';

export default function (raiz, cli) {
  const qr = h('div.qr'), cod = h('b.cod'), txt = h('p.qrTxt', { role: 'status' }), resp = h('button.bt.linea', { hidden: true, onclick: cli.escanear }, 'Escanear respuesta');
  const nom = h('input', { maxLength: 12, value: cli.n, autocomplete: 'off', spellcheck: false, enterkeyhint: 'done', id: 'nom', onchange() { cli.nombrar(nom.value); }, onkeydown(e) { if (e.key === 'Enter') nom.blur(); } });
  const eqs = h('div.equipos'), tele = h('button.tele'), aj = h('div.ajustes'), pie = h('footer.pie'), falta = h('p.falta', { role: 'status' }), ini = h('button.bt.iniciar', { onclick: () => cli.enviar({ t: 'iniciar' }) }, 'INICIAR');
  const bloqueQR = h('section.bloqueQR', null, qr, h('div', null, cod, txt, resp));
  raiz.append(h('header.titulo', null, h('h1', null, 'EXODIA ', h('span', null, 'TANK')), h('button.menu', { 'aria-label': 'Menú', onclick: cli.menu }, '☰')),
    h('div.sala', null, h('div.colA', null, bloqueQR, h('label.nombre', { htmlFor: 'nom' }, 'Tu nombre', nom), h('button.bt.linea', { onclick: () => cli.enviar({ t: 'prueba', v: true }), hidden: !cli.esHost || !MODO_PRUEBA }, 'Modo prueba (un solo celular)'), h('button.bt.linea', { onclick: cli.menu, hidden: !cli.esHost }, 'Cambiar de juego'), h('button.bt.linea.unir', { onclick: cli.pedirCodigo, hidden: !cli.esHost }, 'Unirme a otra sala')), h('div.colB', null, eqs, tele, aj)), pie);
  pie.append(falta, ini); let hecho = '';
  function sala() {
    const S = cli.sala, yo = cli.mio, enJuego = S.fase !== 'lobby';
    if (cli.qr && cli.qr.txt !== hecho) { hecho = cli.qr.txt; Red.dibujarQR(qr, hecho); }
    bloqueQR.classList.toggle('chico', !cli.esHost); bloqueQR.hidden = !cli.qr && !cli.esHost; bloqueQR.classList.toggle('vacio', !cli.qr);
    poner(cod, cli.qr ? (cli.qr.modo === 'local' ? 'SIN INTERNET' : S.cod) : 'ARMANDO QR…'); resp.hidden = !(cli.qr && cli.qr.modo === 'local' && cli.esHost);
    poner(txt, !cli.qr ? 'Un momento.' : cli.qr.modo === 'local' ? 'Cada celular escanea este QR y te muestra otro. Escanéalo tú y queda dentro.' : cli.esHost ? 'Escanéalo con la cámara de cada celular.' : 'Muéstralo para que entre más gente.');
    eqs.className = 'equipos n' + S.aj.equipos; eqs.replaceChildren(...EQUIPOS.slice(0, S.aj.equipos).map((e, eq) => h('section.equipo.e' + eq, { style: `--c:${e.color}` }, h('h2', null, e.nombre), ...ROLES.map(r => {
      const j = S.jug.find(q => q.eq === eq && q.rol === r), mio = j && j.id === yo.id, ob = r === 'piloto' || r === 'artillero', cerrado = !ob && !S.ext[eq], libre = !j || !j.ok;
      return h('button.puesto' + (mio ? '.mio' : j ? '.ocupado' : ob ? '.falta' : '.extra'), { disabled: cerrado || (!libre && !mio), 'aria-pressed': !!mio, onclick: () => cli.enviar(mio ? { t: 'parar' } : { t: 'sentar', eq, rol: r }) },
        h('strong', null, ROL[r].nombre), h('span', null, j ? (j.ok ? j.n : j.n + ' · sin señal') : cerrado ? 'Se abre con piloto y artillero' : ob ? 'Falta' : 'Libre'));
    }))));
    const mir = S.jug.filter(j => j.rol === 'pantalla' && j.ok); tele.className = 'tele' + (yo.rol === 'pantalla' ? ' mio' : ''); tele.onclick = () => cli.enviar({ t: 'sentar', rol: 'pantalla' });
    tele.replaceChildren(h('strong', null, 'PANTALLA'), h('span', null, mir.length ? mir.map(j => j.n).join(', ') : 'Muestra la arena en una TV o laptop'));
    aj.replaceChildren(...(enJuego ? [] : Object.entries(AJUSTES).map(([k, a]) => h('div.aj', null, h('span', null, a.titulo), h('div.ops', { role: 'group', 'aria-label': a.titulo }, ...a.op.map(([v, t]) => h('button', { disabled: !cli.esHost, 'aria-pressed': S.aj[k] === v, onclick: () => cli.enviar({ t: 'ajuste', k, v }) }, t)))))));
    const f = S.falta.map(([eq, r]) => `${ROL[r].nombre.toLowerCase()} de ${EQUIPOS[eq].nombre}`), fal = f.length === 2 * S.aj.equipos && !S.jug.some(j => j.eq >= 0) ? 'Elijan equipo y puesto' : f.length > 3 ? `Faltan ${f.length} puestos obligatorios` : f.length ? 'Falta: ' + f.join(', ') : cli.esHost ? '¡Todos en sus puestos!' : 'Todo listo. El anfitrión inicia.';
    poner(falta, enJuego ? 'Partida en curso: toma un puesto libre y entras al toque.' : fal); ini.hidden = !cli.esHost || enJuego; ini.disabled = !!S.falta.length;
  }
  sala(); return { sala, evento() { }, cuadro() { }, quitar() { } };
}
