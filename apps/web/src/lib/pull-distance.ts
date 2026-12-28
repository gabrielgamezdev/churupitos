// Cuánto baja el indicador de «estirar para actualizar» por lo que baja el dedo (M17):
// al principio casi a la par, y cada vez cuesta más, sin un tope en seco. Con el umbral de
// 64 px (pull-to-refresh.tsx), llega con unos 125 px de dedo.
export const PULL_MAX_PX = 96;
const PULL_RESISTANCE_PX = 115;

export function pullDistance(fingerPx: number) {
  if (fingerPx <= 0) return 0;
  return PULL_MAX_PX * (1 - Math.exp(-fingerPx / PULL_RESISTANCE_PX));
}
