# Contratos públicos de los módulos

Un contrato es lo que un módulo promete a los demás. Si cambia, se anota en `DECISIONS.md` y se actualizan los módulos que lo usan. Cada módulo agrega aquí su sección al terminar.

## Estado

| Módulo | Nombre | Estado |
| --- | --- | --- |
| M00 | Fundación del repositorio | Hecho |
| M01 | Sistema de diseño | Hecho |
| M02 | Núcleo de la aplicación | Hecho |
| M03 | Contenido y esquemas | Hecho |
| M04 | Motor de lecciones | Parcial |
| M05 | Escena y orquesta | Parcial |
| M06 a M21 | Resto del plan | Pendiente |

## M00 — Fundación del repositorio

Comandos npm (todos se ejecutan desde la raíz del repositorio):

| Comando | Qué garantiza |
| --- | --- |
| `npm run dev` | Servidor local en `http://localhost:5173`. Opciones: `-- --lan` (visible en la red local), `-- --port N` |
| `npm run validate` | Valida el contenido de `content/`. Hoy solo comprueba que cada JSON se pueda leer; M03 lo amplía |
| `npm run check:imports` | Falla si una importación en `src/` rompe las reglas de capas (CONTEXT.md) |
| `npm run check:contrast` | Falla si algún color de `tokens.css` no cumple el contraste en los tres temas (M01) |
| `npm test` | Ejecuta todas las pruebas `*.test.js` con `node:test` |
| `npm run build` | Arma `_site/` con `index.html`, `styleguide.html`, `src/`, `content/` y `assets/` |
| `npm run check` | `check:imports` + `check:contrast` + `validate` + `test`. Debe estar en verde antes de cada commit |

Herramienta que se suma a `npm run check` en un módulo posterior: `size-budget` (M20).

Publicación: un push a `main` ejecuta `check` y publica `_site/` en GitHub Pages. `build-site.js` no publica los `README.md` ni los `.gitkeep` de las carpetas.

## M01 — Sistema de diseño

Estilo visual: **plano técnico** (fondo azul de plano con papel cuadriculado; en el tema claro, papel de plano). La guía visual está en `styleguide.html` (en el sitio publicado: `.../Aprende/styleguide.html`).

### Cómo se usa

Una página enlaza **solo** `src/ui/ui.css`. El tema se elige con `data-theme` en `<html>`: `dark` (por defecto), `light` o `projection`.

```html
<html lang="es" data-theme="dark">
<link rel="stylesheet" href="src/ui/ui.css">
```

Los scripts importan **solo** de `src/ui/index.js`:

| Exportación | Qué hace |
| --- | --- |
| `THEMES`, `THEME_LABELS`, `DEFAULT_THEME`, `isTheme(name)` | Los tres temas y sus nombres en español |
| `applyTheme(name, root?)` | Pone `data-theme` en `<html>`; lanza error si el tema no existe |
| `themeFromSearch(search)` | Lee `?tema=` de la dirección; `null` si no hay o no es válido |
| `themeFromSystem(matchMedia)` | `'light'` si el sistema pide claro, si no `'dark'` |
| `initTabs(root?)` | Activa las pestañas `[data-tabs]` (flechas, Inicio y Fin) |
| `nextTabIndex(key, current, total)` | Pestaña a la que lleva una tecla (`null` si no mueve) |
| `openModal(dialog)`, `closeModal(dialog)`, `initModals(root?)` | Ventanas modales sobre `<dialog>` |

Guardar el tema elegido por la persona NO lo hace este módulo: es del almacenamiento (M02).

### Tokens (`src/ui/tokens.css`)

Es el único archivo donde se escriben colores (hexadecimal de 6 cifras). Los tres temas definen exactamente los mismos nombres.

| Grupo | Nombres |
| --- | --- |
| Base | `--bg` `--surface` `--surface-2` `--line` `--line-strong` `--grid` `--text` `--text-muted` `--focus` `--overlay` `--shadow` |
| Acción | `--accent` `--accent-hover` `--on-accent` |
| Conceptos (8) | `--c-variable` `--c-input` `--c-output` `--c-operation` `--c-condition` `--c-loop` `--c-list` `--c-function`, cada uno con su `-soft` |
| Avisos | `--ok` `--warn` `--note`, cada uno con su `-soft` |
| Tipografía | `--font-sans` `--font-mono` `--fs-xs` a `--fs-2xl` `--lh-tight` `--lh-body` `--fw-regular` `--fw-bold` |
| Espacio y forma | `--sp-1` a `--sp-8` `--target` (44 px) `--measure` `--page-max` `--r-sm` `--r-md` `--r-pill` `--bw` `--bw-strong` `--ring` |
| Movimiento | `--dur-fast` `--dur-base` `--dur-slow` `--ease-out` `--ease-in-out` (con «menos movimiento» las duraciones valen 0) |

### Código de color de los conceptos

