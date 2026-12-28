import { z } from "zod";

import { amountInputText, parseAmountInput } from "@/lib/amount-input";
import type { Currency } from "@/lib/money";
import { isMonth, monthOf } from "@/lib/months";

import type { Service } from "./queries";

// El formulario de un servicio. Como en Registrar, el precio es texto hasta leerlo; los
// límites de verdad los impone la base.

const isChargeDay = (value: string) =>
  /^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 31;

export const serviceFormSchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre.").max(80, "Hasta 80 letras."),
  amount: z.string().refine((value) => parseAmountInput(value) !== null, "Escribe el precio."),
  currency: z.enum(["USD", "VES"]),
  everyMonths: z.enum(["1", "12"]),
  chargeDay: z.string().refine(isChargeDay, "Un día del 1 al 31."),
  firstMonth: z.string().refine(isMonth, "Elige el mes del primer cobro."),
  accountId: z.string(),
  envelopeId: z.string(),
  fundedBy: z.string().trim().max(60, "Hasta 60 letras."),
});

export type ServiceFormValues = z.infer<typeof serviceFormSchema>;

// Lo que se manda a la base.
export type ServiceInput = {
  id: string;
  name: string;
  priceCents: number;
  currency: Currency;
  everyMonths: 1 | 12;
  chargeDay: number;
  firstMonth: string;
  accountId: string | null;
  envelopeId: string | null;
  fundedBy: string | null;
};

export function emptyServiceForm(today: string): ServiceFormValues {
  return {
    name: "",
    amount: "",
    currency: "USD",
    everyMonths: "1",
    chargeDay: "",
    firstMonth: monthOf(today),
    accountId: "",
    envelopeId: "",
    fundedBy: "",
  };
}

// Uno guardado, como lo vuelve a enseñar el formulario para corregirlo.
export function serviceFormFrom(service: Service): ServiceFormValues {
  return {
    name: service.name,
    amount: amountInputText(service.priceCents),
    currency: service.currency,
    everyMonths: service.everyMonths === 12 ? "12" : "1",
    chargeDay: String(service.chargeDay),
    firstMonth: service.firstMonth,
    accountId: service.accountId ?? "",
    envelopeId: service.envelopeId ?? "",
    fundedBy: service.fundedBy ?? "",
  };
}

export function serviceInput(values: ServiceFormValues, id: string): ServiceInput {
  const fundedBy = values.fundedBy.trim();
  return {
    id,
    name: values.name.trim(),
    priceCents: parseAmountInput(values.amount) ?? 0,
    currency: values.currency,
    everyMonths: values.everyMonths === "12" ? 12 : 1,
    chargeDay: Number(values.chargeDay),
    firstMonth: values.firstMonth,
    accountId: values.accountId || null,
    envelopeId: values.envelopeId || null,
    fundedBy: fundedBy || null,
  };
}

// Uno guardado, como lo vuelve a guardar «Deshacer» al corregirlo.
export function serviceInputFrom(service: Service): ServiceInput {
  return serviceInput(serviceFormFrom(service), service.id);
}
