# Contratos públicos de los módulos

Un contrato es lo que un módulo promete a los demás. Si cambia, se anota en `DECISIONS.md` y se actualizan los módulos que lo usan. Cada módulo agrega aquí su sección al terminar.

## Estado

| Módulo | Nombre | Estado |
| --- | --- | --- |
| M00 | Fundación del repositorio | Hecho |
| M01 | Sistema de diseño | Pendiente |
| M02 | Núcleo de la aplicación | Pendiente |
| M03 | Contenido y esquemas | Pendiente |
| M04 a M21 | Resto del plan | Pendiente |

## M00 — Fundación del repositorio

Comandos npm (todos se ejecutan desde la raíz del repositorio):

| Comando | Qué garantiza |
| --- | --- |
| `npm run dev` | Servidor local en `http://localhost:5173`. Opciones: `-- --lan` (visible en la red local), `-- --port N` |
| `npm run validate` | Valida el contenido de `content/`. Hoy solo comprueba que cada JSON se pueda leer; M03 lo amplía |
| `npm run check:imports` | Falla si una importación en `src/` rompe las reglas de capas (CONTEXT.md) |
| `npm test` | Ejecuta todas las pruebas `*.test.js` con `node:test` |
| `npm run build` | Arma `_site/` con `index.html`, `src/`, `content/` y `assets/` |
| `npm run check` | `check:imports` + `validate` + `test`. Debe estar en verde antes de cada commit |

Herramientas que se suman a `npm run check` en módulos posteriores: `check-contrast` (M01), `size-budget` (M20).

Publicación: un push a `main` ejecuta `check` y publica `_site/` en GitHub Pages.
