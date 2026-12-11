import type { ExpectedIncome } from "@/features/budget/queries";
import { z } from "zod";

import { amountInputText, parseAmountInput } from "@/lib/amount-input";
import type { Currency } from "@/lib/money";

import { keptFeeEntry, type EntryInput, type KeptFee } from "@/features/operations/operation-draft";
import { FEE_DESCRIPTION, keptFee } from "@/features/operations/operation-form-schema";

import { allocationInBs, type AllocationLine } from "./allocation";

const amount = (message: string) =>
  z.string().refine((value) => parseAmountInput(value) !== null, message);

type CurrencyOf = (accountId: string) => Currency | undefined;

// Una línea del reparto como la recibe `save_receipt`: con su valor en dólares si la
// cuenta es en bolívares (R9).
export type ReceiptEntryInput = EntryInput & { usd_value_cents: number | null };

// El formulario de Cobrar (M9): dónde llegó, cuánto, los dólares que se reconocen y el
// reparto en dólares. Los montos son texto, como se teclean.
export function receiveFormSchema(currencyOf: CurrencyOf) {
  return z
    .object({
      accountId: z.string().min(1, "Elige en qué cuenta llegó."),
      received: amount("Escribe cuánto llegó."),
      // Los dólares que se reconocen; en una cuenta en dólares, lo que llegó.
      usd: z.string(),
      day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige la fecha."),
      description: z.string(),
      lines: z
        .array(
          z.object({
            envelopeId: z.string().min(1, "Elige el sobre."),
            usd: amount("Escribe cuántos dólares van a este sobre."),
            // El concepto propio de la línea, si lo trae: no se ve, pero se conserva.
            description: z.string().optional(),
          }),
        )
        .min(1),
      hasFee: z.boolean(),
      fee: z.object({ envelopeId: z.string(), amount: z.string(), description: z.string() }),
      keptFees: z.custom<KeptFee[]>().optional(),
    })
    .superRefine((values, context) => {
      const currency = currencyOf(values.accountId);
      if (currency === "VES" && parseAmountInput(values.usd) === null) {
        context.addIssue({
          code: "custom",
          path: ["usd"],
          message: "Escribe los dólares que se reconocen.",
        });
      }
      const pending = receivePending(values, currency);
      if (pending !== null && pending !== 0) {
        context.addIssue({
          code: "custom",
          path: ["lines"],
          message:
            pending > 0
              ? "Falta repartir parte de los dólares."
              : "Lo repartido pasa de los dólares.",
        });
      }
      if (values.hasFee && parseAmountInput(values.fee.amount) === null) {
        context.addIssue({
          code: "custom",
          path: ["fee", "amount"],
          message: "Escribe el monto de la comisión.",
        });
      }
    });
}

export type ReceiveFormValues = z.infer<ReturnType<typeof receiveFormSchema>>;

// Los dólares que se reparten: los que se reconocen en bolívares (con ellos sale la tasa,
// R8), o lo que llegó si la cuenta ya es en dólares.
export function recognizedUsd(
  values: Pick<ReceiveFormValues, "received" | "usd">,
  currency: Currency | undefined,
): number | null {
  if (!currency) return null;
  return parseAmountInput(currency === "VES" ? values.usd : values.received);
}

// Cuántos dólares faltan por repartir: negativo si se pasó. Sin saber cuántos son, null.
export function receivePending(
  values: Pick<ReceiveFormValues, "received" | "usd" | "lines">,
  currency: Currency | undefined,
): number | null {
  const usd = recognizedUsd(values, currency);
  if (usd === null) return null;
  return values.lines.reduce((rest, line) => rest - (parseAmountInput(line.usd) ?? 0), usd);
}

// Los bolívares que le tocan a cada línea, para enseñarlos mientras se reparte (R9).
export function linesInBs(values: ReceiveFormValues): number[] {
  const received = parseAmountInput(values.received);
  const usd = parseAmountInput(values.usd);
  if (received === null || usd === null) return values.lines.map(() => 0);
  return allocationInBs(
    values.lines.map((line) => parseAmountInput(line.usd) ?? 0),
    received,
    usd,
  );
}

