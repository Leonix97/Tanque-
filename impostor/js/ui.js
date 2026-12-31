/* h('button.bt', {onclick}, 'texto'): el texto siempre entra como texto, nunca como HTML. */
export function h(sel, props, ...hijos) {
  const [tag, ...cl] = sel.split('.'), e = document.createElement(tag || 'div'); if (cl.length) e.className = cl.join(' ');
  for (const k in props || {}) { const v = props[k]; if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e[k] = v; else if (k in e && typeof v !== 'object') e[k] = v; else e.setAttribute(k, v); }
  e.append(...hijos.flat(3).filter(x => x !== null && x !== undefined && x !== false)); return e;
}
export const poner = (e, t) => { t = String(t); if (e.textContent !== t) e.textContent = t; };
export const reloj = s => { s = Math.max(0, Math.ceil(s)); return s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : String(s); };
