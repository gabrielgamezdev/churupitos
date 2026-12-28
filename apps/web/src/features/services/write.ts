import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { Json } from "@/lib/database.types";
import { firstDay } from "@/lib/months";
import { queryClient as appQueryClient } from "@/lib/query-client";
import { supabase } from "@/lib/supabase";

import type { ServiceInput } from "./service-form-schema";

// Lo que la app escribe en los servicios, con las funciones de la base (ADR 0008). Al
// terminar, la lista, el calendario y los avisos pueden haber cambiado.

async function saveService(input: ServiceInput) {
  const { error } = await supabase.rpc("save_service", {
    service_id: input.id,
    service_name: input.name,
    service_price_cents: input.priceCents,
    service_currency: input.currency,
    service_every_months: input.everyMonths,
    service_charge_day: input.chargeDay,
    service_first_month: firstDay(input.firstMonth),
    service_account_id: input.accountId ?? undefined,
    service_envelope_id: input.envelopeId ?? undefined,
    service_funded_by: input.fundedBy ?? undefined,
  });
  if (error) throw error;
}

// Dado de baja desde un día, o reactivado con `null`.
async function setServiceEnded({ id, ended }: { id: string; ended: string | null }) {
  const { error } = await supabase.rpc("set_service_ended", {
    service_id: id,
    // Los tipos generados no saben que la función admite null: es como se reactiva.
    ended: ended as string,
  });
  if (error) throw error;
}

// Un mes pagado sin gasto (por otro medio), el día que se diga o, sin día, hoy en Caracas (lo
// pone la base); o desmarcado. Uno pagado con un gasto se deshace borrando el gasto.
async function setServicePaid({
  serviceId,
  month,
  paid,
  day,
}: {
  serviceId: string;
  month: string;
  paid: boolean;
  day?: string;
}) {
  const { error } = await supabase.rpc("set_service_paid", {
    target_service: serviceId,
    target_month: firstDay(month),
    paid,
    paid_day: day,
  });
  if (error) throw error;
}

// Devuelve lo que borró, para deshacerlo.
async function deleteService(id: string): Promise<Json> {
  const { data, error } = await supabase.rpc("delete_service", { service_id: id });
  if (error) throw error;
  return data;
}

async function restoreService(snapshot: Json) {
  const { error } = await supabase.rpc("restore_service", { snapshot });
  if (error) throw error;
}

export function useSaveService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveService,
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useSetServiceEnded() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setServiceEnded,
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useSetServicePaid() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setServicePaid,
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useDeleteService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteService,
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

// Los «Deshacer» del aviso (M7). Corren cuando la pantalla que guardó ya se cerró: por
// eso no son hooks.

// Uno nuevo se borra; uno corregido vuelve a como estaba.
export function undoSavedService(id: string, previous: ServiceInput | undefined) {
  return async () => {
    if (previous) await saveService(previous);
    else await deleteService(id);
    await appQueryClient.invalidateQueries();
  };
}

export function undoServiceEnded(id: string, before: string | null) {
  return async () => {
    await setServiceEnded({ id, ended: before });
    await appQueryClient.invalidateQueries();
  };
}

export function undoDeletedService(snapshot: Json) {
  return async () => {
    await restoreService(snapshot);
    await appQueryClient.invalidateQueries();
  };
}

// El mes vuelve a como estaba antes de marcarlo o desmarcarlo: si estaba marcado, con su día.
export function undoServicePaid(
  serviceId: string,
  month: string,
  before: { paid: boolean; day: string | null },
) {
  return async () => {
    await setServicePaid({ serviceId, month, paid: before.paid, day: before.day ?? undefined });
    await appQueryClient.invalidateQueries();
  };
}
