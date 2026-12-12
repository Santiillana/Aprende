# Aprende — Paquete de contexto

Se pega completo al abrir una conversación nueva con la IA que escribe el código. Máximo 2 páginas.

## Qué es

Aprende es una plataforma web gratuita donde cada competencia es un juego y cada tema es una aventura. Primer juego: **Ciudad Algoritmo** (PSeInt y diagramas de flujo). Público: adultos que empiezan de cero, en el celular (360 px) o proyectada en un televisor. Sin cuentas ni servidor: todo vive en el dispositivo.

## Las 8 leyes (ante una duda, gana la ley)

1. Una idea por pantalla. 2. Cero supuestos: ninguna palabra técnica sin explicar antes. 3. Analogía antes que término. 4. El concepto es la mecánica. 5. Hacer algo cada 3 pantallas. 6. Cero castigo: sin vidas, reintentos ilimitados. 7. Todo se mueve por una razón. 8. Contenido separado del motor: una lección es datos.

## Stack

- Sitio estático en GitHub Pages. JavaScript con módulos ES, **sin compilación y sin dependencias en ejecución**.
- Contenido en JSON validado con JSON Schema. Gráficos en SVG + CSS. Fuentes autohospedadas.
- Intérprete de PSeInt propio (`src/pseint/`), puro: corre en Node y en un Web Worker.
- Guardado en localStorage con versión y migraciones. Node >= 20 solo para desarrollo (`node:test`, validadores).

## Reglas de código

1. Archivos de 300 líneas o menos; funciones de 40 o menos.
2. Identificadores en inglés, comentarios y textos para el aprendiz en español.
3. Sin estilos en línea ni colores fuera de los tokens de `src/ui/tokens.css`.
4. Un archivo completo por entrega: nunca «aquí va el resto».
5. Todo drag tiene alternativa de toque o teclado. Objetivos táctiles de 44 px. WCAG 2.2 AA.
6. Los módulos hablan por el bus de eventos y por su API pública; nunca leen el estado interno de otro.
7. Nada está hecho si `npm run check` falla.

## Capas y dependencias

`core ← ui ← engine ← game ← app.js`. Una carpeta solo importa de las de su izquierda y **solo a través del `index.js` de esa carpeta**. `pseint/` y `flow/` son librerías puras: no importan de ninguna otra carpeta. `exercises/` está en la capa de `engine/` (provisional, ver DECISIONS D-002). `npm run check:imports` lo comprueba.

## Sistema de diseño (M01)

Estilo «plano técnico». Tres temas: `dark` (por defecto), `light` y `projection` (televisor). Las páginas enlazan solo `src/ui/ui.css` y fijan el tema con `data-theme` en `<html>`. Los colores se escriben SOLO en `src/ui/tokens.css`; el resto usa `var(--token)`. Cada concepto de programación tiene siempre el mismo color, icono y nombre (variable naranja, entrada azul, salida magenta, operación verde, condición amarillo, repetición turquesa, lista violeta, función coral). Nunca se usa rojo. Componentes, clases y API de JavaScript: `docs/CONTRACTS.md`, sección M01. Para verlos: `styleguide.html`.

## Estructura del repositorio

```
index.html · styleguide.html · README.md · package.json
docs/      CONTEXT · CONTRACTS · DECISIONS (más adelante: DESIGN · QUALITY · CONTENT-GUIDE)
src/       core · ui · engine · pseint · flow · exercises · game · app.js
           ui/: tokens.css · base.css · fonts.css · ui.css · theme.js · index.js · components/
content/   catalog.json · glossary.json · schemas/ · games/pseint/ (levels, lessons, scenes, exercises, bosses, passport, traces)
assets/    fonts · icons (sprite.svg) · character-parts
tools/     dev-server · build-site · check-imports · check-contrast · validate-content (más adelante: gen-traces, check-traces, size-budget)
tests/     unit · golden-programs · smoke
.github/workflows/pages.yml
```

## Comandos

`npm run dev` (servidor local; `-- --lan` para el celular) · `npm run validate` · `npm run check:imports` · `npm run check:contrast` · `npm test` · `npm run build` · `npm run check` (todo junto).

## Índice de contratos

Los contratos públicos de cada módulo viven en `docs/CONTRACTS.md`. Un contrato no se cambia por cuenta de la IA: si hay conflicto, se avisa y lo decide el dueño del proyecto.

## Estado de los módulos

M00 Fundación del repositorio: **hecho**. M01 Sistema de diseño: **hecho**. M02, M03: **hechos**. M04, M05: **parciales** (ver «Falta» en CONTRACTS.md). M06 a M21: pendientes.
