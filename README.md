# Delta: Filo del Silencio

Juego web de acción por turnos en pixel art, con Delta de Soul Fighter. HTML, CSS y JavaScript, sin motor ni instalación.

## Jugar en tu computadora

Los navegadores bloquean parte de las imágenes si abres `index.html` con doble clic. Usa un servidor local:

```
cd juego
python -m http.server 8000
```

Luego abre `http://localhost:8000`.

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `juego/engine.js` | Reglas y datos: ataques, jefes, soldados, mapa y mejoras |
| `juego/game.js` | Pelea, menús, mapa y ficha de rivales |
| `juego/fx.js` | Luces, sombras y partículas en WebGL2 |
| `juego/arena.js` | Escenarios |
| `juego/sprites.js` | Medidas de las hojas de animación y colores de la tropa |
| `juego/img`, `juego/snd`, `juego/font` | Imágenes, sonido y letras |

## Agregar un soldado

1. Pon sus hojas en `juego/img` como `tipo_animacion.webp`, con la ropa en azul.
2. Agrega un retrato por color (`tipo_color_cara.webp`) y su dibujo grande (`tipo_hd.webp`).
3. Suma sus medidas en `sprites.js` (`SPR` y `TIPOS`) y sus ataques en `engine.js` (`TROPA`).

El juego cambia el color de la ropa por su cuenta.
