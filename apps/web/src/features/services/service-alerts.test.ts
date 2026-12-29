import { describe, expect, it } from "vitest";

import type { Service, ServiceCharge } from "./queries";
import { serviceAlerts } from "./service-alerts";

const service = (overrides: Partial<Service>): Service => ({
  id: "s",
  name: "Servicio",
  priceCents: 1000,
  currency: "USD",
  everyMonths: 1,
  chargeDay: 22,
  firstMonth: "2026-11",
  endedOn: null,
  accountId: "billetera",
  envelopeId: "ocio",
  fundedBy: null,
  lastPayment: null,
  ...overrides,
});

const charge = (serviceId: string, dueOn: string, paid = false): ServiceCharge => ({
  serviceId,
  month: "2026-12",
  dueOn,
  operationId: paid ? `o-${serviceId}` : null,
  paidOn: paid ? dueOn : null,
  marked: false,
  paid: null,
});

const currencies = { billetera: "USD", banco: "VES" } as const;

describe("los avisos de los servicios", () => {
  it("una celda que no alcanza para lo que se le cobra este mes dice cuánto falta y para qué", () => {
    const { short, due } = serviceAlerts(
      [
        service({ id: "a", name: "A", priceCents: 900 }),
        service({ id: "b", name: "B", priceCents: 500 }),
        service({ id: "c", name: "C", priceCents: 2000 }),
      ],
      [charge("a", "2026-12-22"), charge("b", "2026-12-22"), charge("c", "2026-12-03", true)],
      [{ accountId: "billetera", envelopeId: "ocio", currency: "USD", balanceCents: 1000 }],
      currencies,
      "2026-12-10",
    );
    expect(short).toEqual([
      expect.objectContaining({
        accountId: "billetera",
        envelopeId: "ocio",
        missingCents: 400,
        askFrom: null,
        services: [expect.objectContaining({ name: "A" }), expect.objectContaining({ name: "B" })],
      }),
    ]);
    expect(due).toEqual([]);
  });

  it("si alcanza, solo salen los que se cobran en unos días, hoy o ya vencieron", () => {
    const { short, due } = serviceAlerts(
      [service({ id: "a" }), service({ id: "b" }), service({ id: "c" })],
      [charge("a", "2026-12-12"), charge("b", "2026-12-09"), charge("c", "2026-12-28")],
      [{ accountId: "billetera", envelopeId: "ocio", currency: "USD", balanceCents: 5000 }],
      currencies,
      "2026-12-10",
    );
    expect(short).toEqual([]);
    expect(due.map(({ service, state }) => [service.id, state.kind])).toEqual([
      ["a", "soon"],
      ["b", "overdue"],
    ]);
  });

  it("lo que pone otra persona y no llegó, para pedírselo", () => {
    const { short } = serviceAlerts(
      [service({ id: "a", priceCents: 10000, envelopeId: "otro", fundedBy: "Alguien" })],
      [charge("a", "2026-12-21")],
      [],
      currencies,
      "2026-12-10",
    );
    expect(short).toEqual([expect.objectContaining({ askFrom: "Alguien", missingCents: 10000 })]);
  });

  it("en otra moneda que el precio, cuenta con lo de la última vez; sin eso, no avisa", () => {
    const paidBefore = service({
      id: "a",
      accountId: "banco",
      envelopeId: "internet",
      priceCents: 2500,
      lastPayment: {
        operationId: "o",
        paidOn: "2026-11-11",
        accountId: "banco",
        envelopeId: "internet",
        currency: "VES",
        cents: 2_000_000,
        description: "Pago anterior",
      },
    });
    const never = service({ id: "b", accountId: "banco", envelopeId: "otro-sobre" });
    const { short } = serviceAlerts(
      [paidBefore, never],
      [charge("a", "2026-12-11"), charge("b", "2026-12-11")],
      [{ accountId: "banco", envelopeId: "internet", currency: "VES", balanceCents: 500_000 }],
      currencies,
      "2026-12-08",
    );
    expect(short).toEqual([
      expect.objectContaining({ envelopeId: "internet", currency: "VES", missingCents: 1_500_000 }),
    ]);
  });
});
