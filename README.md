# EXODIA TANK

Un tanque por equipo, un puesto por celular. Nadie ve todo, así que hay que gritar.

De 4 a 10 jugadores, más las pantallas que quieran mirar. Funciona en GitHub Pages, sin servidor propio.

## Publicarlo

En el repositorio: **Settings → Pages → Deploy from a branch → main / (root)**. Queda en `https://leonix97.github.io/Tanque-/`.

## Jugar

1. Alguien abre la página: ese celular, laptop o TV es el **anfitrión** y muestra el QR.
2. Los demás escanean el QR con la cámara, eligen equipo (CUYES o LLAMAS) y puesto.
3. Con piloto y artillero en los dos equipos se activa **INICIAR**.
4. Quien llegue después entra a un puesto libre sin reiniciar nada.

El anfitrión puede quedarse como pantalla de la arena o tomar un puesto. Mientras jueguen, debe tener la página abierta: la partida vive ahí.

| Puesto | Hace | No sabe |
|---|---|---|
| Piloto (obligatorio) | Mueve cada oruga con una palanca y mira por tres periscopios | Qué pasa a los lados y atrás, salvo por la alarma de ruido |
| Artillero (obligatorio) | Gira la torreta con el manubrio y dispara por la mira (×3 y ×8, con telémetro) | Nada fuera de la mira, ni si está cargado cuando hay cargador |
| Cargador | Baja la palanca, arrastra la bala al cañón, sube la palanca y enfría con el extractor | Todo lo demás |
| Vigía | Radar de pulso (se toca un eco para medirlo) y binoculares | No puede hacer nada más que avisar |
| Mecánico | Gira la llave para reparar o parchar y tira de la válvula del turbo | Qué fue lo que se rompió |

Desde adentro nadie ve el tanque por fuera: la vista desde arriba es solo para la pantalla de la arena.

Sin cargador, vigía o mecánico, esa parte va en automático.

**Direcciones:** 12 es siempre el frente del tanque. En los ajustes se pueden cambiar las horas por animales («¡al CHANCHO!»).

**Balas:** la clásica pega recto, la gorda explota y rompe ladrillos, el pollo rebota y le invierte las palancas al rival. Por atrás duele más.

**Terreno:** el matorral esconde del radar, el lodo frena, el ladrillo se rompe y el acero no.

**Tiempo:** a los 150 segundos empieza la muerte súbita, con casi nada de vida para ambos.

## Modo prueba (temporal)

En la sala, **Modo prueba** arranca con un solo celular y robots en los demás puestos. La barra de arriba cambia de puesto y el engranaje fuerza situaciones y ajusta el balance en vivo. Los ajustes duran hasta recargar; para dejarlos fijos, cópialos a `js/config.js`. Para esconderlo: `MODO_PRUEBA = false` en ese archivo.

## Si algo se cae

- Se cae un celular: su equipo ve «PILOTO CAÍDO» y otro tripulante recibe sus mandos básicos. Al volver, recupera su puesto.
- Se cae un equipo entero: la partida se pausa.
- El anfitrión recarga la página: la ronda queda en pausa donde estaba y todos se reconectan.
- No hay internet: el juego pasa solo al modo de doble QR (cada invitado escanea el del anfitrión y el anfitrión escanea su respuesta). Todos deben haber abierto antes la página una vez y estar en la misma red Wi-Fi o punto de acceso.

## Archivos

```
index.html              página única
css/estilo.css          todo el aspecto
js/config.js            balance, textos, órdenes, castigos y ajustes  ← lo primero para personalizar
js/mapas.js             mapas dibujados con letras
js/motor.js             la batalla, sin pantalla ni red
js/sala.js              anfitrión: puestos, rondas, reemplazos
js/red.js               conexión WebRTC y QR
js/app.js               arranque y cambio de pantallas
js/mundo3d.js, modelos.js        campo de batalla 3D, tanques y texturas (todo por código)
js/instrumentos.js      periscopios, mira, binoculares, relojes, palancas y llave
js/ui.js, sonido.js     piezas compartidas
js/pantallas/           una por puesto, más sala, arena y resumen
lib/                    three.js recortado (MIT), PeerJS (MIT), jsQR (Apache-2.0), qrcode-generator (MIT)
fuentes/                Saira Stencil One y Saira Condensed (OFL)
sw.js                   guarda el juego para abrirlo sin internet
pruebas/motor.test.js   node pruebas/motor.test.js
```

Al publicar una versión nueva, sube el número de `V` en `sw.js`.
