import type { Currency } from "@/lib/money";
import { addMonths } from "@/lib/months";

import type { FeeRow, MoveRow, RateRow, SpendingRow } from "./queries";

// Las respuestas de las estadísticas (M20), con las sumas que trae la base. Las monedas no
// se suman (R1): para comparar sobres, los Bs se pasan a dólares con la tasa de los cobros
// del mes (R8) y se dice que es aproximado; un mes sin cobros usa la del último que tuvo.

export type Amounts = Partial<Record<Currency, number>>;

// La tasa de los cobros de un mes, en Bs por dólar, como dos enteros: el cociente lo hace
// quien la usa, sin decimales en el dinero (R1). Sin cobros ese mes, la del anterior que
// los tuvo; sin ninguno, null.
export function cobroRate(rates: RateRow[], month: string) {
  const usable = rates
    .filter((row) => row.month <= month && row.receivedUsdCents > 0)
    .sort((a, b) => b.month.localeCompare(a.month));
  const row = usable[0];
  return row ? { vesCents: row.receivedVesCents, usdCents: row.receivedUsdCents } : null;
}

// Un monto en dólares: los dólares, tal cual; los Bs, a la tasa dada. Sin tasa, null.
export function toUsd(
  cents: number,
  currency: Currency,
  rate: { vesCents: number; usdCents: number } | null,
) {
  if (currency === "USD") return cents;
  if (!rate || rate.vesCents === 0) return null;
  return Math.round((cents * rate.usdCents) / rate.vesCents);
}

export type EnvelopeAmount = { envelopeId: string; usdCents: number; amounts: Amounts };

// Lo que se fue en cada sobre un mes, de más a menos, comparado en dólares.
export function spendingByEnvelope(rows: SpendingRow[], month: string, rates: RateRow[]) {
  const rate = cobroRate(rates, month);
  const byEnvelope = new Map<string, EnvelopeAmount>();
  for (const row of rows) {
    if (row.month !== month || row.cents <= 0) continue;
    const item = byEnvelope.get(row.envelopeId) ?? {
      envelopeId: row.envelopeId,
      usdCents: 0,
      amounts: {},
    };
    item.amounts[row.currency] = (item.amounts[row.currency] ?? 0) + row.cents;
    item.usdCents += toUsd(row.cents, row.currency, rate) ?? 0;
    byEnvelope.set(row.envelopeId, item);
  }
  return [...byEnvelope.values()].sort((a, b) => b.usdCents - a.usdCents);
}

// Lo que se gastó en total un mes, por moneda.
export function monthTotals(
  rows: { month: string; currency: Currency; cents: number }[],
  month: string,
) {
  const totals: Amounts = {};
  for (const row of rows) {
    if (row.month !== month) continue;
    totals[row.currency] = (totals[row.currency] ?? 0) + row.cents;
  }
  return totals;
}

// Qué sobres dieron a otros y cuáles recibieron, un mes, de más a menos, en dólares.
export function lendingByEnvelope(rows: MoveRow[], month: string, rates: RateRow[]) {
  const rate = cobroRate(rates, month);
  const given = new Map<string, EnvelopeAmount>();
  const received = new Map<string, EnvelopeAmount>();
  const add = (map: Map<string, EnvelopeAmount>, row: MoveRow, cents: number) => {
    if (cents <= 0) return;
    const item = map.get(row.envelopeId) ?? {
      envelopeId: row.envelopeId,
      usdCents: 0,
      amounts: {},
    };
    item.amounts[row.currency] = (item.amounts[row.currency] ?? 0) + cents;
    item.usdCents += toUsd(cents, row.currency, rate) ?? 0;
    map.set(row.envelopeId, item);
  };
  for (const row of rows) {
    if (row.month !== month) continue;
    add(given, row, row.givenCents);
    add(received, row, row.receivedCents);
  }
  const sorted = (map: Map<string, EnvelopeAmount>) =>
    [...map.values()].sort((a, b) => b.usdCents - a.usdCents);
  return { given: sorted(given), received: sorted(received) };
}

// Las comisiones de un mes por cuenta, de más a menos, en la moneda de cada cuenta.
export function feesByAccount(rows: FeeRow[], month: string) {
  return rows
    .filter((row) => row.month === month && row.cents > 0)
    .sort((a, b) =>
      a.currency === b.currency ? b.cents - a.cents : a.currency === "VES" ? -1 : 1,
    );
}

// La tasa a la que se cobró y a la que se compraron dólares un mes, y lo que costó la
// diferencia: los dólares que se habrían tenido con los mismos Bs a la tasa de los cobros,
// menos los que se compraron. Positivo, se compró más caro. Sin cobros o sin compras, null.
export function exchangeGap(rates: RateRow[], month: string) {
  const row = rates.find((candidate) => candidate.month === month);
  if (!row || row.receivedUsdCents === 0 || row.boughtUsdCents === 0) return null;
  const atCobroRate = Math.round((row.soldVesCents * row.receivedUsdCents) / row.receivedVesCents);
  return {
    cobro: { vesCents: row.receivedVesCents, usdCents: row.receivedUsdCents },
    compra: { vesCents: row.soldVesCents, usdCents: row.boughtUsdCents },
    costUsdCents: atCobroRate - row.boughtUsdCents,
  };
}

export type TrendPoint = { month: string; usdCents: number; amounts: Amounts };

// Lo que se fue en un sobre cada mes, los `months` que acaban en `endMonth`, del más viejo al
// más nuevo; cada mes comparado en dólares con su propia tasa. Un mes sin gasto, en cero.
export function envelopeTrend(
  rows: SpendingRow[],
  rates: RateRow[],
  envelopeId: string,
  endMonth: string,
  months = 12,
): TrendPoint[] {
  const points: TrendPoint[] = [];
  for (let back = months - 1; back >= 0; back -= 1) {
    const month = addMonths(endMonth, -back);
    const rate = cobroRate(rates, month);
    const amounts: Amounts = {};
    let usdCents = 0;
    for (const row of rows) {
      if (row.month !== month || row.envelopeId !== envelopeId || row.cents <= 0) continue;
      amounts[row.currency] = (amounts[row.currency] ?? 0) + row.cents;
      usdCents += toUsd(row.cents, row.currency, rate) ?? 0;
    }
    points.push({ month, usdCents, amounts });
  }
  return points;
}
