import { queryOptions } from "@tanstack/react-query";

import type { Currency } from "@/lib/money";
import { firstDay, monthOf } from "@/lib/months";
import { required } from "@/lib/required";
import { supabase } from "@/lib/supabase";

// El presupuesto de cada mes, como la hoja PRESUPUESTO. Lo calcula todo la base
// (R10, R12, R18); aquí solo se lee y se le da forma.

// Las dos comprobaciones del mes que no se cumplen solas (R12 a y b).
export type BudgetChecks = {
  month: string;
  expectedUsdCents: number;
  plannedUsdCents: number;
  receivedVesCents: number;
  allocatedVesCents: number;
};

// Todos los meses que tienen presupuesto, con su cuadre: son pocos, y de aquí sale
// también hasta dónde se recorre.
export const budgetChecksQuery = queryOptions({
  queryKey: ["budget-checks"],
  queryFn: async (): Promise<BudgetChecks[]> => {
    const { data, error } = await supabase
      .from("budget_checks")
      .select(
        "month_start, expected_usd_cents, planned_usd_cents, received_ves_cents, allocated_ves_cents",
      )
      .order("month_start");
    if (error) throw error;
    return data.map((row) => ({
      month: monthOf(required(row.month_start, "month_start")),
      expectedUsdCents: required(row.expected_usd_cents, "expected_usd_cents"),
      plannedUsdCents: required(row.planned_usd_cents, "planned_usd_cents"),
      receivedVesCents: required(row.received_ves_cents, "received_ves_cents"),
      allocatedVesCents: required(row.allocated_ves_cents, "allocated_ves_cents"),
    }));
  },
});

// Un cobro de un ingreso esperado: cuándo, en qué cuenta, cuánto en la moneda de la cuenta y
// cuánto en dólares (R8: la tasa sale de esos dos).
export type IncomeReceipt = {
  operationId: string;
  day: string;
  accountId: string;
  currency: Currency;
  amountCents: number;
  usdCents: number;
};

// Un ingreso esperado del mes y sus cobros, del primero al último: uno, o varias partes
// (M16). Está cobrado cuando lo que suman en dólares llega a lo esperado (R18).
export type ExpectedIncome = {
  id: string;
  name: string;
  emoji: string | null;
  expectedUsdCents: number;
  receipts: IncomeReceipt[];
  receivedUsdCents: number;
  isReceived: boolean;
};

const INCOME_COLUMNS =
  "expected_income_id, month_start, name, emoji, expected_usd_cents, received_total_usd_cents, is_fully_received";
const RECEIPT_COLUMNS =
  "operation_id, expected_income_id, received_on, account_id, currency, received_cents, received_usd_cents";

type IncomeRow = {
  expected_income_id: string | null;
  month_start: string | null;
  name: string | null;
  emoji: string | null;
  expected_usd_cents: number | null;
  received_total_usd_cents: number | null;
  is_fully_received: boolean | null;
};

type ReceiptRow = {
  operation_id: string | null;
  expected_income_id: string | null;
  received_on: string | null;
  account_id: string | null;
  currency: string | null;
  received_cents: number | null;
  received_usd_cents: number | null;
};

function toReceipt(row: ReceiptRow): IncomeReceipt {
  return {
    operationId: required(row.operation_id, "operation_id"),
    day: required(row.received_on, "received_on"),
    accountId: required(row.account_id, "account_id"),
    currency: required(row.currency, "currency") as Currency,
    amountCents: required(row.received_cents, "received_cents"),
    usdCents: required(row.received_usd_cents, "received_usd_cents"),
  };
}

function toExpectedIncome(row: IncomeRow, receipts: ReceiptRow[]): ExpectedIncome {
  const id = required(row.expected_income_id, "expected_income_id");
  return {
    id,
    name: required(row.name, "name"),
    emoji: row.emoji,
    expectedUsdCents: required(row.expected_usd_cents, "expected_usd_cents"),
    receipts: receipts.filter((receipt) => receipt.expected_income_id === id).map(toReceipt),
    receivedUsdCents: required(row.received_total_usd_cents, "received_total_usd_cents"),
    isReceived: required(row.is_fully_received, "is_fully_received"),
  };
}

// Los cobros, en el orden en que llegaron.
const orderedReceipts = () =>
  supabase.from("income_receipts").select(RECEIPT_COLUMNS).order("received_on").order("created_at");

