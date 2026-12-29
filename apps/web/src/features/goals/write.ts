import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { Json } from "@/lib/database.types";
import { firstDay } from "@/lib/months";
import { queryClient as appQueryClient } from "@/lib/query-client";
import { supabase } from "@/lib/supabase";

import type { Goal } from "./queries";

// Lo que la app escribe en las metas, con las funciones de la base (ADR 0008).

async function saveGoal(goal: Goal) {
  const { error } = await supabase.rpc("save_envelope_goal", {
    goal_envelope: goal.envelopeId,
    goal_cents: goal.targetCents,
    goal_currency: goal.currency,
    goal_month: goal.targetMonth ? firstDay(goal.targetMonth) : undefined,
  });
  if (error) throw error;
}

async function deleteGoal(envelopeId: string): Promise<Json> {
  const { data, error } = await supabase.rpc("delete_envelope_goal", {
    goal_envelope: envelopeId,
  });
  if (error) throw error;
  return data;
}

export function useSaveGoal() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: saveGoal, onSuccess: () => queryClient.invalidateQueries() });
}

export function useDeleteGoal() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: deleteGoal, onSuccess: () => queryClient.invalidateQueries() });
}

// Los «Deshacer» del aviso (M7): la meta vuelve a como estaba, o se quita si era nueva.
export function undoSavedGoal(envelopeId: string, previous: Goal | undefined) {
  return async () => {
    if (previous) await saveGoal(previous);
    else await deleteGoal(envelopeId);
    await appQueryClient.invalidateQueries();
  };
}

export function undoDeletedGoal(previous: Goal) {
  return async () => {
    await saveGoal(previous);
    await appQueryClient.invalidateQueries();
  };
}
