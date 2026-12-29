import type { Debt } from "@/features/debts/queries";
import type { Service, ServiceCharge } from "@/features/services/queries";
import type { Currency } from "@/lib/money";
import { lastDay, monthOf } from "@/lib/months";

// Lo que ya tiene destino este mes (M20): las cuotas que vencen hasta fin de mes y no están
// pagadas (lo que les falta, si van en partes) y los servicios del mes por cobrar, por moneda.
// Se dice aparte, debajo del total: no se resta, porque ese dinero sigue ahí hasta pagarlo.
export function committedThisMonth(
  debts: Debt[],
  services: Service[],
  charges: ServiceCharge[],
  today: string,
) {
  const end = lastDay(monthOf(today));
  const amounts: Partial<Record<Currency, number>> = {};
  const add = (currency: Currency, cents: number) => {
    if (cents > 0) amounts[currency] = (amounts[currency] ?? 0) + cents;
  };
  for (const debt of debts) {
    if (debt.direction !== "payable" || debt.paidOn !== null || !debt.dueOn || debt.dueOn > end) {
      continue;
    }
    add(debt.currency, debt.amountCents - debt.coveredCents);
  }
  const byId = new Map(services.map((service) => [service.id, service]));
  for (const charge of charges) {
    const service = byId.get(charge.serviceId);
    if (!service || charge.operationId !== null || charge.marked) continue;
    add(service.currency, service.priceCents);
  }
  return amounts;
}
