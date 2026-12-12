# assets/icons

`sprite.svg` reúne todos los iconos de la interfaz (18) como `<symbol>`. Cada icono es de trazo (2 px, rejilla de 24 px) y toma el color del texto que lo rodea.

Uso:

```html
<svg class="icon" aria-hidden="true"><use href="assets/icons/sprite.svg#i-variable"/></svg>
```

Para agregar un icono: añade un `<symbol id="i-nombre" viewBox="0 0 24 24">` al sprite, con trazos sin color propio (`currentColor`), y muéstralo en `styleguide.html`. `npm run check` comprueba que todo icono usado en la guía exista.

Los iconos de los ocho conceptos (variable, input, output, operation, condition, loop, list, function) son parte del código de color del juego: no se cambian sin actualizar `docs/CONTRACTS.md`.
