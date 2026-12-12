// Lógica pura de navegación: en qué pantalla y en qué sub-paso va el aprendiz.
export const stepCount = (screen) => screen.steps?.length || 1;

export const clampScreen = (screens, index) =>
  Math.min(Math.max(Math.trunc(Number(index)) || 0, 0), screens.length - 1);

// Devuelve la nueva posición, o null si ya no hay más hacia adelante (lección terminada).
export function forward(screens, { screen, step }) {
  if (step + 1 < stepCount(screens[screen])) return { screen, step: step + 1 };
  if (screen + 1 < screens.length) return { screen: screen + 1, step: 0 };
  return null;
}

export function backward(screens, { screen, step }) {
  if (step > 0) return { screen, step: step - 1 };
  if (screen > 0) return { screen: screen - 1, step: stepCount(screens[screen - 1]) - 1 };
  return { screen: 0, step: 0 };
}
