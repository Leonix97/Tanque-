import { EQUIPOS, ROL } from '../config.js';
import { h } from '../ui.js';

export default function (raiz, cli) {
  function sala() {
    const S = cli.sala, r = S.resumen; if (!r) return;
    raiz.style.setProperty('--eq', r.gana >= 0 ? EQUIPOS[r.gana].color : 'var(--neutro)');
    const f = S.falta.map(([eq, q]) => `${ROL[q].nombre.toLowerCase()} de ${EQUIPOS[eq].nombre}`);
    raiz.replaceChildren(h('div.resumen', null,
      h('p.sobre', null, r.gana < 0 ? 'Nadie ganó' : r.final ? 'Gana la guerra' : `Ronda ${S.ronda} para`), h('h1', null, r.gana < 0 ? 'EMPATE' : EQUIPOS[r.gana].nombre),
      h('div.cuenta', null, ...S.pts.map((_, i) => EQUIPOS[i]).map((e, i) => h('span', { style: `--c:${e.color}` }, h('small', null, e.nombre), h('b', null, String(S.pts[i]))))),
      r.castigo ? h('div.castigo', null, h('small', null, r.gana < 0 ? 'Para todos' : S.pts.length > 2 ? 'Castigo para los demás' : 'Castigo para ' + EQUIPOS[1 - r.gana].nombre), h('p', null, r.castigo)) : null,
      r.med.length ? h('ul.medallas', null, ...r.med.map(m => h('li', { style: `--c:${EQUIPOS[m.eq].color}` }, m.txt))) : null),
      h('footer.pie', null, h('p.falta', null, !cli.esHost ? 'El anfitrión sigue.' : f.length > 3 ? `Faltan ${f.length} puestos` : f.length ? 'Falta: ' + f.join(', ') : ''), cli.esHost ? h('div.dos', null, h('button.bt.linea', { onclick: () => cli.enviar({ t: 'lobby' }) }, 'Cambiar puestos'), h('button.bt', { disabled: !!f.length, onclick: () => cli.enviar({ t: 'seguir' }) }, r.final ? 'REVANCHA' : 'SIGUIENTE')) : null));
  }
  sala(); return { sala, evento() { }, cuadro() { }, quitar() { raiz.style.removeProperty('--eq'); } };
}
