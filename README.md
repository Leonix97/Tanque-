# La Junta

Juegos para reuniones, con cada celular conectado por QR. Página: https://leonix97.github.io/Tanque-/

- [`tanque/`](tanque/README.md): EXODIA TANK
- [`impostor/`](impostor/README.md): El Impostor
- [`charada/`](charada/README.md): Charada, con el celular en la frente

El anfitrión puede pasar a todo el grupo de un juego a otro desde el menú ☰, sin volver a escanear.

## Agregar un juego

1. Copia su carpeta en la raíz.
2. Agrega su línea en `comun/catalogo.js` y su afiche en `css/menu.css`. El título del menú también está en el catálogo.
3. Suma sus archivos en `sw.js` y sube el número de `V`.

`comun/` tiene lo que comparten: conexión y QR (`red.js`), salto entre juegos (`salto.js`) y librerías.

Pruebas: `npm test`.
