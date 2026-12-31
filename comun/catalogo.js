/* Los juegos del menú. Para sumar uno:
   1. Copia su carpeta aquí, junto a tanque/ e impostor/.
   2. Agrega una línea abajo y su afiche en css/menu.css (clase .a-CARPETA).
   grupo: true  = usa comun/red.js y comun/salto.js, así que todos los celulares pueden saltar juntos a él.
   url: '...'   = en vez de carpeta, para enlazar una app que vive en otro sitio. */
export const TITULO = 'LA JUNTA';
export const JUEGOS = [
  { id: 'tanque', nombre: 'EXODIA TANK', lema: 'Un tanque por equipo, un puesto por celular. Si no gritan, pierden.', gente: '4 a 16 jugadores, de 2 a 4 equipos', grupo: true },
  { id: 'impostor', nombre: 'EL IMPOSTOR', lema: 'Todos saben la palabra, menos uno. Descúbranlo.', gente: '3 jugadores o más', grupo: true },
  { id: 'charada', nombre: 'CHARADA', lema: 'El celular en la frente. Cabeza arriba si acertaste, abajo si pasas.', gente: 'Un solo celular, por equipos' }
];
