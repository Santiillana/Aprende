# M03 — completo

- Mitad A: 12 esquemas, catálogo, glosario, contenido de ejemplo, `content-loader.js`.
- Mitad B: `tools/validate-content.js`, `tools/validate/`, pruebas y `package.json`.
- Comandos (Node 22 o superior): `npm test` y `npm run validate`.

## Para anotar en DECISIONS.md
- Se agregó el acto `cierre` (lo usa el Anexo A; la sección 5.4 no lo incluye).
- Acción del aprendiz: la ley 5 permite 3 pantallas pasivas seguidas; M03 y el Anexo A sugieren 2.
  Gana la ley: aviso en la 3.ª y error en la 4.ª.
- `primerIndice: 1` es provisional hasta copiar el perfil del instructor (decisión 4).
- El validador trae su propio JSON Schema reducido (sin dependencias): si un esquema usa una
  palabra clave nueva, hay que agregarla en `tools/validate/schema.js`.
