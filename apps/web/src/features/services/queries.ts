import { queryOptions } from "@tanstack/react-query";

import type { Currency } from "@/lib/money";
import { firstDay, monthOf } from "@/lib/months";
import { required } from "@/lib/required";
import { supabase } from "@/lib/supabase";

// Los servicios y las suscripciones (M18, R23): lo que se cobra solo cada mes o cada año.
// El calendario y lo pagado los calcula la base; aquí se leen y se les da forma.

// Lo que se pagó la última vez con un gasto: dónde y cuánto, en la moneda de esa cuenta.
// «Pagar» lo propone, y los avisos miran ese sitio.
export type LastPayment = {
  operationId: string;
  paidOn: string;
  accountId: string;
  envelopeId: string;
  currency: Currency;
  cents: number;
  // Con qué concepto se registró: Registrar reconoce así otro gasto del mismo servicio.
  description: string;
};

export type Service = {
  id: string;
  name: string;
  priceCents: number;
  currency: Currency;
  // 1: cada mes. 12: cada año.
  everyMonths: 1 | 12;
  chargeDay: number;
  // El mes del primer cobro, «2026-12».
  firstMonth: string;
  // Dado de baja ese día; `null` mientras está activo.
  endedOn: string | null;
  // Dónde se paga, de partida, si se dijo.
  accountId: string | null;
  envelopeId: string | null;
  // Quién pone el dinero, si no es del hogar.
  fundedBy: string | null;
  lastPayment: LastPayment | null;
};

// Un cobro de un mes: el día y, si está pagado, cómo.
export type ServiceCharge = {
  serviceId: string;
  month: string;
  dueOn: string;
  // El gasto que lo pagó; `null` si está pendiente o se marcó sin gasto.
  operationId: string | null;
  paidOn: string | null;
  marked: boolean;
  // Lo pagado con el gasto, sin comisiones, en la moneda de su cuenta.
  paid: { cents: number; currency: Currency } | null;
};

// Todos, también los dados de baja: su historia sigue. Por nombre; cada lista los ordena.
export const servicesQuery = queryOptions({
  queryKey: ["services"],
  queryFn: async (): Promise<Service[]> => {
    const { data, error } = await supabase
      .from("service_summary")
      .select(
        "id, name, price_cents, currency, every_months, charge_day, first_month, ended_on, account_id, envelope_id, funded_by, last_operation_id, last_paid_on, last_account_id, last_envelope_id, last_paid_currency, last_paid_cents, last_description",
      )
      .order("name");
    if (error) throw error;
    return data.map((row) => ({
      id: required(row.id, "id"),
      name: required(row.name, "name"),
      priceCents: required(row.price_cents, "price_cents"),
      currency: required(row.currency, "currency") as Currency,
      everyMonths: required(row.every_months, "every_months") === 12 ? 12 : 1,
      chargeDay: required(row.charge_day, "charge_day"),
      firstMonth: monthOf(required(row.first_month, "first_month")),
      endedOn: row.ended_on,
      accountId: row.account_id,
      envelopeId: row.envelope_id,
      fundedBy: row.funded_by,
      lastPayment:
        row.last_operation_id &&
        row.last_paid_on &&
        row.last_account_id &&
        row.last_envelope_id &&
        row.last_paid_currency &&
        row.last_paid_cents !== null &&
        row.last_description
          ? {
              operationId: row.last_operation_id,
              paidOn: row.last_paid_on,
              accountId: row.last_account_id,
              envelopeId: row.last_envelope_id,
              currency: row.last_paid_currency as Currency,
              cents: row.last_paid_cents,
              description: row.last_description,
            }
          : null,
    }));
  },
});

// Los cobros de un mes («2026-12»), por día.
export const serviceMonthQuery = (month: string) =>
  queryOptions({
    queryKey: ["service-month", month],
    queryFn: async (): Promise<ServiceCharge[]> => {
      const { data, error } = await supabase.rpc("service_month", {
        target_month: firstDay(month),
      });
      if (error) throw error;
      return data.map((row) => ({
        serviceId: row.service_id,
        month,
        dueOn: row.due_on,
        operationId: row.operation_id,
        paidOn: row.paid_on,
        marked: row.marked,
        paid:
          row.paid_cents !== null && row.paid_currency !== null
            ? { cents: row.paid_cents, currency: row.paid_currency as Currency }
            : null,
      }));
    },
  });
