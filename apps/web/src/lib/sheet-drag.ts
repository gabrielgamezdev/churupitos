// Arrastrar una hoja hacia abajo para cerrarla (M17), como en Android e iOS. La hoja sigue
// al dedo 1:1 hacia abajo; hacia arriba no tiene adónde ir y se resiste cada vez más. Al
// soltar se cierra si bajó una cuarta parte de su alto o si se lanzó deprisa; si no, vuelve.

// px/ms: la velocidad de un lanzamiento, la que usa vaul.
const FLING_VELOCITY = 0.4;
const DISMISS_FRACTION = 0.25;

export function dragOffset(fingerPx: number) {
  if (fingerPx >= 0) return fingerPx;
  return -12 * Math.log1p(-fingerPx / 12);
}

export function shouldDismiss(offsetPx: number, elapsedMs: number, sheetHeightPx: number) {
  if (offsetPx <= 0) return false;
  const velocity = offsetPx / Math.max(elapsedMs, 1);
  return (
    offsetPx > sheetHeightPx * DISMISS_FRACTION || (offsetPx > 10 && velocity > FLING_VELOCITY)
  );
}
