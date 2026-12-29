import { describe, expect, it } from "vitest";

import type { Debt } from "@/features/debts/queries";
import type { Service, ServiceCharge } from "@/features/services/queries";

import { committedThisMonth } from "./committed";

const debt = (overrides: Partial<Debt>): Debt => ({
  id: "d",
  direction: "payable",
  description: "Cuota",
  amountCents: 1000,
  currency: "USD",
  dueOn: "2026-12-20",
  paidOn: null,
  payment: null,
  position: 0,
  groupId: null,
  coveredCents: 0,
  ...overrides,
});

const service: Service = {
  id: "s",
  name: "Streaming",
  priceCents: 899,
  currency: "USD",
  everyMonths: 1,
  chargeDay: 22,
  firstMonth: "2026-11",
  endedOn: null,
  accountId: null,
  envelopeId: null,
  fundedBy: null,
  lastPayment: null,
};

const charge = (paid: boolean): ServiceCharge => ({
  serviceId: "s",
  month: "2026-12",
  dueOn: "2026-12-22",
  operationId: paid ? "o" : null,
  paidOn: paid ? "2026-12-22" : null,
  marked: false,
  paid: null,
});

describe("lo que ya tiene destino este mes", () => {
  it("las cuotas sin pagar que vencen hasta fin de mes (lo que les falta) y los servicios por cobrar", () => {
    const debts = [
      debt({ id: "a" }),
      debt({ id: "b", coveredCents: 400 }),
      debt({ id: "vencida", dueOn: "2026-11-30" }),
      debt({ id: "enero", dueOn: "2027-01-05" }),
      debt({ id: "pagada", paidOn: "2026-12-01" }),
      debt({ id: "nos-deben", direction: "receivable" }),
      debt({ id: "bs", currency: "VES", amountCents: 50_000 }),
    ];
    expect(committedThisMonth(debts, [service], [charge(false)], "2026-12-10")).toEqual({
      USD: 1000 + 600 + 1000 + 899,
      VES: 50_000,
    });
  });

  it("un servicio ya pagado no tiene destino pendiente", () => {
    expect(committedThisMonth([], [service], [charge(true)], "2026-12-10")).toEqual({});
  });
});
