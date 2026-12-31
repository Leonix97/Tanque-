/* Cambiar de juego sin volver a escanear: el anfitrión crea la sala nueva y avisa a todos adónde ir. */
import { JUEGOS } from './catalogo.js';
import { clave } from './red.js';
const SS = window.sessionStorage, LS = window.localStorage, seguro = f => { try { return f(); } catch (_) { return null; } };
const aqui = location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean).pop();
export let yendo = false; // true mientras se sale: nadie debe guardar ni preguntar
export const otros = () => JUEGOS.filter(j => j.grupo && j.id !== aqui);

export const nombre = {
  leer: (...viejas) => seguro(() => LS.getItem('junta-nombre')) || viejas.map(k => seguro(() => LS.getItem(k))).find(Boolean) || '',
  guardar: n => seguro(() => LS.setItem('junta-nombre', n))
};
function ir(id, cod, host) {
  yendo = true; seguro(() => { SS.removeItem('et-sala'); SS.removeItem('im-sala'); SS.setItem('junta-salto', JSON.stringify({ id, cod, host, hora: Date.now() })); });
  location.href = '../' + id + '/' + (host ? '' : '#' + cod);
}
/* anfitrión: avisar(mensaje) lo manda a cada invitado */
export function llevar(id, avisar) { const cod = clave(6); yendo = true; avisar({ t: 'ir', a: id, cod }); setTimeout(() => ir(id, cod, true), 450); }
/* invitado: solo se obedece si es un juego del catálogo y un código válido */
export function seguir(m, n) { if (!otros().some(j => j.id === m.a) || !/^[A-Z2-9]{6}$/.test(m.cod)) return false; if (n) nombre.guardar(n); ir(m.a, m.cod, false); return true; }
export function menu() { yendo = true; seguro(() => { SS.removeItem('et-sala'); SS.removeItem('im-sala'); }); location.href = '../'; }
/* al abrir un juego: ¿venimos de un salto? */
const s = seguro(() => JSON.parse(SS.getItem('junta-salto'))), llego = s && s.id === aqui && Date.now() - s.hora < 60000 ? s : null; seguro(() => SS.removeItem('junta-salto'));
export const codigoHost = llego && llego.host ? llego.cod : null;
export const paciente = cod => !!llego && !llego.host && llego.cod === cod && Date.now() - llego.hora < 60000; // la sala nueva puede tardar unos segundos en existir
/* un QR de otro juego de esta casa se abre allá */
export function deOtroJuego(txt) { const m = String(txt).match(/^(https?:\/\/[^#?]+?)([\w-]+)\/(?:index\.html)?(?:\?[^#]*)?#.+$/); if (!m || new URL(txt).origin !== location.origin || !otros().some(j => j.id === m[2])) return false; yendo = true; location.href = txt; return true; }
