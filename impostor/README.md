# El Impostor

Todos reciben la misma palabra, menos uno. Por turnos, cada quien dice una palabra relacionada; luego discuten y votan.

De 3 jugadores en adelante, cada uno con su celular. Funciona en GitHub Pages, sin servidor propio.

## Jugar

1. Uno abre la página y muestra el QR. Los demás lo escanean y ponen su nombre.
2. El anfitrión elige impostores, categorías y tiempos, y pulsa **REPARTIR**.
3. Cada quien mantiene apretada su carta para verla. Por fuera, la del impostor es igual a las demás.
4. Las palabras y la discusión son habladas: la app solo dice quién empieza. Cuando la mayoría pulsa **A VOTAR**, cada quien elige un nombre.
5. El expulsado lo ve en su celular y los demás ven si era o no el impostor. Con empate no sale nadie.

**Ganan los inocentes** si sacan a todos los impostores (1 punto cada uno). **Ganan los impostores** si llegan a ser tantos como los inocentes o si pasan tres votaciones seguidas sin sacar a nadie (3 puntos cada uno).

Si alguien pierde la señal, vuelve a escanear el QR y recupera su puesto. Si el anfitrión recarga, la partida sigue. El anfitrión debe mantener la página abierta. Sin internet, el juego pasa solo al modo de doble QR en la misma red Wi-Fi.

## Archivos

```
js/palabras.js   las palabras por categoría  ← para agregar más
js/sala.js       reglas, votos y secretos
js/vistas.js     una pantalla por fase
js/app.js        conexión y cambio de pantallas
css/estilo.css   aspecto
pruebas/         node impostor/pruebas/sala.test.js
```

**Probar con robots** (en la sala) sirve para ver el juego con un solo celular; se esconde con `MODO_PRUEBA = false` en `js/vistas.js`. Al publicar una versión nueva, sube el número de `V` en `sw.js` (en la raíz).

Librerías: PeerJS (MIT), jsQR (Apache-2.0), qrcode-generator (MIT). Fuentes: Chango y Barlow (OFL).
