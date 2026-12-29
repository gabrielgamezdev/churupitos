import { describe, expect, it } from "vitest";

import type { OperationItem } from "@/features/ledger/queries";

import { csvAmount, operationsCsv } from "./csv";

const operation = (overrides: Partial<OperationItem>): OperationItem => ({
  id: "o",
  kind: "expense",
  day: "2026-12-01",
  description: "Compra",
  createdBy: "u",
  authorName: "Ana",
  position: 1,
  entries: [],
  ...overrides,
});

const accounts = { a: { name: "Banco A", currency: "VES" as const } };
const envelopes: Record<string, string> = { b: "Hogar" };

describe("un mes en CSV", () => {
  it("los montos con signo y coma decimal, sin puntos de miles", () => {
    expect(csvAmount(-123456)).toBe("-1234,56");
    expect(csvAmount(5)).toBe("0,05");
    expect(csvAmount(100000)).toBe("1000,00");
  });

  it("una fila por asiento, en el orden del libro, con la comisión marcada", () => {
    const csv = operationsCsv(
      [
        operation({
          id: "o2",
          day: "2026-12-05",
          position: 5,
          description: "Pan; leche",
          entries: [
            {
              accountId: "a",
              envelopeId: "b",
              amountCents: -100000,
              isFee: false,
              description: "",
            },
            {
              accountId: "a",
              envelopeId: "b",
              amountCents: -1400,
              isFee: true,
              description: "Comisión",
            },
          ],
        }),
        operation({
          id: "o1",
          kind: "income",
          day: "2026-12-01",
          description: "Quincena",
          entries: [
            { accountId: "a", envelopeId: "b", amountCents: 500000, isFee: false, description: "" },
          ],
        }),
      ],
      (id) => accounts[id as "a"],
      (id) => envelopes[id],
    );
    const lines = csv.replace("\uFEFF", "").trim().split("\r\n");
    expect(lines).toEqual([
      "Fecha;Tipo;Concepto;Cuenta;Moneda;Sobre;Monto;Comisión;Registrado por",
      "2026-12-01;Ingreso;Quincena;Banco A;VES;Hogar;5000,00;;Ana",
      '2026-12-05;Gasto;"Pan; leche";Banco A;VES;Hogar;-1000,00;;Ana',
      "2026-12-05;Gasto;Comisión;Banco A;VES;Hogar;-14,00;Sí;Ana",
    ]);
  });

  it("empieza con la marca de UTF-8, para que la hoja lea las tildes", () => {
    expect(
      operationsCsv(
        [],
        () => undefined,
        () => undefined,
      ).startsWith("\uFEFF"),
    ).toBe(true);
  });
});
