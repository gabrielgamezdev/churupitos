import { describe, expect, it } from "vitest";

import type { Service, ServiceCharge } from "./queries";
import { matchingCharge } from "./service-match";

const service = (id: string, name: string, lastDescription?: string): Service => ({
  id,
  name,
  priceCents: 1000,
  currency: "USD",
  everyMonths: 1,
  chargeDay: 22,
  firstMonth: "2026-11",
  endedOn: null,
  accountId: null,
  envelopeId: null,
  fundedBy: null,
  lastPayment: lastDescription
    ? {
        operationId: "o",
        paidOn: "2026-11-22",
        accountId: "a",
        envelopeId: "b",
        currency: "USD",
        cents: 1000,
        description: lastDescription,
      }
    : null,
});

const pending = (serviceId: string, paid = false): ServiceCharge => ({
  serviceId,
  month: "2026-12",
  dueOn: "2026-12-22",
  operationId: paid ? "o" : null,
  paidOn: paid ? "2026-12-22" : null,
  marked: false,
  paid: null,
});

const services = [
  service("musica", "Música de Ana", "Musica Premium"),
  service("nube-a", "Nube de Ana"),
  service("nube-b", "Nube de Beto"),
  service("internet", "Internet del barrio", "Pago de internet"),
  service("herramienta", "Herramienta"),
];
const charges = services.map((row) => pending(row.id));

describe("el servicio que paga un gasto", () => {
  it("el que se registró con ese mismo concepto la última vez, sin tildes ni mayúsculas", () => {
    expect(matchingCharge("música premium", services, charges)?.service.id).toBe("musica");
    expect(matchingCharge("Pago de Internet", services, charges)?.service.id).toBe("internet");
  });

  it("el que tiene todas las palabras de su nombre en el concepto, y no el de otra persona", () => {
    expect(matchingCharge("Nube Pro de Ana", services, charges)?.service.id).toBe("nube-a");
    expect(matchingCharge("Nube de Beto", services, charges)?.service.id).toBe("nube-b");
    expect(
      matchingCharge("Enviar dinero para que me paguen la Herramienta", services, charges)?.service
        .id,
    ).toBe("herramienta");
  });

  it("ni los ya pagados, ni un concepto que no dice el nombre entero", () => {
    expect(matchingCharge("Nube de Ana", services, [pending("nube-a", true)])).toBeNull();
    expect(matchingCharge("Nube", services, charges)).toBeNull();
    expect(matchingCharge("Pan", services, charges)).toBeNull();
  });
});