// Los ingresos esperados de un mes, en el orden del Excel, con sus cobros.
export function expectedIncomesQuery(month: string) {
  return queryOptions({
    queryKey: ["expected-incomes", month],
    queryFn: async (): Promise<ExpectedIncome[]> => {
      const [incomes, receipts] = await Promise.all([
        supabase
          .from("expected_income_summary")
          .select(INCOME_COLUMNS)
          .eq("month_start", firstDay(month))
          .order("position"),
        orderedReceipts().eq("month_start", firstDay(month)),
      ]);
      if (incomes.error) throw incomes.error;
      if (receipts.error) throw receipts.error;
      return incomes.data.map((row) => toExpectedIncome(row, receipts.data));
    },
  });
}

// Un ingreso esperado por sí solo, con su mes y sus cobros: lo que abre Cobrar (M9).
export function expectedIncomeQuery(id: string) {
  return queryOptions({
    queryKey: ["expected-income", id],
    queryFn: async (): Promise<ExpectedIncome & { month: string }> => {
      const [income, receipts] = await Promise.all([
        supabase
          .from("expected_income_summary")
          .select(INCOME_COLUMNS)
          .eq("expected_income_id", id)
          .single(),
        orderedReceipts().eq("expected_income_id", id),
      ]);
      if (income.error) throw income.error;
      if (receipts.error) throw receipts.error;
      return {
        ...toExpectedIncome(income.data, receipts.data),
        month: monthOf(required(income.data.month_start, "month_start")),
      };
    },
  });
}

// Lo que los cobros de un ingreso ya le dieron a cada sobre, en dólares y sin comisiones:
// Cobrar otra parte no le vuelve a proponer lo que este ingreso ya le puso (M16, R22). Un
// objeto y no un Map: la caché se guarda en el teléfono como JSON (TRAMPAS).
export function incomeAllocationsQuery(receipts: IncomeReceipt[]) {
  const ids = receipts.map((receipt) => receipt.operationId);
  return queryOptions({
    queryKey: ["income-allocations", ...ids],
    queryFn: async (): Promise<Record<string, number>> => {
      const given: Record<string, number> = {};
      if (ids.length === 0) return given;
      const { data, error } = await supabase
        .from("entries")
        .select("operation_id, envelope_id, amount_cents, usd_value_cents")
        .in("operation_id", ids)
        .eq("is_fee", false);
      if (error) throw error;
      const currencyOf = new Map(
        receipts.map((receipt) => [receipt.operationId, receipt.currency]),
      );
      for (const entry of data) {
        const usd =
          currencyOf.get(entry.operation_id) === "USD" ? entry.amount_cents : entry.usd_value_cents;
        given[entry.envelope_id] = (given[entry.envelope_id] ?? 0) + (usd ?? 0);
      }
      return given;
    },
  });
}

// Lo planeado para un sobre en un mes y lo que ya le llegó del reparto de los cobros
// de ese mes: en dólares y, lo que cayó en bolívares, en Bs (R10). Entregado (✅)
// cuando lo que llegó cubre lo planeado (R18).
export type BudgetLine = {
  id: string;
  envelopeId: string;
  plannedUsdCents: number;
  allocatedUsdCents: number;
  allocatedVesCents: number;
  isDelivered: boolean;
  // «Fuente de fondos» y «Acción», tal cual se escribieron.
  fundingNote: string;
  actionNote: string;
};

// El plan de un mes, sin orden: el del presupuesto es el de los sobres.
export function budgetLinesQuery(month: string) {
  return queryOptions({
    queryKey: ["budget-lines", month],
    queryFn: async (): Promise<BudgetLine[]> => {
      const { data, error } = await supabase
        .from("budget_summary")
        .select(
          "budget_line_id, envelope_id, planned_usd_cents, allocated_usd_cents, allocated_ves_cents, is_delivered, funding_note, action_note",
        )
        .eq("month_start", firstDay(month));
      if (error) throw error;
      return data.map((row) => ({
        id: required(row.budget_line_id, "budget_line_id"),
        envelopeId: required(row.envelope_id, "envelope_id"),
        plannedUsdCents: required(row.planned_usd_cents, "planned_usd_cents"),
        allocatedUsdCents: required(row.allocated_usd_cents, "allocated_usd_cents"),
        allocatedVesCents: required(row.allocated_ves_cents, "allocated_ves_cents"),
        isDelivered: required(row.is_delivered, "is_delivered"),
        fundingNote: row.funding_note ?? "",
        actionNote: row.action_note ?? "",
      }));
    },
  });
}
