// El recorrido de la demo (M22): cada paso, una pantalla y una pieza de ella que se resalta
// (un selector de CSS), o ninguna, para hablar de la app entera. `npm run demo:snapshot` lee
// de aquí las pantallas que tiene que fotografiar: cada `path` va entre comillas dobles.
export type DemoStep = { path: string; target: string | null; title: string; text: string };

// Ahorro, el sobre con la meta, en supabase/demo/demo-data.sql.
const SAVINGS = "00000000-0000-4000-b000-00000000d001";

export const DEMO_STEPS: DemoStep[] = [
  {
    path: "/",
    target: null,
    title: "Esto es Churupitos",
    text: "Las finanzas de un hogar en Venezuela: bolívares y dólares, varias cuentas y el dinero repartido en sobres. Te enseño cómo funciona, con datos inventados.",
  },
  {
    path: "/",
    target: "[data-tour=currencies]",
    title: "Lo que hay",
    text: "Cada moneda por su lado: los bolívares y los dólares nunca se suman. Debajo, lo que ya tiene destino este mes.",
  },
  {
    path: "/",
    target: "[data-tour=attention]",
    title: "Para revisar",
    text: "Lo que pide atención: un sobre en negativo, una cuota vencida, un ingreso por cobrar o el mes que viene sin preparar.",
  },
  {
    path: "/envelopes",
    target: "[data-tour=envelopes]",
    title: "Los sobres",
    text: "Cada parte del dinero tiene un fin: comida, hogar, ahorro… Un sobre dice cuánto le queda y en qué cuenta está, porque no se paga desde un banco con dinero que está en otro.",
  },
  {
    path: `/envelopes/${SAVINGS}`,
    target: "section[aria-labelledby=goal-title]",
    title: "Una meta",
    text: "Un sobre puede tener una meta: cuánto juntar y para cuándo. Dice cuánto lleva y cuánto toca poner cada mes.",
  },
  {
    path: "/operations/new",
    target: "main form",
    title: "Registrar",
    text: "Un gasto, un ingreso o un movimiento entre sobres, cuentas y monedas: el monto, la cuenta y el sobre, en pocos toques. También lee la captura de un pago.",
  },
  {
    path: "/budget",
    target: "section[aria-labelledby=incomes-title]",
    title: "Los cobros del mes",
    text: "Lo que se espera cobrar y lo cobrado, cada cobro con su tasa: en un mes pueden convivir varias.",
  },
  {
    path: "/budget",
    target: "section[aria-labelledby=plan-title]",
    title: "El reparto",
    text: "Cada mes se reparte lo que entra entre los sobres. Si un sobre se queda corto, otro le presta.",
  },
  {
    path: "/debts",
    target: "section[aria-labelledby=payable-title]",
    title: "Deudas y cuotas",
    text: "Lo que se debe y lo que deben. Las compras en cuotas se agrupan («2 de 6»), y una cuota se puede pagar por partes.",
  },
  {
    path: "/debts?view=services",
    target: "section[aria-labelledby=month-services-title]",
    title: "Servicios",
    text: "Internet, el teléfono, las suscripciones: cuánto cuestan, cuándo se cobran y si ya se pagaron este mes. Avisan antes de que falte el dinero.",
  },
  {
    path: "/stats",
    target: "section[aria-labelledby=spending-title]",
    title: "Estadísticas",
    text: "En qué se fue el dinero, qué sobre prestó más, cuánto se fue en comisiones y a qué tasa se compraron dólares, mes a mes.",
  },
  {
    path: "/",
    target: null,
    title: "Eso es Churupitos",
    text: "Una app hecha a la medida de un hogar, para dejar los Excels. Gracias por mirarla.",
  },
];
