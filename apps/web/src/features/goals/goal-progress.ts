import { monthOf } from "@/lib/months";

import type { Goal } from "./queries";

const monthsBetween = (from: string, to: string) => {
  const [fromYear, fromMonth] = from.split("-").map(Number) as [number, number];
  const [toYear, toMonth] = to.split("-").map(Number) as [number, number];
  return (toYear - fromYear) * 12 + toMonth - fromMonth;
};

// Cómo va una meta (M20): lo que lleva el sobre en su moneda, lo que falta y, con fecha,
// cuánto toca poner cada mes, contando este. Un saldo negativo cuenta como cero.
export function goalProgress(goal: Goal, savedCents: number, today: string) {
  const saved = Math.max(savedCents, 0);
  const left = Math.max(goal.targetCents - saved, 0);
  const done = left === 0;
  const current = monthOf(today);
  const monthsLeft =
    goal.targetMonth && !done ? Math.max(monthsBetween(current, goal.targetMonth) + 1, 0) : null;
  return {
    saved,
    left,
    done,
    ratio: Math.min(saved / goal.targetCents, 1),
    monthsLeft,
    // Con la fecha pasada y sin llegar, ya no hay meses: falta todo de una vez.
    perMonthCents: monthsLeft !== null && monthsLeft > 0 ? Math.ceil(left / monthsLeft) : null,
    late: monthsLeft === 0,
  };
}
