import { describe, expect, it } from "vitest";

import type { Service, ServiceCharge } from "./queries";
import {
  chargeState,
  defaultFirstMonth,
  isActive,
  nextChargeMonth,
  paymentPlace,
  serviceNeeds,
  serviceTotals,
} from "./service-view";

const service = (overrides: Partial<Service> = {}): Service => ({
  id: "s1",
  name: "Streaming",
  priceCents: 1000,
  currency: "USD",
  everyMonths: 1,
  chargeDay: 22,
  firstMonth: "2026-11",
  endedOn: null,
  accountId: "a-partida",
  envelopeId: "b-partida",
  fundedBy: null,
  lastPayment: null,
  ...overrides,
});

const charge = (overrides: Partial<ServiceCharge> = {}): ServiceCharge => ({
  serviceId: "s1",
  month: "2026-12",
  dueOn: "2026-12-22",
  operationId: null,
  paidOn: null,
  marked: false,
  paid: null,
  ...overrides,
});

describe("en qué está un cobro", () => {
  it("pagado con un gasto o marcado, pagado, con su día", () => {
    expect(chargeState(charge({ operationId: "o1", paidOn: "2026-12-21" }), "2026-12-28")).toEqual({
      kind: "paid",
      on: "2026-12-21",
    });
    expect(chargeState(charge({ marked: true, paidOn: "2026-12-01" }), "2026-12-28").kind).toBe(
      "paid",
    );
  });

  it("sin pagar: vencido, hoy, en unos días o más adelante", () => {
    expect(chargeState(charge(), "2026-12-28")).toEqual({ kind: "overdue", days: 6 });
    expect(chargeState(charge(), "2026-12-22")).toEqual({ kind: "today" });
    expect(chargeState(charge(), "2026-12-19")).toEqual({ kind: "soon", days: 3 });
    expect(chargeState(charge(), "2026-12-18")).toEqual({ kind: "later" });
  });
});

describe("lo que se va en servicios", () => {
  it("al mes, los de cada mes; al año, esos doce veces y los anuales; solo los activos", () => {
    const totals = serviceTotals(
      [
        service({ priceCents: 1000 }),
        service({ id: "s2", priceCents: 2500, currency: "VES" }),
        service({ id: "s3", priceCents: 12000, everyMonths: 12 }),
        service({ id: "s4", priceCents: 500, endedOn: "2026-12-01" }),
      ],
      "2026-12-28",
    );
    expect(totals.monthly).toEqual({ USD: 1000, VES: 2500 });
    expect(totals.yearly).toEqual({ USD: 1000 * 12 + 12000, VES: 2500 * 12 });
  });

  it("uno con la baja más adelante sigue activo hasta ese día", () => {
    expect(isActive(service({ endedOn: "2027-01-10" }), "2026-12-28")).toBe(true);
    expect(isActive(service({ endedOn: "2026-12-28" }), "2026-12-28")).toBe(false);
  });
});

describe("dónde se paga", () => {
  it("donde se pagó la última vez y, si nunca, el sitio de partida", () => {
    expect(paymentPlace(service())).toEqual({ accountId: "a-partida", envelopeId: "b-partida" });
    expect(
      paymentPlace(
        service({
          lastPayment: {
            operationId: "o1",
            paidOn: "2026-12-22",
            accountId: "a-ultima",
            envelopeId: "b-ultima",
            currency: "USD",
            cents: 1000,
            description: "Pago anterior",
          },
        }),
      ),
    ).toEqual({ accountId: "a-ultima", envelopeId: "b-ultima" });
  });
});

describe("el próximo cobro", () => {
  it("uno de cada mes, el mismo mes; uno anual, su mes del año", () => {
    expect(nextChargeMonth(service(), "2027-03")).toBe("2027-03");
    expect(nextChargeMonth(service({ firstMonth: "2027-02" }), "2026-12")).toBe("2027-02");
    expect(nextChargeMonth(service({ everyMonths: 12, firstMonth: "2026-06" }), "2026-12")).toBe(
      "2027-06",
    );
  });

  it("dado de baja, ya no hay próximo", () => {
    expect(nextChargeMonth(service({ endedOn: "2026-12-10" }), "2027-01")).toBeNull();
  });
});

describe("el primer cobro que se propone", () => {
  it("este mes si el día no ha pasado; si pasó, el que viene", () => {
    expect(defaultFirstMonth(22, "2026-12-20")).toBe("2026-12");
    expect(defaultFirstMonth(22, "2026-12-22")).toBe("2026-12");
    expect(defaultFirstMonth(3, "2026-12-28")).toBe("2027-01");
  });
});

describe("lo que piden los servicios de cada sobre", () => {
  it("suma los de precio en dólares que se cobran ese mes, por el sobre donde se pagan", () => {
    const needs = serviceNeeds(
      [
        service({ id: "a", name: "A", priceCents: 899 }),
        service({ id: "b", name: "B", priceCents: 500 }),
        service({ id: "c", name: "C", priceCents: 2500, envelopeId: "internet" }),
        service({ id: "d", name: "D", priceCents: 300000, currency: "VES" }),
        service({ id: "e", name: "E", priceCents: 100, envelopeId: null, accountId: null }),
      ],
      ["a", "b", "c", "d", "e"].map((id) => charge({ serviceId: id })),
    );
    expect(needs).toEqual({
      "b-partida": { usdCents: 1399, names: ["A", "B"] },
      internet: { usdCents: 2500, names: ["C"] },
    });
  });
});
