import { useEffect, useState } from "react";

import {
  applyAppearance,
  readAppearance,
  saveAppearance,
  syncThemeColor,
  type Appearance,
} from "./appearance";

// La apariencia elegida y cómo cambiarla: se aplica al momento y se guarda en el aparato.
export function useAppearance() {
  const [appearance, setAppearance] = useState(readAppearance);
  const change = (next: Partial<Appearance>) => {
    const value = { ...appearance, ...next };
    setAppearance(value);
    saveAppearance(value);
    applyAppearance(value);
  };
  return [appearance, change] as const;
}

// Con el tema del teléfono, la barra del sistema sigue al teléfono cuando cambia.
export function useThemeColorSync() {
  useEffect(() => {
    syncThemeColor();
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => syncThemeColor();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
}
