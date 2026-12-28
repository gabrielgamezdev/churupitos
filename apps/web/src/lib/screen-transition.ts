import { isFormScreen, isSectionRoot, sectionOf } from "@/components/sections";

// Cómo se pasa de una pantalla a otra (M17), con las View Transitions del navegador: la
// regla decide el tipo y styles.css lo dibuja. Entrar en algo llega desde la derecha y
// volver, desde la izquierda; cambiar de sección se funde; un formulario sube desde abajo,
// como el ＋, y baja al salir. Cambiar solo de mes o de filtro no se anima.

export type ScreenTransition = "forward" | "back" | "tab" | "form-open" | "form-close";

interface Place {
  pathname: string;
  // La posición en el historial que guarda TanStack Router (`__TSR_index`).
  index: number;
}

const depth = (pathname: string) => pathname.split("/").filter(Boolean).length;

// La barra, para saltar de sección desde dentro de otra, pasa un instante por la primera
// pantalla de la sección de antes (tab-bar.tsx): ese paso no se anima.
let skipTo: string | null = null;
export function skipNextTransitionTo(pathname: string) {
  skipTo = pathname;
}

export function screenTransition(from: Place | undefined, to: Place): ScreenTransition | false {
  const skipped = skipTo;
  skipTo = null;
  if (!from || from.pathname === to.pathname || to.pathname === skipped) return false;
  const fromForm = isFormScreen(from.pathname);
  const toForm = isFormScreen(to.pathname);
  if (toForm && !fromForm) return "form-open";
  if (fromForm && !toForm) return "form-close";
  if (isSectionRoot(to.pathname) && sectionOf(from.pathname) !== sectionOf(to.pathname)) {
    return "tab";
  }
  // Sin moverse en el historial (una navegación que reemplaza), lo dice la profundidad.
  if (to.index === from.index)
    return depth(to.pathname) < depth(from.pathname) ? "back" : "forward";
  return to.index < from.index ? "back" : "forward";
}

// El nombre que une la cifra de una tarjeta de moneda con la de su pantalla.
export const amountTransitionName = (currency: string) => `amount-${currency.toLowerCase()}`;
