// La vibración al guardar (M17): un toque corto, solo si el teléfono sabe vibrar y no se
// apagó en Ajustes. Se guarda en cada aparato, como la apariencia.

const HAPTICS_KEY = "churupitos.vibrar";
const BUZZ_MS = 15;

export const canVibrate = () => typeof navigator !== "undefined" && "vibrate" in navigator;

export function readHaptics(storage: Pick<Storage, "getItem"> = localStorage) {
  try {
    return storage.getItem(HAPTICS_KEY) !== "no";
  } catch {
    return true;
  }
}

export function saveHaptics(on: boolean, storage: Pick<Storage, "setItem"> = localStorage) {
  try {
    storage.setItem(HAPTICS_KEY, on ? "si" : "no");
  } catch {
    // Sin almacenamiento, vale mientras dure la visita.
  }
}

export function buzz() {
  if (canVibrate() && readHaptics()) navigator.vibrate(BUZZ_MS);
}
