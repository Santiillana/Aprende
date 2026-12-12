# Contrato del núcleo (M02) · `src/core/`

> Versión 1 · 12 de diciembre de 2026. Quien use el núcleo importa **solo** de `src/core/index.js`.
> Un cambio en este contrato se decide, se anota en `docs/DECISIONS.md` y se actualizan los vecinos.

Todo se puede usar de dos formas: las **instancias** listas (`bus`, `store`, `storage`, `router`, `a11y`)
y las **fábricas** (`createBus()`, etc.) para pruebas o para tener varias instancias. Los métodos están
ligados a su objeto: `const { on } = bus;` funciona igual que `bus.on`.

**Reglas generales.** En desarrollo (`isDevelopment()`: `localhost`, `127.0.0.1`, `*.local`, o Node sin
`NODE_ENV=production`; se puede forzar con `globalThis.APRENDE_DEV`) los errores de contrato lanzan
excepción. En producción se avisa por consola y la app sigue.

## 1. Bus: `bus`

| Método | Qué hace |
| --- | --- |
| `bus.on(evento, fn)` | Suscribe `fn(dato, evento)`. Devuelve la función que cancela. La misma `fn` no se suscribe dos veces al mismo evento |
| `bus.once(evento, fn)` | Como `on`, pero se cancela tras la primera emisión |
| `bus.off(evento, fn)` | Cancela una suscripción |
| `bus.emit(evento, dato)` | Entrega el dato a los oyentes. Devuelve cuántos lo recibieron |
| `bus.listenerCount(evento)`, `bus.clear()` | Ayudas de depuración y pruebas |

- **Evento fuera del catálogo:** lanza en desarrollo (al emitir **y** al suscribir, para cazar errores de
  escritura); en producción se ignora y se avisa una sola vez por nombre.
- **Dato incompleto:** en desarrollo, `emit` lanza si falta una clave obligatoria (tabla de abajo).
- **Un oyente que falla** no impide que los demás reciban el evento. En desarrollo el error se relanza
  *después* de avisar a todos; en producción se reporta por consola.
- **Ciclos:** más de 50 emisiones anidadas lanzan «Ciclo en bus.emit».
- Lo que se cancela durante una emisión ya no recibe ese evento.

**Catálogo** (`EVENT_CATALOG`, sección 5.5 del diseño; claves obligatorias del dato):

| Evento | Dato mínimo | Emite → escucha |
| --- | --- | --- |
| `lesson:start` | `lessonId` | Motor de lecciones → Progreso, Libreta, HUD |
| `lesson:screen` | `lessonId`, `screenId` | ídem |
| `lesson:complete` | `lessonId` | ídem |
| `trace:step` | `index` | Director → Instrumentos, narración |
| `trace:end` | — | ídem |
| `exercise:attempt` | `exerciseId`, `correct` | Motor de ejercicios → Progreso, estrellas, pistas |
| `exercise:solved` | `exerciseId` | ídem |
| `concept:unlocked` | `conceptId` | Motor de lecciones → Libreta, personaje |
| `review:done` | — | Repaso relámpago → Progreso, Libreta |
| `level:unlocked` | `levelId` | Mapa y Jefes → HUD, escena, progreso |
| `boss:phase` | `bossId`, `phase` | ídem |
| `boss:defeated` | `bossId` | ídem |
| `progress:changed` | — | Progreso → Guardado, HUD |
| `settings:changed` | — | Ajustes → todas las vistas |

El dato puede traer más claves que las obligatorias. Los módulos que emiten cada evento pueden pedir
claves obligatorias adicionales editando `src/core/events.js` (y anotándolo).

## 2. Estado: `store`

Estado **pequeño, plano y solo JSON**. Todo lo que entra se valida y se **congela en profundidad**
(incluidos los objetos que entrega quien llama): nadie modifica el estado por fuera.

