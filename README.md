# Aprende

Plataforma web gratuita donde cada competencia es un juego y cada tema es una aventura. El primer juego es **Ciudad Algoritmo** (PSeInt y diagramas de flujo), pensado para adultos que empiezan de cero y juegan sobre todo en el celular.

> Aprende no está afiliada a PSeInt.

Estado: en construcción por módulos (M00 a M21). El diseño completo está en el documento «Diseño de la plataforma y plan de construcción por módulos».

## Cómo trabajar en local

Necesitas [Node.js](https://nodejs.org) 20 o superior. No hay que instalar nada más (cero dependencias).

```
npm run dev      # servidor local en http://localhost:5173
npm run check    # revisa importaciones, contenido y pruebas (debe estar en verde)
```

Otros comandos:

| Comando | Qué hace |
| --- | --- |
| `npm run dev -- --lan` | Lo muestra también en el celular (misma red wifi); imprime la dirección |
| `npm run dev -- --port 3000` | Cambia el puerto |
| `npm run validate` | Valida el contenido de `content/` |
| `npm run check:imports` | Revisa que ninguna carpeta importe lo que no debe |
| `npm test` | Pruebas unitarias y de humo |
| `npm run build` | Arma la carpeta `_site/` que se publica |

Abrir `index.html` con doble clic no funciona: los módulos ES y la carga de JSON necesitan el servidor local.

## Publicación

Cada `push` a `main` ejecuta `npm run check` y, si todo está en verde, publica el sitio en GitHub Pages con GitHub Actions. En el repositorio, la opción **Settings → Pages → Source** debe estar en **GitHub Actions**.

## Estructura

La estructura completa y las reglas de dependencia están en [`docs/CONTEXT.md`](docs/CONTEXT.md). Los contratos de cada módulo, en [`docs/CONTRACTS.md`](docs/CONTRACTS.md). Cada decisión grande, en [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Licencias

- Código: MIT (por confirmar, decisión 13 del diseño).
- Contenido educativo: CC BY-SA 4.0 (por confirmar, decisión 13 del diseño).
- Fuentes e iconos de terceros: ninguno todavía. Cada uno que se agregue se anota aquí con su licencia.
