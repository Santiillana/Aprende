# Decisiones

Cada decisión grande: fecha, qué se decidió, alternativas y razón. Las decisiones de producto del documento de diseño (sección 11) siguen su valor por defecto mientras no se anote aquí un cambio.

## D-001 — Pruebas con `node:test`

- **Fecha:** 2026-12-12 (M00)
- **Decisión:** las pruebas usan el ejecutor incluido en Node (`node --test`), sin librerías.
- **Alternativas:** Vitest o Jest.
- **Razón:** cero dependencias; el diseño exige que solo haya herramientas de desarrollo propias y simples.

## D-002 — `exercises/` en la capa de `engine/` (provisional)

- **Fecha:** 2026-12-12 (M00)
- **Decisión:** `check-imports` trata `src/exercises/` como capa 2, igual que `src/engine/`: pueden importarse entre sí por su `index.js`.
- **Alternativas:** capa propia entre `engine` y `game`.
- **Razón:** el diseño (5.3) no ubica `exercises/` en `core ← ui ← engine ← game ← app`. Se revisa al construir M10; si cambia, se edita la tabla `LAYERS` de `tools/check-imports.js`.

## D-003 — Publicación con GitHub Actions y carpeta `_site`

- **Fecha:** 2026-12-12 (M00)
- **Decisión:** el flujo ejecuta `npm run check` y publica una carpeta `_site/` que solo contiene `index.html`, `src/`, `content/` y `assets/`.
- **Alternativas:** publicar desde la rama (raíz del repositorio).
- **Razón:** `tools/`, `tests/` y `docs/` no deben ir al sitio, y la publicación queda bloqueada si `check` falla. Si más adelante hay archivos en la raíz que publicar (por ejemplo el service worker, M20), se anotan en `tools/build-site.js`.

## D-004 — Servidor de desarrollo propio

- **Fecha:** 2026-12-12 (M00)
- **Decisión:** `tools/dev-server.js` (unas 80 líneas, solo módulos de Node) en lugar de un paquete como `serve` o `vite`.
- **Alternativas:** `npx serve`, `vite`.
- **Razón:** cero dependencias, mismo comportamiento en cualquier computador y opción `--lan` para probar en el celular, que es el dispositivo principal.

## D-005 — Límites de tamaño pendientes de automatizar

- **Fecha:** 2026-12-12 (M00)
- **Decisión:** el límite de 300 líneas por archivo y 40 por función (5.3) rige desde ya, pero aún no lo comprueba ningún script.
- **Razón:** el diseño reparte las revisiones automáticas entre M03 (validador) y M20 (`size-budget`). Mientras tanto se revisa a mano en cada módulo.

## D-006 — Carpetas vacías marcadas con README.md

- **Fecha:** 2026-12-12 (M00)
- **Decisión:** cada carpeta que aún no tiene archivos lleva un `README.md` corto que dice para qué sirve y qué módulo la llena, en lugar de un `.gitkeep`.
- **Alternativas:** `.gitkeep` (archivo oculto vacío).
- **Razón:** Git no guarda carpetas vacías y los archivos ocultos se pierden al subir con arrastrar desde un explorador de archivos. Un README es visible y GitHub lo muestra al entrar a la carpeta. `tools/build-site.js` no lo publica en el sitio.
