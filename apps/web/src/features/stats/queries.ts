import { queryOptions } from "@tanstack/react-query";

import type { Currency } from "@/lib/money";
import { monthOf } from "@/lib/months";
import { supabase } from "@/lib/supabase";

// Las sumas de las estadísticas (M20), que hace la base (R2): todas desde un mes, para
// tener el año a mano y no volver a pedirlas al cambiar de mes.

export type SpendingRow = { month: string; envelopeId: string; currency: Currency; cents: number };
export type FeeRow = { month: string; accountId: string; currency: Currency; cents: number };
export type MoveRow = {
  month: string;
  envelopeId: string;
  currency: Currency;
  givenCents: number;
  receivedCents: number;
};
export type RateRow = {
  month: string;
  receivedVesCents: number;
  receivedUsdCents: number;
  soldVesCents: number;
  boughtUsdCents: number;
};

export type MonthlyStats = {
  spending: SpendingRow[];
  fees: FeeRow[];
  moves: MoveRow[];
  rates: RateRow[];
};

// `since` es el día 1 del primer mes que se quiere.
export const monthlyStatsQuery = (since: string) =>
  queryOptions({
    queryKey: ["monthly-stats", since],
    queryFn: async (): Promise<MonthlyStats> => {
      const [spending, fees, moves, rates] = await Promise.all([
        supabase.rpc("monthly_spending", { since }),
        supabase.rpc("monthly_fees", { since }),
        supabase.rpc("monthly_envelope_moves", { since }),
        supabase.rpc("monthly_rates", { since }),
      ]);
      if (spending.error) throw spending.error;
      if (fees.error) throw fees.error;
      if (moves.error) throw moves.error;
      if (rates.error) throw rates.error;
      return {
        spending: spending.data.map((row) => ({
          month: monthOf(row.month),
          envelopeId: row.envelope_id,
          currency: row.currency as Currency,
          cents: row.spent_cents,
        })),
        fees: fees.data.map((row) => ({
          month: monthOf(row.month),
          accountId: row.account_id,
          currency: row.currency as Currency,
          cents: row.fee_cents,
        })),
        moves: moves.data.map((row) => ({
          month: monthOf(row.month),
          envelopeId: row.envelope_id,
          currency: row.currency as Currency,
          givenCents: row.given_cents,
          receivedCents: row.received_cents,
        })),
        rates: rates.data.map((row) => ({
          month: monthOf(row.month),
          receivedVesCents: row.received_ves_cents,
          receivedUsdCents: row.received_usd_cents,
          soldVesCents: row.sold_ves_cents,
          boughtUsdCents: row.bought_usd_cents,
        })),
      };
    },
  });
