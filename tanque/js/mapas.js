/* Se dibuja solo la mitad de arriba; la de abajo es la misma girada 180°, para que ningún equipo tenga ventaja.
   . suelo   # acero   b ladrillo (se rompe)   v matorral (esconde del radar)   l lodo (frena) */
export const ANCHO = 24, ALTO = 14;
export const INICIO = [1, 3]; // casilla del equipo 0; la del equipo 1 es la opuesta

const MITADES = [
  { nombre: 'TAJO ABIERTO', m: [
    '........................',
    '...##....bb....v.....##.',
    '...#.....bb...vvv....#..',
    '.........#....lll.......',
    '....bbb..#..........bb..',
    '.........#...##.........',
    '.vv...........#....vv...'] },
  { nombre: 'PLAZA DE ARMAS', m: [
    '........................',
    '....bb.....vv.....bb....',
    '....bb.....vv.....bb....',
    '........................',
    '.#..##..b......b..##..#.',
    '.#......b.####.b......#.',
    '....l.....#..........l..'] },
  { nombre: 'PAMPA DEL SUSTO', m: [
    '..........#.............',
    '...vv.....#....vvv......',
    '...vvv.........vvv..bb..',
    '.......ll...............',
    '..b....ll..bb....#......',
    '..b........bb....#...vv.',
    '..b..#.............l.vv.'] },
  { nombre: 'EL LABERINTO', m: [
    '......b........#........',
    '..##..b..###...#...##...',
    '..#...b....#.......#....',
    '...........#..bbb..#....',
    '..#..###.......v.....b..',
    '..#....#..bb...v..#..b..',
    '.......#..bb......#.....'] }
];

export const MAPAS = MITADES.map(({ nombre, m }) => ({
  nombre, filas: [...m, ...m.slice().reverse().map(f => [...f].reverse().join(''))].join('')
}));
