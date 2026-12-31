/* Puesto del mecánico: chapas con cada pieza, llave que se gira en círculo y válvula del turbo. */
import { MODULOS } from '../config.js';
import { h, marco, poner, clase, tocar } from '../ui.js';
import { svg, llave, aguja, corredera } from '../instrumentos.js';
import { sonar } from '../sonido.js';

export default function (raiz, cli) {
  const m = marco(raiz, cli, 'mecanico'), letrero = h('p.letrero', { role: 'status' }), piezas = {}, malla = h('div.piezas');
  for (const [k, n] of [['oi', MODULOS.oi], ['to', MODULOS.to], ['od', MODULOS.od], ['ra', MODULOS.ra], ['casco', 'PARCHAR CASCO']]) malla.append(piezas[k] = tocar(h('button.pieza.' + k, null, h('i.foco'), n), () => { sonar('clanc'); cli.accion('mecanico', { sel: k }); }));
  const ll = llave(() => { sonar('llave'); cli.accion('mecanico', { golpe: 1 }); }), man = aguja('PRESIÓN', [.9, 1, '#5fae3c']), tt = h('b'); let s = null;
  const d = svg('<svg viewBox="0 0 90 170"><rect x="2" y="2" width="86" height="166" rx="8" fill="url(#gPlancha)" stroke="#12110f" stroke-width="2"/><rect x="36" y="18" width="18" height="134" rx="9" fill="#070706" stroke="#8a867a" stroke-width="1.5"/><path d="M12 124h14M12 134h14M64 124h14M64 134h14" stroke="#ffd21f" stroke-width="4"/><g class="pomo"><rect x="-34" y="-11" width="68" height="24" rx="11" fill="#000" opacity=".4"/><rect x="-34" y="-15" width="68" height="25" rx="12" fill="url(#gRoja)" stroke="#2a0502" stroke-width="1.5"/></g></svg>', 'dib'), po = d.querySelector('.pomo');
  const val = corredera('Válvula del turbo', d, { quiere: () => s && s.tu >= 1 ? 1 : null, alMover(p) { po.setAttribute('transform', `translate(45 ${38 + p * 92})`); }, alLlegar() { cli.accion('mecanico', { turbo: 1 }); setTimeout(() => val.soltar(0), 500); } });
  m.cuerpo.classList.add('mecanico'); m.cuerpo.append(letrero, malla, ll, h('div.turbo', null, val, h('div', null, man, tt)));
  return {
    evento() { },
    cuadro(t, f, p, dt) {
      s = f; m.cuadro(s); val.paso(dt); clase(letrero, 'mal', s.nr > 0); clase(letrero, 'listo', !s.nr);
      poner(letrero, s.bq ? 'ESO NO ESTABA ROTO' : s.nr ? (s.nr > 1 ? `${s.nr} COSAS ROTAS. ¿CUÁLES?` : 'ALGO SE ROMPIÓ. ¿QUÉ FUE?') : s.se === 'casco' && s.pa ? 'SIN MÁS PARCHES' : 'TODO FUNCIONA');
      for (const k in piezas) { clase(piezas[k], 'on', s.se === k); piezas[k].setAttribute('aria-pressed', s.se === k); }
      ll.trabada = s.bq > 0 || (s.se === 'casco' && !!s.pa); clase(ll, 'trabada', ll.trabada); ll.avance(s.pr); man.fijar(s.tt ? .1 : s.tu); clase(val, 'pide', s.tu >= 1); poner(tt, s.tt ? '¡TURBO!' : s.tu >= 1 ? 'TIRA' : 'TURBO');
    }, quitar() { }
  };
}
