/* Todo lo que se puede ajustar sin tocar la lógica: equipos, roles, balance y textos. */
export const EQUIPOS = [
  { nombre: 'EQUIPO 1', corto: 'E1', color: '#FF7A1F' },
  { nombre: 'EQUIPO 2', corto: 'E2', color: '#3FC1F5' },
  { nombre: 'EQUIPO 3', corto: 'E3', color: '#9BE04A' },
  { nombre: 'EQUIPO 4', corto: 'E4', color: '#D99BFF' }
];

/* Temporal: muestra el botón «Modo prueba» en la sala del anfitrión. Pon false para esconderlo. */
export const MODO_PRUEBA = true;

export const OBLIGATORIOS = ['piloto', 'artillero'];
export const ROLES = ['piloto', 'artillero', 'cargador', 'vigia']; // máximo 4 por equipo
export const ROL = {
  piloto: { nombre: 'PILOTO', que: 'Mueves las orugas. Ves por tres periscopios, solo hacia adelante.', grita: 'Canta por dónde suena el enemigo.' },
  artillero: { nombre: 'ARTILLERO', que: 'Giras la torreta y disparas. Solo ves por la mira telescópica.', grita: 'Pide dirección y avisa antes de disparar.' },
  cargador: { nombre: 'CARGADOR', que: 'Cargas el cañón y, en el taller, arreglas lo que se rompe.', grita: 'Grita «¡CARGADO!» y pregunta qué se rompió.' },
  vigia: { nombre: 'VIGÍA', que: 'Tienes el radar y los binoculares.', grita: 'Canta dónde está el enemigo y dónde hay cajas.' },
  pantalla: { nombre: 'PANTALLA', que: 'Muestra la arena para todos.', grita: '' }
};

/* Claves de dirección. La primera siempre es el frente del tanque y siguen en sentido horario. */
export const CLAVES = {
  reloj: ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
  animales: ['PATO', 'CHANCHO', 'BURRO', 'GALLINA', 'SAPO', 'PULPO', 'CABRA', 'LORO']
};

export const BALAS = {
  clasica: { nombre: 'LA CLÁSICA', nota: 'Pega recto', dano: 24, vel: 430, empuje: 0.9, cupo: Infinity },
  gorda: { nombre: 'LA GORDA', nota: 'Explota y rompe muros', dano: 27, vel: 330, empuje: 1.7, cupo: 4, radio: 64 },
  pollo: { nombre: 'EL POLLO', nota: 'Rebota y marea', dano: 15, vel: 360, empuje: 1.2, cupo: 4, rebotes: 3 }
};

export const MODULOS = { oi: 'ORUGA IZQ.', od: 'ORUGA DER.', to: 'TORRETA', ra: 'RADAR' };

export const B = {
  casilla: 40, radio: 15, vida: 100,
  velocidad: 82, giro: 1.25, torreta: 1.7,
  recargaAuto: 3, calorTiro: 32, calorBaja: 4, calorSopla: 42, calorVuelve: 45, trabaClic: 1,
  vistaPiloto: 330, vistaMira: 480, anguloMira: 0.25, zoomMira: 2.6, vistaBinocular: 480, matorral: 110,
  radarVuelta: 2.4, alertaCada: 5,
  probRoto: 0.6, reparaSolo: 9, reparaSoloConMecanico: 22, golpesArreglo: 10, golpesParche: 7, parcheMax: 24, bloqueoMal: 1.5,
  turboCarga: 11, turboDura: 2.6, turboFuerza: 1.65,
  mareo: 3, respaldo: 0.55,
  cajaCada: 14, cajasMax: 2,
  tiempo: 150, subita: 45, vidaSubita: 12,
  ordenCada: 34, ordenDura: 18
};

export const AJUSTES = {
  equipos: { titulo: 'Equipos', op: [[2, '2'], [3, '3'], [4, '4']] },
  puntos: { titulo: 'Gana quien llegue a', op: [[1, '1 ronda'], [2, '2 rondas'], [3, '3 rondas']] },
  claves: { titulo: 'Direcciones', op: [['reloj', 'Reloj'], ['animales', 'Animales']] },
  arena: { titulo: 'La pantalla muestra', op: [['niebla', 'Solo disparos'], ['todo', 'Todo']] },
  rotar: { titulo: 'Rotar puestos cada ronda', op: [[false, 'No'], [true, 'Sí']] },
  ordenes: { titulo: 'Órdenes del General', op: [[true, 'Sí'], [false, 'No']] },
  castigo: { titulo: 'Castigo para quien pierde', op: [['reto', 'Reto'], ['trago', 'Trago'], ['nada', 'Nada']] }
};
export const AJUSTES_INI = { equipos: 2, puntos: 2, claves: 'reloj', arena: 'niebla', rotar: false, ordenes: true, castigo: 'reto' };

export const ORDENES = [
  'Prohibido decir «dispara». Busquen otra palabra.',
  'El piloto responde «¡SÍ, MI CAPITÁN!» a todo.',
  'El artillero solo puede hablar cantando.',
  'Todos hablan como locutor de radio.',
  'Prohibido decir «izquierda» y «derecha».',
  'Cada frase termina en «cambio y fuera».',
  'Hablen como si estuvieran bajo el agua.',
  'El piloto hace el ruido del motor. Sin parar.',
  'Prohibido decir nombres. Todos son «soldado».',
  'Solo susurros. El enemigo tiene orejas.',
  'Hablen como abuelitos molestos.',
  'Cada orden se grita dos veces. ¡DOS VECES!',
  'El artillero grita su propio «¡PUM!».',
  'Hablen como en una telenovela.',
  'Trátense de usted, con mucho respeto.',
  'Prohibido decir «no». Negativo, soldado.'
];

export const RETOS = [
  'La tripulación marcha una vuelta a la mesa cantando.',
  'Digan «tres tristes tanques» tres veces, a la vez.',
  'Hagan el saludo militar cada vez que hable un rival, hasta la próxima ronda.',
  'Imiten a un tanque que no arranca. Diez segundos.',
  'El piloto pide disculpas al tanque, con sentimiento.',
  'Díganle un piropo a cada rival.',
  'Todos imitan a un pollo de goma. El mejor queda exonerado.',
  'Posen como estatua de héroe hasta que alguien se ría.'
];
export const TRAGOS = [
  'Un sorbo cada uno. El agua también vale.',
  'Brinden por el tanque caído: un sorbo, con lo que tengan.',
  'El ganador propone un brindis y todos dan un sorbo.',
  'Un sorbo o un piropo a los rivales, a elección.'
];

export const APODOS = ['Sgto. Papa', 'Cabo Suelto', 'Tte. Choclo', 'Cap. Siesta', 'Gral. Ruido', 'Sgto. Ají', 'Cabo Tuerca', 'Alf. Camote', 'Cap. Pólvora', 'Tte. Chicha', 'Sgto. Rocoto', 'Cabo Bache'];
