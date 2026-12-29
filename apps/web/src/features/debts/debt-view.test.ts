import { describe, expect, it } from "vitest";

import { daysBetween, dueLabel, paymentLabel, summarizeDebts, installmentsOf } from "./debt-view";
import type { Debt } from "./queries";

let position = 0;
const debt = (
  description: string,
  dueOn: string | null,
  amountCents: number,
  extra: Partial<Debt> = {},
): Debt => ({
  id: description,
  direction: "payable",
  description,
  amountCents,
  currency: "USD",
  dueOn,
  paidOn: null,
  payment: null,
  position: ++position,
  groupId: null,
  coveredCents: 0,
  ...extra,
});

describe("lo que deben", () => {
  it("se agrupa por mes de vencimiento, con lo que suma cada uno y las sin fecha al final", () => {
    const { groups } = summarizeDebts(
      [
        debt("Cuota de la tienda", "2026-11-04", 2000),
        debt("Tarjeta", "2026-11-20", 3000),
        debt("Cuota del libro", "2026-12-05", 1000, { currency: "VES" }),
        debt("Préstamo de Comida a Ahorro", null, 500),
      ],
      "payable",
      "2026-10",
    );
    expect(groups.map((g) => [g.label, g.totals, g.debts.length])).toEqual([
      ["Noviembre 2026", { USD: 5000 }, 2],
      ["Diciembre 2026", { VES: 1000 }, 1],
      ["Sin fecha", { USD: 500 }, 1],
    ]);
  });

  it("las pagadas van aparte, solo las del mes, y lo que les deben no entra", () => {
    const { groups, paid } = summarizeDebts(
      [
        debt("Cuota de septiembre", "2026-09-04", 2000, { paidOn: "2026-09-04" }),
        debt("Cuota de octubre", "2026-10-04", 2000, { paidOn: "2026-10-03" }),
        debt("Tarjeta", "2026-11-20", 3000),
        debt("Un amigo", null, 500, { direction: "receivable" }),
      ],
      "payable",
      "2026-10",
    );
    expect(groups.map((g) => g.label)).toEqual(["Noviembre 2026"]);
    expect(paid.map((d) => d.description)).toEqual(["Cuota de octubre"]);
  });

  it("lo que les deben, también con lo pendiente y lo pagado aparte", () => {
    const { pending, paid } = summarizeDebts(
      [
        debt("Un amigo", null, 500, { direction: "receivable" }),
        debt("Otro amigo", null, 700, { direction: "receivable", paidOn: "2026-10-02" }),
      ],
      "receivable",
      "2026-10",
    );
    expect(pending.map((d) => d.description)).toEqual(["Un amigo"]);
    expect(paid.map((d) => d.description)).toEqual(["Otro amigo"]);
  });
});

describe("cuándo vence una cuota", () => {
  it("cuenta días de calendario, también entre meses", () => {
    expect(daysBetween("2026-10-20", "2026-11-15")).toBe(26);
    expect(daysBetween("2026-10-20", "2026-10-18")).toBe(-2);
  });

  it("lo dice desde hoy, y una vencida lo marca", () => {
    const today = "2026-10-20";
    expect(dueLabel("2026-10-20", today)).toEqual({ text: "vence hoy", overdue: false });
    expect(dueLabel("2026-10-21", today)).toEqual({ text: "vence mañana", overdue: false });
    expect(dueLabel("2026-11-15", today)).toEqual({ text: "en 26 días", overdue: false });
    expect(dueLabel("2026-10-19", today)).toEqual({ text: "venció ayer", overdue: true });
    expect(dueLabel("2026-10-18", today)).toEqual({ text: "venció hace 2 días", overdue: true });
  });
});

describe("lo que se pagó de una deuda (M13)", () => {
  const usd = { amountCents: 5000, currency: "USD" as const };

  it("en otra moneda dice cuánto y a qué tasa, que sale de los dos montos", () => {
    expect(paymentLabel({ ...usd, payment: { currency: "VES", cents: 20000 } })).toBe(
      "Bs 200,00 · tasa 4,00",
    );
  });

  it("una deuda en bolívares pagada en dólares también", () => {
    expect(
      paymentLabel({
        amountCents: 20000,
        currency: "VES",
        payment: { currency: "USD", cents: 5000 },
      }),
    ).toBe("$ 50,00 · tasa 4,00");
  });

  it("por lo mismo, o sin gasto, no hay nada que decir", () => {
    expect(paymentLabel({ ...usd, payment: { currency: "USD", cents: 5000 } })).toBeNull();
    expect(paymentLabel({ ...usd, payment: null })).toBeNull();
  });

  it("en la misma moneda pero por otro monto, dice cuánto", () => {
    expect(paymentLabel({ ...usd, payment: { currency: "USD", cents: 4500 } })).toBe("$ 45,00");
  });
});

describe("el lugar de una cuota en su compra", () => {
  const cuota = (
    id: string,
    dueOn: string | null,
    paidOn: string | null = null,
    groupId: string | null = "g",
  ) =>
    ({
      id,
      direction: "payable",
      description: "Compra",
      amountCents: 1000,
      currency: "USD",
      dueOn,
      paidOn,
      payment: null,
      position: 0,
      groupId,
      coveredCents: 0,
    }) satisfies Debt;

  it("su número por fecha dentro del grupo, y cuántas quedan sin pagar y cuánto suman", () => {
    const result = installmentsOf([
      cuota("c3", "2027-02-07"),
      cuota("c1", "2027-01-10", "2027-01-10"),
      cuota("c2", "2027-01-24"),
      cuota("suelta", "2027-01-15", null, null),
    ]);
    expect(result.c1).toEqual({ number: 1, count: 3, left: 2, leftCents: 2000 });
    expect(result.c3).toEqual({ number: 3, count: 3, left: 2, leftCents: 2000 });
    expect(result.suelta).toBeUndefined();
  });

  it("lo que queda de la compra descuenta lo que cubrieron las partes de una cuota", () => {
    const result = installmentsOf([
      { ...cuota("c1", "2027-01-10"), coveredCents: 400 },
      cuota("c2", "2027-01-24"),
    ]);
    expect(result.c1?.leftCents).toBe(1600);
  });

  it("un grupo de una sola cuota no dice «1 de 1»", () => {
    expect(installmentsOf([cuota("sola", "2027-01-10")])).toEqual({});
  });
});
