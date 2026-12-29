import { describe, expect, it } from "vitest";

import { goalProgress } from "./goal-progress";
import type { Goal } from "./queries";

const goal = (overrides: Partial<Goal> = {}): Goal => ({
  envelopeId: "ahorro",
  targetCents: 200_000,
  currency: "USD",
  targetMonth: "2027-06",
  ...overrides,
});

describe("cómo va una meta", () => {
  it("lo que lleva, lo que falta y cuánto toca al mes, contando este", () => {
    expect(goalProgress(goal(), 50_000, "2026-12-29")).toEqual({
      saved: 50_000,
      left: 150_000,
      done: false,
      ratio: 0.25,
      monthsLeft: 7,
      perMonthCents: 21_429,
      late: false,
    });
  });

  it("sin fecha, no hay cuota al mes; con un saldo negativo, lleva cero", () => {
    const progress = goalProgress(goal({ targetMonth: null }), -1_000, "2026-12-29");
    expect(progress).toMatchObject({
      saved: 0,
      left: 200_000,
      monthsLeft: null,
      perMonthCents: null,
    });
  });

  it("llegar la da por cumplida, y pasarse la fecha sin llegar dice que va tarde", () => {
    expect(goalProgress(goal(), 250_000, "2026-12-29")).toMatchObject({
      done: true,
      ratio: 1,
      left: 0,
    });
    expect(goalProgress(goal({ targetMonth: "2026-11" }), 10_000, "2026-12-29")).toMatchObject({
      late: true,
      perMonthCents: null,
    });
  });
});
