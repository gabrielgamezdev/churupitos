import { describe, expect, it } from "vitest";

import type { MoveRow, RateRow, SpendingRow } from "./queries";
import {
  cobroRate,
  envelopeTrend,
  exchangeGap,
  feesByAccount,
  lendingByEnvelope,
  monthTotals,
  spendingByEnvelope,
  toUsd,
} from "./stats";

const rate = (month: string, ves: number, usd: number, sold = 0, bought = 0): RateRow => ({
  month,
  receivedVesCents: ves,
  receivedUsdCents: usd,
  soldVesCents: sold,
  boughtUsdCents: bought,
});

describe("la tasa de los cobros", () => {
  it("la del mes y, si no hubo cobros, la del último que los tuvo", () => {
    const rates = [rate("2026-11", 9_000_000, 10_000), rate("2026-12", 0, 0, 4_400_000, 4_000)];
    expect(cobroRate(rates, "2026-12")).toEqual({ vesCents: 9_000_000, usdCents: 10_000 });
    expect(cobroRate(rates, "2026-10")).toBeNull();
  });

  it("pasa Bs a dólares a esa tasa, y los dólares quedan igual", () => {
    const r = { vesCents: 10_000_000, usdCents: 10_000 };
    expect(toUsd(3_000_000, "VES", r)).toBe(3_000);
    expect(toUsd(500, "USD", r)).toBe(500);
    expect(toUsd(100, "VES", null)).toBeNull();
  });
});

describe("en qué se fue el dinero", () => {
  const rows: SpendingRow[] = [
    { month: "2026-12", envelopeId: "comida", currency: "VES", cents: 3_000_000 },
    { month: "2026-12", envelopeId: "comida", currency: "USD", cents: 1_000 },
    { month: "2026-12", envelopeId: "ocio", currency: "USD", cents: 4_500 },
    { month: "2026-11", envelopeId: "ocio", currency: "USD", cents: 9_999 },
  ];
  const rates = [rate("2026-12", 10_000_000, 10_000)];

  it("por sobre, de más a menos en dólares, con lo de cada moneda", () => {
    expect(spendingByEnvelope(rows, "2026-12", rates)).toEqual([
      { envelopeId: "ocio", usdCents: 4_500, amounts: { USD: 4_500 } },
      { envelopeId: "comida", usdCents: 4_000, amounts: { VES: 3_000_000, USD: 1_000 } },
    ]);
  });

  it("y el total del mes, cada moneda por su lado", () => {
    expect(monthTotals(rows, "2026-12")).toEqual({ VES: 3_000_000, USD: 5_500 });
  });
});

describe("qué sobre prestó más", () => {
  it("los que dieron y los que recibieron, de más a menos", () => {
    const rows: MoveRow[] = [
      {
        month: "2026-12",
        envelopeId: "ahorro",
        currency: "VES",
        givenCents: 500_000,
        receivedCents: 0,
      },
      {
        month: "2026-12",
        envelopeId: "comida",
        currency: "VES",
        givenCents: 0,
        receivedCents: 500_000,
      },
      {
        month: "2026-12",
        envelopeId: "ocio",
        currency: "USD",
        givenCents: 1_000,
        receivedCents: 200,
      },
    ];
    const result = lendingByEnvelope(rows, "2026-12", [rate("2026-12", 10_000_000, 10_000)]);
    expect(result.given.map((row) => [row.envelopeId, row.usdCents])).toEqual([
      ["ocio", 1_000],
      ["ahorro", 500],
    ]);
    expect(result.received.map((row) => row.envelopeId)).toEqual(["comida", "ocio"]);
  });
});

describe("las comisiones", () => {
  it("por cuenta, primero las de Bs, de más a menos", () => {
    const rows = [
      { month: "2026-12", accountId: "zinli", currency: "USD" as const, cents: 99 },
      { month: "2026-12", accountId: "a", currency: "VES" as const, cents: 5_000 },
      { month: "2026-12", accountId: "b", currency: "VES" as const, cents: 9_000 },
      { month: "2026-11", accountId: "a", currency: "VES" as const, cents: 1 },
    ];
    expect(feesByAccount(rows, "2026-12").map((row) => row.accountId)).toEqual(["b", "a", "zinli"]);
  });
});

describe("la tasa de los cobros y la de compra de dólares", () => {
  it("lo que costó comprar más caro que la tasa de los cobros", () => {
    // Cobro a Bs 1.000; se vendieron Bs 44.000 por $40 (a Bs 1.100): a la tasa de los
    // cobros habrían sido $44, así que costó $4.
    const gap = exchangeGap([rate("2026-12", 10_000_000, 10_000, 4_400_000, 4_000)], "2026-12");
    expect(gap?.costUsdCents).toBe(400);
  });

  it("sin cobros o sin compras ese mes, no hay comparación", () => {
    expect(exchangeGap([rate("2026-12", 10_000_000, 10_000)], "2026-12")).toBeNull();
    expect(exchangeGap([], "2026-12")).toBeNull();
  });
});

describe("cómo va un sobre en el año", () => {
  it("un punto por mes, del más viejo al más nuevo, cada mes con su tasa, y en cero si no hubo gasto", () => {
    const rows: SpendingRow[] = [
      { month: "2026-11", envelopeId: "comida", currency: "VES", cents: 900_000 },
      { month: "2026-12", envelopeId: "comida", currency: "USD", cents: 2_000 },
      { month: "2026-12", envelopeId: "ocio", currency: "USD", cents: 9_999 },
    ];
    const rates = [rate("2026-11", 9_000_000, 10_000), rate("2026-12", 10_000_000, 10_000)];
    expect(envelopeTrend(rows, rates, "comida", "2026-12", 3)).toEqual([
      { month: "2026-10", usdCents: 0, amounts: {} },
      { month: "2026-11", usdCents: 1_000, amounts: { VES: 900_000 } },
      { month: "2026-12", usdCents: 2_000, amounts: { USD: 2_000 } },
    ]);
  });
});
