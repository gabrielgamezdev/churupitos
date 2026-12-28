import type { Currency } from "@/lib/money";
import { addMonths, dayMonthLabel, firstDay, monthOf } from "@/lib/months";

import type { Service, ServiceCharge } from "./queries";

// Cómo se miran los servicios (M18): en qué está cada cobro, cuánto se va en ellos y dónde
// se pagan. Lo que se calcula de verdad (el calendario, lo pagado) viene de la base.

// Cuántos días antes del cobro se avisa.
export const SOON_DAYS = 3;

export type ChargeState =
  | { kind: "paid"; on: string | null }
  | { kind: "overdue"; days: number }
  | { kind: "today" }
  | { kind: "soon"; days: number }
  | { kind: "later" };

const DAY_MS = 24 * 60 * 60 * 1000;
const dayNumber = (day: string) => {
  const [year, month, date] = day.split("-").map(Number) as [number, number, number];
  return Date.UTC(year, month - 1, date) / DAY_MS;
};

// Días de `from` a `to`: positivo si `to` es después.
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);

// En qué está un cobro hoy: pagado, vencido, hoy, en unos días o más adelante.
export function chargeState(charge: ServiceCharge, today: string): ChargeState {
  if (charge.operationId !== null || charge.marked) return { kind: "paid", on: charge.paidOn };
  const days = daysBetween(today, charge.dueOn);
  if (days < 0) return { kind: "overdue", days: -days };
  if (days === 0) return { kind: "today" };
  if (days <= SOON_DAYS) return { kind: "soon", days };
  return { kind: "later" };
}

// Activo hoy: sin baja, o con una baja que todavía no llega.
export const isActive = (service: Service, today: string) =>
  service.endedOn === null || service.endedOn > today;

export type Amounts = Partial<Record<Currency, number>>;

// Lo que se va en los servicios activos, por moneda: al mes, los de cada mes; al año, esos
// doce veces y los anuales una. Con los precios, no con lo pagado.
export function serviceTotals(services: Service[], today: string) {
  const monthly: Amounts = {};
  const yearly: Amounts = {};
  for (const service of services) {
    if (!isActive(service, today)) continue;
    const perYear = service.everyMonths === 1 ? service.priceCents * 12 : service.priceCents;
    if (service.everyMonths === 1) {
      monthly[service.currency] = (monthly[service.currency] ?? 0) + service.priceCents;
    }
    yearly[service.currency] = (yearly[service.currency] ?? 0) + perYear;
  }
  return { monthly, yearly };
}

// Dónde se paga: donde se pagó la última vez o, si nunca, el sitio de partida.
export function paymentPlace(service: Service) {
  return service.lastPayment
    ? { accountId: service.lastPayment.accountId, envelopeId: service.lastPayment.envelopeId }
    : { accountId: service.accountId, envelopeId: service.envelopeId };
}

// El primer mes desde `fromMonth` en el que le toca cobrar, o `null` si para entonces ya
// se dio de baja. El día exacto (el último del mes, si es más corto) lo da la base.
export function nextChargeMonth(service: Service, fromMonth: string): string | null {
  let month = fromMonth < service.firstMonth ? service.firstMonth : fromMonth;
  const since = monthsBetween(service.firstMonth, month);
  const rest = since % service.everyMonths;
  if (rest !== 0) month = addMonths(month, service.everyMonths - rest);
  if (service.endedOn !== null && firstDay(month) > service.endedOn) return null;
  return month;
}

function monthsBetween(from: string, to: string) {
  const [fromYear, fromMonth] = from.split("-").map(Number) as [number, number];
  const [toYear, toMonth] = to.split("-").map(Number) as [number, number];
  return (toYear - fromYear) * 12 + toMonth - fromMonth;
}

// El mes del primer cobro que propone el formulario al crear uno: este, si el día del cobro
// todavía no pasó; si pasó, el que viene.
export function defaultFirstMonth(chargeDay: number, today: string) {
  const month = monthOf(today);
  return Number(today.slice(8, 10)) <= chargeDay ? month : addMonths(month, 1);
}

// Lo que dice el estado de un cobro, y si es para preocuparse.
export function chargeStateText(
  state: ChargeState,
  dueOn: string,
): { text: string; urgent: boolean } {
  switch (state.kind) {
    case "paid":
      return { text: state.on ? `Pagado el ${dayMonthLabel(state.on)}` : "Pagado", urgent: false };
    case "overdue":
      return {
        text: `Se cobraba el ${dayMonthLabel(dueOn)}: hace ${state.days} ${state.days === 1 ? "día" : "días"}`,
        urgent: true,
      };
    case "today":
      return { text: "Se cobra hoy", urgent: true };
    case "soon":
      return {
        text: `Se cobra ${state.days === 1 ? "mañana" : `en ${state.days} días`}, el ${dayMonthLabel(dueOn)}`,
        urgent: false,
      };
    case "later":
      return { text: `Se cobra el ${dayMonthLabel(dueOn)}`, urgent: false };
  }
}

// Lo que piden los servicios de cada sobre en un mes, en dólares, para Planear (M18): los
// que se cobran ese mes, por el sobre donde se pagan, con su precio si es en dólares (el plan
// es en dólares). Los de precio en bolívares no suman: el plan no los cambia de moneda.
export function serviceNeeds(services: Service[], charges: ServiceCharge[]) {
  const byId = new Map(services.map((service) => [service.id, service]));
  const needs: Record<string, { usdCents: number; names: string[] }> = {};
  for (const charge of charges) {
    const service = byId.get(charge.serviceId);
    const envelopeId = service && paymentPlace(service).envelopeId;
    if (!service || !envelopeId || service.currency !== "USD") continue;
    const need = (needs[envelopeId] ??= { usdCents: 0, names: [] });
    need.usdCents += service.priceCents;
    need.names.push(service.name);
  }
  return needs;
}