// Lo que guarda la base: cada línea en la moneda de la cuenta, con sus dólares si es en
// bolívares, y la comisión aparte (R16). Sin cuadrar, nada.
export function receiptEntries(
  values: ReceiveFormValues,
  currency: Currency | undefined,
): ReceiptEntryInput[] | null {
  if (!currency || receivePending(values, currency) !== 0) return null;
  const usdLines = values.lines.map((line) => parseAmountInput(line.usd) ?? 0);
  const amounts = currency === "VES" ? linesInBs(values) : usdLines;
  const entries: ReceiptEntryInput[] = values.lines.map((line, index) => ({
    account_id: values.accountId,
    envelope_id: line.envelopeId,
    amount_cents: amounts[index] ?? 0,
    is_fee: false,
    description: line.description ?? "",
    usd_value_cents: currency === "VES" ? (usdLines[index] ?? 0) : null,
  }));
  const feeCents = values.hasFee ? parseAmountInput(values.fee.amount) : null;
  if (feeCents !== null) {
    entries.push({
      account_id: values.accountId,
      envelope_id: values.fee.envelopeId || values.lines[0]?.envelopeId || "",
      amount_cents: -feeCents,
      is_fee: true,
      description: values.fee.description.trim() || FEE_DESCRIPTION,
      usd_value_cents: null,
    });
  }
  for (const fee of values.keptFees ?? []) {
    entries.push({ ...keptFeeEntry(fee, values.accountId), usd_value_cents: null });
  }
  return entries;
}

// Un formulario vacío: los dólares que faltan del ingreso ya puestos (todo lo esperado, en
// el primer cobro) y el reparto propuesto desde el plan, o una línea en blanco si el plan no
// dice nada de este ingreso. El concepto, el nombre del ingreso o, en una parte que no es la
// primera, cuál es (M16).
export function emptyReceiveForm(options: {
  accountId: string;
  day: string;
  incomeName: string;
  pendingUsdCents: number;
  // Cuántos cobros tiene ya el ingreso.
  partsBefore?: number;
  proposal: AllocationLine[];
}): ReceiveFormValues {
  const part = (options.partsBefore ?? 0) + 1;
  return {
    accountId: options.accountId,
    received: "",
    usd: amountInputText(options.pendingUsdCents),
    day: options.day,
    description: part > 1 ? `${options.incomeName}, parte ${part}` : options.incomeName,
    lines:
      options.proposal.length > 0
        ? options.proposal.map((line) => ({
            envelopeId: line.envelopeId,
            usd: amountInputText(line.usdCents),
          }))
        : [{ envelopeId: "", usd: "" }],
    hasFee: false,
    fee: { envelopeId: "", amount: "", description: FEE_DESCRIPTION },
  };
}

// Un cobro guardado, como lo vuelve a enseñar el formulario para corregirlo: lo que llegó
// es la suma de sus líneas, y los dólares, la de sus valores en dólares (o la misma, si la
// cuenta es en dólares).
export function receiveFormValues(operation: {
  day: string;
  description: string;
  entries: {
    accountId: string;
    envelopeId: string;
    amountCents: number;
    isFee: boolean;
    description: string;
    usdValueCents: number | null;
  }[];
}): ReceiveFormValues {
  const lines = operation.entries.filter((entry) => !entry.isFee);
  const [fee, ...kept] = operation.entries.filter((entry) => entry.isFee);
  const usdOf = (entry: (typeof lines)[number]) => entry.usdValueCents ?? entry.amountCents;
  return {
    accountId: lines[0]?.accountId ?? "",
    received: amountInputText(lines.reduce((sum, entry) => sum + entry.amountCents, 0)),
    usd: amountInputText(lines.reduce((sum, entry) => sum + usdOf(entry), 0)),
    day: operation.day,
    description: operation.description,
    lines: lines.map((entry) => ({
      envelopeId: entry.envelopeId,
      usd: amountInputText(usdOf(entry)),
      description: entry.description,
    })),
    keptFees: kept.map(keptFee),
    hasFee: fee !== undefined,
    fee: {
      envelopeId: fee?.envelopeId ?? "",
      amount: fee ? amountInputText(fee.amountCents) : "",
      description: fee?.description || FEE_DESCRIPTION,
    },
  };
}

export type IncomeToReceive = {
  id: string;
  month: string;
  name: string;
  emoji: string | null;
  expectedUsdCents: number;
  // Lo que ya llegó en sus otros cobros (M16): al corregir uno, sin contar ese.
  receivedBeforeUsdCents: number;
};

// El ingreso como lo necesita Cobrar; al corregir un cobro, sin contar ese en lo que llegó.
export function toReceive(
  income: ExpectedIncome & { month: string },
  correcting?: string,
): IncomeToReceive {
  return {
    id: income.id,
    month: income.month,
    name: income.name,
    emoji: income.emoji,
    expectedUsdCents: income.expectedUsdCents,
    receivedBeforeUsdCents: income.receipts
      .filter((receipt) => receipt.operationId !== correcting)
      .reduce((sum, receipt) => sum + receipt.usdCents, 0),
  };
}