**Las rutas son arreglos** de claves, porque los ids de lección llevan puntos:
`['lessons', 'pseint.l02.variables', 'done']`. Un texto suelto es una clave de primer nivel.

| Método | Qué hace |
| --- | --- |
| `store.get()` / `store.get(ruta)` | Estado completo / valor en la ruta (`undefined` si no existe). `get(undefined)` lanza |
| `store.select(selector)` | `selector(estado)` en este instante |
| `store.set(ruta, valor)` | Escribe; crea los objetos intermedios. Devuelve `true` si cambió algo |
| `store.remove(ruta)` | Quita la clave. Devuelve `true` si existía |
| `store.update(objeto \| fn)` | Mezcla por claves de **primer nivel** (cada clave reemplaza su rebanada). `fn(estado)` devuelve el objeto. Una sola notificación |
| `store.replace(estado)` | Reemplaza todo (cambio de perfil, importar) |
| `store.watch(selector, fn, { equals, immediate })` | `fn(nuevo, anterior)` solo cuando el valor seleccionado cambia (`Object.is` por defecto). Devuelve la función que cancela |

- **Rechaza** (lanza `TypeError`): funciones, fechas, `Map`/`Set`, instancias de clases, `undefined`,
  `NaN`/`Infinity`, símbolos, BigInt, ciclos, y las claves `__proto__`, `constructor`, `prototype`.
- Escribir el mismo valor no crea estado nuevo ni avisa a nadie (la identidad se conserva).
- Lo que no cambia conserva su identidad (estructura compartida).
- No se puede escribir dentro de algo que no es un objeto (`['n', 'x']` con `n = 5` lanza).
- Un observador que reescribe lo que observa se corta a los 50 niveles («Ciclo en store.update»).
- Un observador que falla se trata igual que un oyente del bus.
- El `store` de `index.js` empieza vacío (`{}`): cada módulo dueño de una rebanada la registra (M07: progreso).

## 3. Guardado: `storage`

Guarda **documentos** `{ v, ... }` (objeto simple con `v` entera ≥ 1) en `localStorage` como JSON.

```js
const key = storageKey({ profile: 'p1', competence: 'pseint', domain: 'progress' });
// → 'aprende:v1:p1:pseint:progress'   (cada parte: a-z, 0-9, '-', '_'; máx. 40)

const schema = { version: 2, migrations: { 1: (doc) => ({ ...doc, settings: {} }) }, validate: (doc) => [] };
const result = storage.load(key, schema);   // { status, value, ... }
storage.save(key, { v: 2, ... });           // { ok, persisted, reason? }
```

`load` siempre devuelve un objeto con `status`:

| `status` | Significa | Campos extra |
| --- | --- | --- |
| `'empty'` | No hay nada guardado | — |
| `'ok'` | Leído, versión actual | `value` |
| `'migrated'` | Era de una versión anterior: migrado, guardado de nuevo y con copia de lo anterior | `value`, `fromVersion` |
| `'corrupt'` | Dañado, sin versión, con migración que falta o falla, o rechazado por `validate` | `reason`, `backupKey` |
| `'newer'` | Guardado por una versión más nueva de la app | `foundVersion` |

- **Migraciones:** `migrations[vOrigen](doc)` devuelve el documento nuevo; el núcleo le pone `v` solo y
  encadena versión por versión. `validate(doc)` devuelve un arreglo de problemas (vacío = válido).
- **Nada se pierde:** un documento `corrupt` se copia a `<clave>~corrupt` antes de que nadie lo
  sobrescriba; antes de migrar se copia lo anterior a `<clave>~pre-v<N>`. Se leen con `storage.raw(clave)`.
- **Datos más nuevos protegidos:** tras un `'newer'`, `save` sobre esa clave devuelve
  `{ ok: false, reason: 'datos-mas-nuevos' }` salvo que se pase `{ force: true }`.
