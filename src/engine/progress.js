// Recuerda en qué pantalla quedó cada lección.
import { storage, storageKey } from '../core/index.js';

const KEY = storageKey({ profile: 'local', competence: 'pseint', domain: 'lecciones' });
const SCHEMA = { version: 1 };
const read = () => storage.load(KEY, SCHEMA).value ?? { v: 1, at: {} };

export const savedScreen = (lessonId) => read().at?.[lessonId] ?? 0;

export function saveScreen(lessonId, index) {
  const doc = read();
  storage.save(KEY, { ...doc, at: { ...doc.at, [lessonId]: index } });
}
