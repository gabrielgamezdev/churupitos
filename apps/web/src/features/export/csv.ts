import type { OperationItem } from "@/features/ledger/queries";
import type { Currency } from "@/lib/money";

// Un mes de movimientos en CSV (M19), para abrirlo en una hoja de cálculo: una fila por
// asiento, en el orden del libro (R14). Con punto y coma y coma decimal, y con la marca de
// UTF-8 delante, Excel en español lo abre a la primera, con sus tildes.

const KIND_NAMES: Record<string, string> = {
  expense: "Gasto",
  income: "Ingreso",
  envelope_transfer: "Entre sobres",
  account_transfer: "Entre cuentas",
  exchange: "Cambio de moneda",
  adjustment: "Ajuste",
};

const HEADER = [
  "Fecha",
  "Tipo",
  "Concepto",
  "Cuenta",
  "Moneda",
  "Sobre",
  "Monto",
  "Comisión",
  "Registrado por",
];

// Un campo entre comillas si lleva separador, comillas o salto de línea; las comillas, dobles.
function field(value: string) {
  return /[;"\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

// Céntimos con signo, en texto: «-1234,56». Sin puntos de miles, que la hoja leería mal.
export function csvAmount(cents: number) {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.trunc(abs / 100)},${String(abs % 100).padStart(2, "0")}`;
}

export function operationsCsv(
  operations: OperationItem[],
  account: (id: string) => { name: string; currency: Currency } | undefined,
  envelopeName: (id: string) => string | undefined,
) {
  const ordered = [...operations].sort(
    (a, b) => a.day.localeCompare(b.day) || a.position - b.position,
  );
  const rows = ordered.flatMap((operation) =>
    operation.entries.map((entry) => {
      const where = account(entry.accountId);
      return [
        operation.day,
        KIND_NAMES[operation.kind] ?? operation.kind,
        entry.description || operation.description,
        where?.name ?? "",
        where?.currency ?? "",
        envelopeName(entry.envelopeId) ?? "",
        csvAmount(entry.amountCents),
        entry.isFee ? "Sí" : "",
        operation.authorName ?? "",
      ];
    }),
  );
  return `\uFEFF${[HEADER, ...rows].map((row) => row.map(field).join(";")).join("\r\n")}\r\n`;
}