| Concepto | Clase | Icono | Color (tema oscuro) |
| --- | --- | --- | --- |
| Variable | `tone-variable` | `i-variable` | naranja |
| Entrada | `tone-input` | `i-input` | azul |
| Salida | `tone-output` | `i-output` | magenta |
| Operación | `tone-operation` | `i-operation` | verde |
| Condición | `tone-condition` | `i-condition` | amarillo |
| Repetición | `tone-loop` | `i-loop` | turquesa |
| Lista | `tone-list` | `i-list` | violeta |
| Función | `tone-function` | `i-function` | coral |

El color nunca va solo: siempre lo acompañan el icono y el nombre. Ningún concepto usa rojo.

### Componentes (clases CSS)

| Componente | Clases |
| --- | --- |
| Botón | `btn`, `btn--primary` (una por pantalla), `btn--ghost`, `btn--large`, `btn--block`; `aria-pressed` y `disabled` tienen estilo |
| Tarjeta | `card`, `card--toned` (franja de color), `card--action`, `card__title`, `card__meta` |
| Chip de concepto | `chip` + `tone-*`; `chip--action` si se toca |
| Progreso | `<progress class="progress">`; con `tone-*` en un contenedor toma el color; `progress-row`, `progress-row__label` |
| Modal | `<dialog class="modal">`, `modal__body`, `modal__title`, `modal__actions`; botones `data-open-modal` y `data-close-modal` |
| Aviso | `notice`, `notice--ok`, `notice--warn`, `notice__title` |
| Panel plegable | `<details class="panel">`, `panel__content`, `panel__chevron` |
| Pista | `panel hint` (panel con borde punteado) |
| Pestañas | `tabs` con `data-tabs`, `tabs__list`, `tabs__tab`, `tabs__panel` |
| Campo de texto | `field`, `field__label`, `field__help`, `field__error`, `input`, `input--code` |
| Utilidades | `page`, `stack`, `cluster`, `muted`, `sr-only`, `icon`, `icon--lg` |

### Iconos

`assets/icons/sprite.svg` (18 iconos). Uso: `<svg class="icon" aria-hidden="true"><use href="assets/icons/sprite.svg#i-variable"/></svg>`. El color es el del texto que lo rodea.

### Fuentes

Atkinson Hyperlegible (texto) y JetBrains Mono (código), subconjunto latino, en `assets/fonts/`. Licencia OFL, copiada junto a las fuentes.

### Garantías comprobadas por `npm run check`

- Contraste en los tres temas: texto 4.5:1 (en proyección 7:1); bordes, iconos y foco 3:1 (en proyección 4.5:1).
- Ningún color fuera de `tokens.css`; ninguna variable `var(--x)` sin definir.
- Archivos de `src/ui/` de 300 líneas o menos; sin estilos en línea en las páginas.
- Cada concepto tiene color, clase `tone-*` e icono; todo icono usado existe en el sprite.

### Decisiones de M01

- **Estilo «plano técnico»** (decisión 1 del diseño): azul de plano oscuro, papel cuadriculado de fondo, líneas que se rellenan de color con el avance (la barra de progreso es de trazos y se vuelve línea sólida).
- **El acento es neutro** (tiza en oscuro y proyección, tinta azul en claro) para que ningún color de concepto se confunda con «la acción principal».
- **Sin rojo** en avisos ni errores (ley 6: cero castigo): lo que hay que corregir usa borde punteado, icono y mensaje.
- **Proyección más estricta:** contraste 7:1, bordes más gruesos y letra raíz al 125 %.
- **Fuentes solo latinas:** cubren todo el español y pesan unos 77 KB entre las cuatro.
- **`styleguide.html` en la raíz**, por eso `build-site.js` lo publica; los `README.md` de carpetas no se publican.
- **El tema elegido no se guarda aquí**; se guarda en M02 con el resto de ajustes.

## M02 — Núcleo

Detalle en `docs/contracts/core.md`.

## M03 — Contenido

`loadLesson(id)`, `loadGame(id)`, `loadExercise(id)`, `loadScene(juego, id)` desde `src/engine/index.js`. Validador: `npm run validate`.

## M04 — Motor de lecciones

- `await LessonRunner.mount(el, lessonId, { mode, screen, onExit })` devuelve `{ next, back, goTo, destroy }`.
- `registerScreenType(tipo, factory)`: `factory()` devuelve `{ render(pantalla, ctx), destroy() }`.
- Falta: avisos del validador en la vista previa, prueba de humo en navegador, prueba en televisor.

## M05 — Escena y orquesta

- `await Stage.mount(el, sceneId, { gameId })`; `RECIPES[nombre](stage, parámetros)` devuelve una promesa.
- `createConductor()`: `load(trace)`, `attach({ id, render, reset })`, `play`, `pause`, `step`, `back`, `seek`, `setSpeed`.
- Un casillero recibe el valor de la variable que coincide con su `label`.
- Las pantallas `code` con `traceId` muestran «Ver por dentro». `loadTrace(juego, id)` carga el trace.
- Falta: que las lecciones pidan recetas (cambia el formato), prueba en celular.
