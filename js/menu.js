import { TITULO, JUEGOS } from '../comun/catalogo.js';
import { nombre } from '../comun/salto.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
document.title = TITULO; document.getElementById('titulo').textContent = TITULO;
const n = document.getElementById('nombre'); n.value = nombre.leer('im-nombre', 'et-nombre').slice(0, 12); n.oninput = () => { if (n.value.trim()) nombre.guardar(n.value.trim()); }; n.onkeydown = e => { if (e.key === 'Enter') n.blur(); };
for (const j of JUEGOS) {
  const a = el('a', 'afiche a-' + j.id), t = el('span', 'txt'); a.href = j.url || j.id + '/'; const [p, ...r] = j.nombre.split(' '), h = el('h2'); h.append(el('span', '', p)); if (r.length) h.append(' ', el('strong', '', r.join(' ')));
  t.append(h, el('p', '', j.lema), el('small', '', j.gente)); a.append(el('i', 'arte'), t); document.getElementById('juegos').append(a);
}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
