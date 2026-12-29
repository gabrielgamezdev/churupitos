import { queryOptions } from "@tanstack/react-query";

import type { Currency } from "@/lib/money";
import { monthOf } from "@/lib/months";
import { supabase } from "@/lib/supabase";

// Las metas de ahorro (M20): una por sobre, con su moneda y, si se quiso, su mes.
export type Goal = {
  envelopeId: string;
  targetCents: number;
  currency: Currency;
  // «2027-06», o null si no tiene fecha.
  targetMonth: string | null;
};

export const envelopeGoalsQuery = queryOptions({
  queryKey: ["envelope-goals"],
  queryFn: async (): Promise<Goal[]> => {
    const { data, error } = await supabase
      .from("envelope_goals")
      .select("envelope_id, target_cents, currency, target_month");
    if (error) throw error;
    return data.map((row) => ({
      envelopeId: row.envelope_id,
      targetCents: row.target_cents,
      currency: row.currency as Currency,
      targetMonth: row.target_month ? monthOf(row.target_month) : null,
    }));
  },
});
