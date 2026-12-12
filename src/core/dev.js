// Detecta si la app corre en desarrollo. En desarrollo los errores de contrato
// (eventos desconocidos, estado inválido) lanzan excepciones; en producción se avisa
// por consola y la app sigue funcionando.

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/**
 * @returns {boolean} true si estamos en desarrollo.
 * Se puede forzar con `globalThis.APRENDE_DEV = true | false` (útil en pruebas).
 */
export function isDevelopment() {
  const forced = globalThis.APRENDE_DEV;
  if (typeof forced === 'boolean') return forced;

  const host = globalThis.location?.hostname;
  if (typeof host === 'string') {
    return LOCAL_HOSTS.has(host) || host.endsWith('.local');
  }
  // Node (pruebas y herramientas): desarrollo salvo que se diga lo contrario.
  return globalThis.process?.env?.NODE_ENV !== 'production';
}
