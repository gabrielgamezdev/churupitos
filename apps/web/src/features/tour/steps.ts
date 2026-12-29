// El recorrido guiado (M22): unos pocos pasos sobre Inicio, cada uno sobre una pieza que se
// marca con `data-tour`. Uno sin su pieza a la vista (no hay nada «Para revisar») se salta.
export type TourStep = { target: string; title: string; text: string };

export const TOUR_STEPS: TourStep[] = [
  {
    target: "currencies",
    title: "Lo que hay",
    text: "Cada moneda por su lado: los bolívares y los dólares nunca se suman. Toca una para ver sus cuentas.",
  },
  {
    target: "stats",
    title: "Estadísticas",
    text: "En qué se fue el dinero, qué sobre prestó más, cuánto se fue en comisiones y a qué tasa se compraron dólares.",
  },
  {
    target: "attention",
    title: "Para revisar",
    text: "Lo que pide atención: un sobre en descubierto, una cuota o un servicio que se cobra ya, lo que falta por cobrar.",
  },
  {
    target: "register",
    title: "Registrar",
    text: "Un gasto, un ingreso o un movimiento entre sobres, cuentas y monedas, en pocos toques. También leyendo la captura de un pago.",
  },
  {
    target: "budget",
    title: "Presupuesto",
    text: "Cada mes, lo que se espera cobrar, la tasa de cada cobro y cómo se reparte entre los sobres.",
  },
  {
    target: "debts",
    title: "Deudas y servicios",
    text: "Las cuotas de cada compra («3 de 6») y los servicios de cada mes, que avisan antes de que falte el dinero.",
  },
];

// Si ya se vio en este aparato: la demo lo enseña sola solo la primera vez.
export const TOUR_SEEN_KEY = "churupitos.recorrido";

export function tourSeen() {
  try {
    return localStorage.getItem(TOUR_SEEN_KEY) !== null;
  } catch {
    return false;
  }
}
