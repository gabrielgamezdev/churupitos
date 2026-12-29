import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { Json } from "@/lib/database.types";
import { firstDay } from "@/lib/months";
import { queryClient as appQueryClient } from "@/lib/query-client";
import { supabase } from "@/lib/supabase";

import type { MoveKind } from "./move-draft";
import type { EntryInput, OperationKind } from "./operation-draft";

export type SaveOperationArgs = {
  id: string;
  // Un gasto o un ingreso, o algo que se mueve sin gastarse (M8).
  kind: OperationKind | MoveKind;
  day: string;
  description: string;
  entries: EntryInput[];
  // Si este gasto paga una deuda: la deja pagada en el mismo paso (M13, R17).
  debtId?: string;
  // Si solo cubre una parte de la deuda, cuánto, en su moneda (M19); sin él, la completa.
  debtPartCents?: number;
  // Si paga un mes de un servicio («2026-12»): lo deja pagado en el mismo paso (M18, R23).
  service?: { id: string; month: string };
};

// Guarda una operación con la función de la base (ADR 0008), que la comprueba entera.
async function saveOperation({
  id,
  kind,
  day,
  description,
  entries,
  debtId,
  debtPartCents,
  service,
}: SaveOperationArgs) {
  if (service) {
    const { error } = await supabase.rpc("pay_service", {
      target_service: service.id,
      target_month: firstDay(service.month),
      op_id: id,
      op_date: day,
      op_description: description,
      op_entries: entries,
    });
    if (error) throw error;
    return;
  }
  if (debtId) {
    const { error } = await supabase.rpc("pay_debt", {
      target_debt: debtId,
      op_id: id,
      op_date: day,
      op_description: description,
      op_entries: entries,
      part_cents: debtPartCents,
    });
    if (error) throw error;
    return;
  }
  const { error } = await supabase.rpc("save_operation", {
    op_id: id,
    op_kind: kind,
    op_date: day,
    op_description: description,
    op_entries: entries,
  });
  if (error) throw error;
}

// Borra una operación registrada en la app (ADR 0008); lo importado, la base no deja.
// Devuelve lo que borró, para deshacerlo, o null si ya no estaba.
async function deleteOperation(id: string): Promise<Json> {
  const { data, error } = await supabase.rpc("delete_operation", { op_id: id });
  if (error) throw error;
  return data;
}

async function restoreOperation(snapshot: Json) {
  const { error } = await supabase.rpc("restore_operation", { snapshot });
  if (error) throw error;
}

// Al terminar, todo lo leído puede haber cambiado: saldos, libros, sobres.
export function useSaveOperation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveOperation,
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useDeleteOperation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteOperation,
    // Todo menos la operación borrada: su hoja se ve aún mientras baja, y volver a
    // pedirla daría error.
    onSuccess: (_data, id) =>
      queryClient.invalidateQueries({
        predicate: ({ queryKey }) => !(queryKey[0] === "operation" && queryKey[1] === id),
      }),
  });
}

// El «Deshacer» del aviso después de guardar: lo nuevo se borra y lo corregido vuelve a
// como estaba. Corre cuando la pantalla que guardó ya se cerró: por eso no es un hook.
export function undoSavedOperation(id: string, previous: SaveOperationArgs | undefined) {
  return async () => {
    if (previous) await saveOperation(previous);
    else await deleteOperation(id);
    await appQueryClient.invalidateQueries();
  };
}

// El «Deshacer» del aviso después de borrar: la base la vuelve a poner tal cual, con su
// autor y su sitio en el día (R14).
export function undoDeletedOperation(snapshot: Json) {
  return async () => {
    await restoreOperation(snapshot);
    await appQueryClient.invalidateQueries();
  };
}
