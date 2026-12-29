import { formatMoney, formatRate, type Currency } from "@/lib/money";
import { monthLabel, monthOf } from "@/lib/months";

import type { Debt, DebtDirection, DebtPayment } from "./queries";

export type DebtGroup = {
  // El mes de vencimiento, o `null` para las que no tienen fecha.
  month: string | null;
  label: string;
  // Lo que suma el grupo en cada moneda, sin mezclarlas (R1).
  totals: Partial<Record<Currency, number>>;
  debts: Debt[];
};

// Lo que deben o lo que les deben, como se enseña: lo pendiente, también agrupado por mes
// de vencimiento (del más cercano al más lejano, y las que no tienen fecha al final); y
// aparte, las pagadas en `month`, el mes en curso. Las de meses anteriores ya no se
// enseñan. Llegan ya ordenadas por fecha.
export function summarizeDebts(
  debts: Debt[],
  direction: DebtDirection,
  month: string,
): { pending: Debt[]; groups: DebtGroup[]; paid: Debt[] } {
  const own = debts.filter((debt) => debt.direction === direction);
  const pending = own.filter((debt) => debt.paidOn === null);
  const groups = new Map<string | null, DebtGroup>();
  for (const debt of pending) {
    const dueMonth = debt.dueOn ? monthOf(debt.dueOn) : null;
    let group = groups.get(dueMonth);
    if (!group) {
      const label = dueMonth ? monthLabel(dueMonth) : "Sin fecha";
      group = { month: dueMonth, label, totals: {}, debts: [] };
      groups.set(dueMonth, group);
    }
    group.debts.push(debt);
    group.totals[debt.currency] = (group.totals[debt.currency] ?? 0) + debt.amountCents;
  }
  const sorted = [...groups.values()].sort((a, b) =>
    a.month === null ? 1 : b.month === null ? -1 : a.month.localeCompare(b.month),
  );
  const paid = own.filter((debt) => debt.paidOn !== null && monthOf(debt.paidOn) === month);
  return { pending, groups: sorted, paid };
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Días de `from` a `to`, contados en el calendario: sin horas ni zonas horarias (R13).
export function daysBetween(from: string, to: string): number {
  const utc = (day: string) => {
    const [year, month, date] = day.split("-").map(Number) as [number, number, number];
    return Date.UTC(year, month - 1, date);
  };
  return Math.round((utc(to) - utc(from)) / DAY_MS);
}

// Cuándo vence una cuota, dicho desde hoy. Una vencida lo dice sin regañar.
export function dueLabel(dueOn: string, today: string): { text: string; overdue: boolean } {
  const days = daysBetween(today, dueOn);
  if (days === 0) return { text: "vence hoy", overdue: false };
  if (days === 1) return { text: "vence mañana", overdue: false };
  if (days > 1) return { text: `en ${days} días`, overdue: false };
  if (days === -1) return { text: "venció ayer", overdue: true };
  return { text: `venció hace ${-days} días`, overdue: true };
}

// Lo que se pagó, cuando no es lo que dice la deuda: «Bs 200,00 · tasa 4,00», con la
// tasa que sale de los dos montos, sin guardarla (R8). Sin gasto, o por lo mismo, nada.
export function paymentLabel(
  debt: Pick<Debt, "amountCents" | "currency"> & {
    payment: Pick<DebtPayment, "currency" | "cents"> | null;
  },
) {
  const { payment } = debt;
  if (!payment) return null;
  const paid = formatMoney(payment.cents, payment.currency);
  if (payment.currency === debt.currency) {
    return payment.cents === debt.amountCents ? null : paid;
  }
  const rate =
    payment.currency === "VES"
      ? formatRate(payment.cents, debt.amountCents)
      : formatRate(debt.amountCents, payment.cents);
  return `${paid} · tasa ${rate}`;
}

// El lugar de una cuota en su compra (M19): «3 de 6», y cuántas quedan sin pagar y cuánto
// suman. El número es su orden por fecha dentro del grupo (las sin fecha, al final).
export type Installment = { number: number; count: number; left: number; leftCents: number };

export function installmentsOf(debts: Debt[]): Record<string, Installment> {
  const groups = new Map<string, Debt[]>();
  for (const debt of debts) {
    if (!debt.groupId) continue;
    groups.set(debt.groupId, [...(groups.get(debt.groupId) ?? []), debt]);
  }
  const result: Record<string, Installment> = {};
  for (const members of groups.values()) {
    if (members.length < 2) continue;
    const ordered = [...members].sort(
      (a, b) => (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999") || a.position - b.position,
    );
    const unpaid = ordered.filter((debt) => debt.paidOn === null);
    const leftCents = unpaid.reduce((sum, debt) => sum + debt.amountCents - debt.coveredCents, 0);
    ordered.forEach((debt, index) => {
      result[debt.id] = {
        number: index + 1,
        count: ordered.length,
        left: unpaid.length,
        leftCents,
      };
    });
  }
  return result;
}
