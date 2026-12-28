import { describe, expect, it } from "vitest";

import {
  emptyServiceForm,
  serviceFormSchema,
  serviceInput,
  type ServiceFormValues,
} from "./service-form-schema";

const filled = (overrides: Partial<ServiceFormValues> = {}): ServiceFormValues => ({
  ...emptyServiceForm("2026-12-20"),
  name: " Streaming ",
  amount: "10,00",
  chargeDay: "22",
  ...overrides,
});

describe("el formulario de un servicio", () => {
  it("pide nombre, precio y un día del 1 al 31", () => {
    const result = serviceFormSchema.safeParse({
      ...emptyServiceForm("2026-12-20"),
      chargeDay: "32",
    });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((issue) => issue.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["name", "amount", "chargeDay"]));
    expect(serviceFormSchema.safeParse(filled()).success).toBe(true);
  });

  it("manda el precio en céntimos, el nombre sin espacios y lo vacío como null", () => {
    expect(serviceInput(filled(), "s1")).toEqual({
      id: "s1",
      name: "Streaming",
      priceCents: 1000,
      currency: "USD",
      everyMonths: 1,
      chargeDay: 22,
      firstMonth: "2026-12",
      accountId: null,
      envelopeId: null,
      fundedBy: null,
    });
  });

  it("uno anual, con quién pone el dinero", () => {
    const input = serviceInput(filled({ everyMonths: "12", fundedBy: "  Alguien " }), "s1");
    expect(input.everyMonths).toBe(12);
    expect(input.fundedBy).toBe("Alguien");
  });
});
