/* Traduce la inclinación del celular a gestos de cabeza. No depende de la pantalla: se puede probar aparte. */
const R = Math.PI / 180;
/* Hacia dónde mira la pantalla: +90 al techo, 0 al frente, -90 al piso.
   lado: qué borde del celular está arriba (1 derecho, -1 izquierdo, 0 si está de pie). */
export function postura(beta, gamma) {
  const b = beta * R, g = gamma * R, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b), z = Math.cos(b) * Math.cos(g);
  return { e: Math.asin(Math.max(-1, Math.min(1, z))) / R, lado: Math.abs(x) > .66 && Math.abs(x) > Math.abs(y) * 1.3 ? Math.sign(x) : 0 };
}
export const FRENTE = 38; // inclinación máxima para considerar que está puesto en la frente
export const SENSIBLE = { suave: 24, normal: 32, firme: 42 };
export class Gesto {
  constructor(umbral = SENSIBLE.normal) { this.u = umbral; this.centro = 0; this.reiniciar(); }
  reiniciar() { this.s = null; this.t = null; this.armado = false; this.desde = null; this.hacia = 0; }
  /* toma como centro la posición natural de quien juega */
  calibrar(centro) { this.centro = centro; this.reiniciar(); }
  get desvio() { return this.s === null ? 0 : this.s - this.centro; }
  /* e en grados, t en ms → 'si' (hacia arriba), 'no' (hacia abajo) o null */
  leer(e, t) {
    if (this.s === null) { this.s = e; this.t = t; return null; }
    const dt = Math.min(200, Math.max(0, t - this.t)); this.t = t; this.s += (e - this.s) * (1 - Math.exp(-dt / 55)); // quita el temblor de la mano
    const d = this.desvio, a = Math.abs(d);
    if (a < this.u * .5) { this.armado = true; this.desde = null; this.centro += d * Math.min(1, dt / 5000); return null; } // sigue de a poco a quien se va acomodando
    if (!this.armado || a < this.u) { this.desde = null; return null; }
    const h = Math.sign(d); if (this.desde === null || this.hacia !== h) { this.desde = t; this.hacia = h; return null; }
    if (t - this.desde < 90) return null; // un sacudón no cuenta
    this.armado = false; this.desde = null; return h > 0 ? 'si' : 'no';
  }
}
