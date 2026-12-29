import type { Currency } from "@/lib/money";
import { foldText } from "@/lib/text";

// Lo que Registrar propone como comisión (M19). Se propone, no se pone sola (D4): se
// acepta o se cambia.

// En Bs, el banco cobra el 0,3 % del pago y, si da menos, Bs 14: así fueron las 101
// comisiones de los bancos en Bs desde el corte. Si cambia, se cambia aquí.
export const PAYMENT_FEE_PER_THOUSAND = 3;
export const PAYMENT_FEE_MIN_VES_CENTS = 1400;

// La comisión de un pago en una cuenta en Bs; en otra moneda no hay regla, y no se propone.
export function proposedPaymentFee(paymentCents: number, currency: Currency): number | null {
  if (currency !== "VES" || paymentCents <= 0) return null;
  const fee = Math.round((paymentCents * PAYMENT_FEE_PER_THOUSAND) / 1000);
  return Math.max(fee, PAYMENT_FEE_MIN_VES_CENTS);
}

export type StandaloneFee = {
  accountId: string;
  description: string;
  amountCents: number;
  occurredOn: string;
};

export type UsualFee = { description: string; amountCents: number };

// Cuántas habituales se proponen: las que caben en una fila sin tapar el formulario.
export const MAX_USUAL_FEES = 3;

// Las comisiones sueltas habituales de una cuenta: las que más se repiten (sin mayúsculas
// ni tildes), y a igual número las más recientes, cada una con el concepto y el monto de
// la última vez. `rows` llega de la más reciente a la más vieja.
export function usualFees(rows: StandaloneFee[], accountId: string): UsualFee[] {
  const byConcept = new Map<string, UsualFee & { uses: number; lastOn: string }>();
  for (const row of rows) {
    if (row.accountId !== accountId) continue;
    const key = foldText(row.description.trim());
    const seen = byConcept.get(key);
    if (seen) seen.uses += 1;
    else {
      byConcept.set(key, {
        description: row.description.trim(),
        amountCents: row.amountCents,
        uses: 1,
        lastOn: row.occurredOn,
      });
    }
  }
  return [...byConcept.values()]
    .sort((a, b) => b.uses - a.uses || b.lastOn.localeCompare(a.lastOn))
    .slice(0, MAX_USUAL_FEES)
    .map(({ description, amountCents }) => ({ description, amountCents }));
}
