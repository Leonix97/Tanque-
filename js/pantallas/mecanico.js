import { MODULOS } from '../config.js';
import { h, marco, poner, clase, tocar } from '../ui.js';
import { sonar } from '../sonido.js';

export default function (raiz, cli) {
  const m = marco(raiz, cli, 'mecanico'), letrero = h('p.letrero', { role: 'status' }), piezas = {}, malla = h('div.piezas');
  for (const [k, n] of [['oi', MODULOS.oi], ['to', MODULOS.to], ['od', MODULOS.od], ['ra', MODULOS.ra], ['casco', 'PARCHAR CASCO']]) malla.append(piezas[k] = tocar(h('button.pieza.' + k, null, n), () => cli.accion('mecanico', { sel: k })));
  const barra = h('i.relleno'), tx = h('b'), golpe = tocar(h('button.golpe', null, barra, tx), () => { sonar('llave'); cli.accion('mecanico', { golpe: 1 }); });
  const tb = h('i.relleno'), tt = h('b'), turbo = tocar(h('button.turbo', null, tb, tt), () => cli.accion('mecanico', { turbo: 1 }));
  m.cuerpo.classList.add('mecanico'); m.cuerpo.append(letrero, malla, golpe, turbo);
  return {
    evento() { },
    cuadro(t, s) {
      m.cuadro(s); clase(letrero, 'mal', s.nr > 0); clase(letrero, 'listo', !s.nr);
      poner(letrero, s.bq ? 'ESO NO ESTABA ROTO' : s.nr ? (s.nr > 1 ? `${s.nr} COSAS ROTAS. ¿CUÁLES?` : 'ALGO SE ROMPIÓ. ¿QUÉ FUE?') : 'TODO FUNCIONA');
      for (const k in piezas) { clase(piezas[k], 'on', s.se === k); piezas[k].setAttribute('aria-pressed', s.se === k); }
      barra.style.width = s.pr * 100 + '%'; golpe.disabled = s.bq > 0 || (s.se === 'casco' && !!s.pa); poner(tx, s.bq ? 'ESPERA…' : s.se === 'casco' && s.pa ? 'SIN PARCHES' : '¡GOLPEA!');
      tb.style.width = s.tu * 100 + '%'; turbo.disabled = s.tu < 1; clase(turbo, 'listo', s.tu >= 1); poner(tt, s.tt ? '¡TURBO!' : s.tu >= 1 ? 'SOLTAR TURBO' : 'CARGANDO TURBO');
    }, quitar() { }
  };
}
