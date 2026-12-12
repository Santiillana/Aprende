// Validador mínimo de JSON Schema: solo las palabras clave que usan nuestros esquemas.
const FIXES = {
  title: 'ponle un título', alt: 'describe la escena para lectores de pantalla',
  hints: 'pon exactamente 3 pistas: orienta, acota y casi lo dice',
  feedback: 'escribe una retroalimentación por cada error típico',
  explain: 'escribe el porqué de la solución',
  misconception: 'declara el malentendido que ataca (m01 a m11)',
  newTerms: 'deja máximo 1 término nuevo; parte la pantalla en dos',
};

const typeOf = (v) => {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return Number.isInteger(v) ? 'integer' : typeof v;
};

function fail(ctx, path, problem) {
  const key = [...path].reverse().find((part) => FIXES[part]);
  ctx.errors.push({ path, problem: `${path.join('.') || '(raíz)'}: ${problem}`,
    fix: FIXES[key] ?? `revisa ese campo en el esquema ${ctx.name}` });
}

function checkValue(s, v, path, ctx) {
  const type = typeOf(v);
  const types = [s.type ?? []].flat();
  if (types.length && !types.includes(type) && !(type === 'integer' && types.includes('number'))) {
    return fail(ctx, path, `debe ser ${types.join(' o ')} y es ${type}`);
  }
  if ('const' in s && v !== s.const) fail(ctx, path, `debe valer ${s.const}`);
  if (s.enum && !s.enum.includes(v)) fail(ctx, path, `solo admite: ${s.enum.join(', ')}`);
  if (type === 'string' && s.pattern && !new RegExp(s.pattern).test(v)) fail(ctx, path, 'formato no válido');
  if (type === 'string' && v.length < (s.minLength ?? 0)) fail(ctx, path, 'está vacío');
  if (type === 'integer' && v < (s.minimum ?? -Infinity)) fail(ctx, path, `mínimo ${s.minimum}`);
}

function checkArray(s, v, path, ctx) {
  if (v.length < (s.minItems ?? 0)) fail(ctx, path, `necesita al menos ${s.minItems} elemento(s)`);
  if (v.length > (s.maxItems ?? Infinity)) fail(ctx, path, `admite máximo ${s.maxItems}`);
  if (s.items) v.forEach((item, i) => walk(s.items, item, [...path, i], ctx));
}

function checkObject(s, v, path, ctx) {
  const needed = [...(s.required ?? [])];
  for (const [key, deps] of Object.entries(s.dependentRequired ?? {})) {
    if (key in v) needed.push(...deps);
  }
  needed.filter((key) => !(key in v)).forEach((key) => fail(ctx, [...path, key], `falta "${key}"`));
  for (const [key, value] of Object.entries(v)) {
    if (s.properties?.[key]) walk(s.properties[key], value, [...path, key], ctx);
    else if (s.additionalProperties === false) fail(ctx, [...path, key], 'campo desconocido');
  }
}

function walk(s, v, path, ctx) {
  if (s.$ref) return walk(ctx.schemas.get(s.$ref), v, path, ctx);
  checkValue(s, v, path, ctx);
  if (Array.isArray(v)) checkArray(s, v, path, ctx);
  if (typeOf(v) === 'object' && (s.properties || s.required)) checkObject(s, v, path, ctx);
  for (const part of s.allOf ?? []) walk(part, v, path, ctx);
  if (s.if) {
    const probe = { ...ctx, errors: [] };
    walk(s.if, v, path, probe);
    const branch = probe.errors.length ? s.else : s.then;
    if (branch) walkBranch(branch, v, path, ctx);
  }
}

// Las ramas then/else solo exigen campos; no vuelven a revisar los demás.
function walkBranch(branch, v, path, ctx) {
  (branch.required ?? []).filter((key) => !(key in v))
    .forEach((key) => fail(ctx, [...path, key], `falta "${key}"`));
}

export function checkSchema(schemas, name, data) {
  const ctx = { schemas, name, errors: [] };
  walk(schemas.get(name), data, [], ctx);
  return ctx.errors;
}
