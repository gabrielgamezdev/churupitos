import { describe, expect, it } from "vitest";

import { proposedPaymentFee, usualFees, type StandaloneFee } from "./fee-proposal";

describe("la comisión de un pago", () => {
  it("en Bs, el 0,3 % del pago, y como mínimo Bs 14", () => {
    expect(proposedPaymentFee(1_000_000, "VES")).toBe(3_000);
    expect(proposedPaymentFee(100_000, "VES")).toBe(1_400);
    expect(proposedPaymentFee(466_667, "VES")).toBe(1_400);
    expect(proposedPaymentFee(466_700, "VES")).toBe(1_400);
    expect(proposedPaymentFee(500_000, "VES")).toBe(1_500);
  });

  it("redondea al céntimo, y en dólares o sin monto no propone nada", () => {
    expect(proposedPaymentFee(1_234_567, "VES")).toBe(3_704);
    expect(proposedPaymentFee(10_000, "USD")).toBeNull();
    expect(proposedPaymentFee(0, "VES")).toBeNull();
  });
});

describe("las comisiones sueltas habituales de una cuenta", () => {
  const fee = (description: string, amountCents: number, occurredOn: string, accountId = "a") =>
    ({ accountId, description, amountCents, occurredOn }) satisfies StandaloneFee;

  it("las que más se repiten, con el concepto y el monto de la última vez, sin las de otra cuenta", () => {
    const rows = [
      fee("Comisión uso del canal SMS", 5_400, "2026-12-23"),
      fee("Comisión dato errado", 1_400, "2026-12-17"),
      fee("Comisión uso del canal sms", 5_000, "2026-12-15"),
      fee("Mantenimiento de cuenta", 68_400, "2026-12-03"),
      fee("Mantenimiento", 99_900, "2026-12-03", "otra"),
      fee("Comisión dato errado", 1_400, "2026-11-16"),
      fee("Comisión estado de cuenta", 5_400, "2026-11-30"),
    ];
    expect(usualFees(rows, "a")).toEqual([
      { description: "Comisión uso del canal SMS", amountCents: 5_400 },
      { description: "Comisión dato errado", amountCents: 1_400 },
      { description: "Mantenimiento de cuenta", amountCents: 68_400 },
    ]);
  });

  it("una cuenta sin comisiones sueltas no propone nada", () => {
    expect(usualFees([fee("Mantenimiento", 100, "2026-12-01", "otra")], "a")).toEqual([]);
  });
});
