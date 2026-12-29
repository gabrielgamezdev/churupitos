import type { Currency } from "@/lib/money";

// Lo que paga un gasto, si paga algo: una deuda (M13, R17) o un mes de un servicio (M18,
// R23). Registrar lo enseña arriba, propone su monto si la cuenta es de su moneda y, al
// guardar, lo deja pagado en el mismo paso.
export type Paying =
  | {
      kind: "debt";
      id: string;
      description: string;
      amountCents: number;
      currency: Currency;
      // Lo que ya cubrieron sus partes (M19): se paga lo que falta, entero o en otra parte.
      coveredCents: number;
    }
  | {
      kind: "service";
      id: string;
      // El mes que se paga, «2026-12».
      month: string;
      description: string;
      amountCents: number;
      currency: Currency;
      // Lo que se pagó la última vez: una guía cuando se paga en otra moneda que el precio.
      lastPaid: { cents: number; currency: Currency } | null;
    };
