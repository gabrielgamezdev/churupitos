import type { Currency } from "@/lib/money";

import type { Service, ServiceCharge } from "./queries";
import { chargeState, paymentPlace, type ChargeState } from "./service-view";

// Lo que Inicio pone a revisar de los servicios (M18): que ninguno se quede sin cobrar por
// no tener el dinero a mano. Con los cobros del mes que siguen pendientes:
// - la celda donde se pagan que no alcanza para todos los suyos, con cuánto falta; si
//   todos los pone otra persona, para pedírselo;
// - los que vencen en unos días, hoy o ya vencieron, salvo los de una celda que no alcanza,
//   que ya salen ahí.

export type CellBalance = {
  accountId: string;
  envelopeId: string;
  currency: Currency;
  balanceCents: number;
};

export type ShortCell = {
  accountId: string;
  envelopeId: string;
  currency: Currency;
  missingCents: number;
  services: { id: string; name: string; dueOn: string; fundedBy: string | null }[];
  // Si todos los pone la misma persona de fuera, quién: el aviso es para pedírselo.
  askFrom: string | null;
};

export type DueCharge = { service: Service; charge: ServiceCharge; state: ChargeState };

// Lo que costará en la moneda de la cuenta: el precio si es la suya; si no, lo que se pagó
// la última vez en esa moneda. Sin ninguno de los dos, no se sabe.
export function estimatedCents(service: Service, currency: Currency): number | null {
  if (service.currency === currency) return service.priceCents;
  if (service.lastPayment?.currency === currency) return service.lastPayment.cents;
  return null;
}

export function serviceAlerts(
  services: Service[],
  charges: ServiceCharge[],
  cells: CellBalance[],
  accountCurrency: Record<string, Currency>,
  today: string,
) {
  const byId = new Map(services.map((service) => [service.id, service]));
  const pending = charges.flatMap((charge) => {
    const service = byId.get(charge.serviceId);
    const state = chargeState(charge, today);
    return service && state.kind !== "paid" ? [{ service, charge, state }] : [];
  });

  // Los pendientes de cada celda, con lo que costará cada uno.
  const groups = new Map<string, ShortCell & { requiredCents: number }>();
  for (const { service, charge } of pending) {
    const { accountId, envelopeId } = paymentPlace(service);
    const currency = accountId ? accountCurrency[accountId] : undefined;
    if (!accountId || !envelopeId || !currency) continue;
    const cents = estimatedCents(service, currency);
    if (cents === null) continue;
    const key = `${accountId}:${envelopeId}`;
    const group = groups.get(key) ?? {
      accountId,
      envelopeId,
      currency,
      missingCents: 0,
      requiredCents: 0,
      services: [],
      askFrom: null,
    };
    group.requiredCents += cents;
    group.services.push({
      id: service.id,
      name: service.name,
      dueOn: charge.dueOn,
      fundedBy: service.fundedBy,
    });
    groups.set(key, group);
  }

  const short: ShortCell[] = [];
  for (const { requiredCents, ...group } of groups.values()) {
    const balance = cells.find(
      (cell) => cell.accountId === group.accountId && cell.envelopeId === group.envelopeId,
    )?.balanceCents;
    const missing = requiredCents - Math.max(balance ?? 0, 0);
    if (missing <= 0) continue;
    const funders = new Set(group.services.map((service) => service.fundedBy));
    const [funder] = funders;
    short.push({
      ...group,
      missingCents: missing,
      askFrom: funders.size === 1 && funder ? funder : null,
    });
  }
  short.sort((a, b) => firstDue(a).localeCompare(firstDue(b)));

  const inShort = new Set(short.flatMap((cell) => cell.services.map((service) => service.id)));
  const due = pending.filter(
    ({ service, state }) => !inShort.has(service.id) && state.kind !== "later",
  );
  return { short, due };
}

const firstDue = (cell: ShortCell) => cell.services.map((service) => service.dueOn).sort()[0] ?? "";