- **Sin `localStorage` o cuota llena:** la app sigue; el valor queda en memoria temporal y `save`
  devuelve `persisted: false` con `reason` (`'no-disponible'` o `'cuota-llena'`).
  `storage.status()` → `{ mode: 'persistent' | 'memory', reason }`. `storage.onModeChange(fn)` avisa al
  cambiar de modo (y vuelve a `'persistent'` cuando todo lo pendiente se pudo guardar).
  **El aviso visible lo pinta la interfaz** (el núcleo no conoce la UI); mira `demo/core-demo.js`.
- `storage.list(prefijo?)` devuelve las claves principales (sin copias `~`), ordenadas: sirve para
  listar perfiles (`aprende:v1:`). `storage.remove(clave)` borra.
- `save` lanza `TypeError` si el documento no es un objeto simple con `v`.

**No incluye** (es de M07): el código de exportación `APR1.<datos>.<checksum>`, el límite de 3 perfiles,
ni la forma del progreso guardado.

## 4. Rutas: `router`

Rutas por hash. El núcleo no conoce lecciones: la app registra sus rutas.

```js
router.define('home', '/').define('map', '/mapa').define('lesson', '/leccion/:id');
router.onChange((route) => render(route));
router.start();                                  // avisa la ruta inicial y escucha el hash
router.go('/leccion/pseint.l02.variables');      // también acepta '#/mapa'; { replace: true } no deja historial
router.href('lesson', { id: 'pseint.l02.variables' }, { pantalla: 3 }); // '#/leccion/pseint.l02.variables?pantalla=3'
```

- **Objeto de ruta:** `{ name, path, params, query, hash, notFound }`. Un hash que no coincide con nada
  llega como `{ name: null, notFound: true }`; **no se redirige solo**: lo decide quien consume el router.
- `define` — gana la primera ruta que coincida (pon las fijas antes que las de parámetros). Los
  parámetros se decodifican; un `%` mal formado se trata como ruta inexistente.
- `resolve(texto)` interpreta sin navegar; `current()` lee la barra de direcciones; `stop()` deja de escuchar.
- No repite avisos para el mismo destino. No hay guardas de salida («¿seguro que quieres salir?»).

## 5. Accesibilidad: `a11y`

| Método | Qué hace |
| --- | --- |
| `a11y.announce(mensaje, { assertive })` | Anuncia a lectores de pantalla (región `aria-live` educada; `assertive` = `role="alert"`, solo para errores). Solo texto. Devuelve `false` si no se pudo |
| `a11y.moveFocus(elemento \| selector, { preventScroll })` | Mueve el foco; si no es enfocable, le pone `tabindex="-1"` mientras lo tenga. Devuelve `false` si no lo encontró |
| `a11y.saveFocus()` | Devuelve la función que restaura el foco actual (al cerrar un modal) |
| `a11y.prefersReducedMotion()` | `true` si hay que reducir el movimiento |
| `a11y.setMotionPreference('system' \| 'reduce' \| 'full')`, `a11y.motionPreference()` | Elección del aprendiz (la guarda M15 en Ajustes) |
| `a11y.onMotionChange(fn)` | `fn(reducido)` cuando cambia el efecto final |

- Publica `data-motion="reduced" | "full"` en `<html>`. **Ese atributo es el contrato con los estilos** (M01/M05).
- Las regiones `aria-live` se ocultan con el objeto `style` (CSSOM): no dependen de ninguna hoja de estilos.
- Sin documento (Node) nada falla: `announce` y `moveFocus` devuelven `false`.

## 6. Otras exportaciones

`createBus`, `createStore`, `createStorage`, `createRouter`, `createA11y`, `storageKey`, `isDevelopment`,
`EVENT_CATALOG`, `EVENT_NAMES`, `createMemoryBackend` (almacén en memoria con la interfaz de `localStorage`).

## 7. Qué NO hace el núcleo

No conoce lecciones, juego ni interfaz; no dibuja nada; no define la forma del progreso; no exporta ni
importa avances; no redirige rutas; no muestra avisos visibles.
