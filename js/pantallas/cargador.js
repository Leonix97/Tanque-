import { BALAS } from '../config.js';
import { h, marco, poner, clase, tocar, mantener } from '../ui.js';

export default function (raiz, cli) {
  const m = marco(raiz, cli, 'cargador'), estado = h('p.letrero', { role: 'status' }), balas = {}, fila = h('div.balas');
  const ac = v => cli.accion('cargador', v);
  for (const k in BALAS) { const n = h('b.cupo'), b = tocar(h('button.bala', { disabled: true }, n, h('strong', null, BALAS[k].nombre), h('small', null, BALAS[k].nota)), () => ac({ meter: k })); balas[k] = { b, n }; fila.append(b); }
  const barra = h('i.relleno'), tx = h('b'), paso = tocar(h('button.paso', null, barra, tx), () => ac(ult === 0 ? { abrir: 1 } : { cerrar: 1 }));
  const cb = h('i.relleno'), ct = h('b'), soplar = mantener(h('button.calor', null, cb, ct, h('small', null, 'Mantén apretado para enfriar')), on => cli.entrada('cargador', { sopla: on ? 1 : 0 })); let ult = -1;
  m.cuerpo.classList.add('cargador'); m.cuerpo.append(estado, fila, paso, soplar);
  return {
    evento() { },
    cuadro(t, s) {
      m.cuadro(s); ult = s.ps;
      clase(estado, 'listo', s.ps === 3 && !s.so); clase(estado, 'mal', s.so);
      poner(estado, s.so ? '¡CAÑÓN ROJO! ENFRÍA' : s.ps === 3 ? '¡LISTO! GRITA «CARGADO»' : s.ps === 0 ? 'VACÍO' : s.ps === 1 ? 'ELIGE LA BALA' : s.ps === 2 ? '¡CIERRA!' : 'EMPUJANDO…');
      for (const k in balas) { const c = k === 'clasica' ? '∞' : s.cu[k === 'gorda' ? 0 : 1]; poner(balas[k].n, c); balas[k].b.disabled = s.ps !== 1 || c === 0; clase(balas[k].b, 'puesta', s.ps > 1 && s.bl === k); }
      paso.disabled = s.ps !== 0 && s.ps !== 2; barra.style.width = (s.ps === 1.5 ? s.pg * 100 : s.ps >= 2 ? 100 : 0) + '%';
      poner(tx, s.ps === 0 ? 'ABRIR' : s.ps === 1 ? 'ELIGE ARRIBA' : s.ps === 1.5 ? '…' : s.ps === 2 ? 'CERRAR' : 'CARGADO');
      cb.style.width = s.co + '%'; clase(soplar, 'sobre', s.so); poner(ct, `CALOR ${s.co}`);
    }, quitar() { }
  };
}
