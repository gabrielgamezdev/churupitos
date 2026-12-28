import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";

import { AmountInput } from "@/components/amount-field";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Segmented } from "@/components/ui/segmented";
import { useAccountBalances } from "@/features/balances/use-account-balances";
import { envelopesQuery } from "@/features/envelopes/queries";
import { usableAccounts, usableEnvelopes } from "@/features/operations/usable";
import { CURRENCY_NAMES, type Currency } from "@/lib/money";
import { today } from "@/lib/months";
import { showToast } from "@/lib/toast";
import { useOnline } from "@/lib/use-online";
import { writeErrorMessage } from "@/lib/write-error";

import {
  serviceFormSchema,
  serviceInput,
  type ServiceFormValues,
  type ServiceInput,
} from "./service-form-schema";
import { defaultFirstMonth } from "./service-view";
import { undoSavedService, useSaveService } from "./write";

const CURRENCIES: { value: Currency; label: string }[] = [
  { value: "USD", label: "Dólares" },
  { value: "VES", label: "Bolívares" },
];

const EVERY: { value: ServiceFormValues["everyMonths"]; label: string }[] = [
  { value: "1", label: "Cada mes" },
  { value: "12", label: "Cada año" },
];

interface ServiceFormProps {
  // Puesto al abrir: guardar dos veces no duplica (ADR 0008).
  id: string;
  initial: ServiceFormValues;
  // Al corregir, el servicio como estaba: lo que «Deshacer» vuelve a guardar.
  previous?: ServiceInput;
  onSaved: () => void;
  // Al corregir, lo de darlo de baja o borrarlo: al final, antes de «Guardar», como en los
  // sobres y las cuentas.
  extra?: React.ReactNode;
}

// Agregar o corregir un servicio (M18): nombre, precio con su moneda, cada cuánto, el día
// y el mes del primer cobro; de dónde se paga, de partida, y quién pone el dinero si no es
// del hogar. El precio puede ir en dólares aunque se pague en bolívares.
export function ServiceForm({ id, initial, previous, onSaved, extra }: ServiceFormProps) {
  const online = useOnline();
  const save = useSaveService();
  const accounts = useAccountBalances();
  const envelopes = useQuery(envelopesQuery);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: initial,
  });
  const values = useWatch({ control }) as ServiceFormValues;

  // Al agregar, el primer cobro sigue al día mientras no se elija a mano: este mes si el
  // día no ha pasado, y si pasó, el que viene.
  const chargeDay = Number(values.chargeDay);
  const choseFirstMonth = Boolean(dirtyFields.firstMonth);
  useEffect(() => {
    if (previous || choseFirstMonth || !(chargeDay >= 1 && chargeDay <= 31)) return;
    setValue("firstMonth", defaultFirstMonth(chargeDay, today()));
  }, [previous, choseFirstMonth, chargeDay, setValue]);

  const submit = handleSubmit(async (submitted) => {
    const input = serviceInput(submitted, id);
    try {
      await save.mutateAsync(input);
      showToast({
        message: previous ? "Servicio corregido" : "Servicio agregado",
        detail: input.name,
        action: { label: "Deshacer", run: undoSavedService(id, previous) },
      });
      onSaved();
    } catch {
      // `save.error` lo dice debajo del botón.
    }
  });

  const annual = values.everyMonths === "12";
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field label="Nombre" htmlFor="name" error={errors.name?.message}>
        <Input
          id="name"
          autoComplete="off"
          placeholder="Por ejemplo, el streaming"
          aria-invalid={errors.name ? true : undefined}
          {...register("name")}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <Segmented
          label="Moneda del precio"
          options={CURRENCIES}
          value={values.currency}
          onChange={(currency) => setValue("currency", currency)}
        />
        <Field label="Precio" htmlFor="amount" error={errors.amount?.message}>
          <AmountInput
            id="amount"
            currency={values.currency}
            invalid={Boolean(errors.amount)}
            {...register("amount")}
          />
        </Field>
        <p className="text-caption text-ink-muted">
          Si se paga en otra moneda, al pagarlo se escribe lo que fue.
        </p>
      </div>

      <Segmented
        label="Cada cuánto"
        options={EVERY}
        value={values.everyMonths}
        onChange={(every) => setValue("everyMonths", every)}
      />

      <div className="grid grid-cols-2 gap-3">
        <Field label="Día del cobro" htmlFor="charge-day" error={errors.chargeDay?.message}>
          <Input
            id="charge-day"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Del 1 al 31"
            aria-invalid={errors.chargeDay ? true : undefined}
            {...register("chargeDay")}
          />
        </Field>
        <Field
          label={annual ? "Mes del cobro" : "Primer cobro"}
          htmlFor="first-month"
          error={errors.firstMonth?.message}
        >
          <Input
            id="first-month"
            type="month"
            aria-invalid={errors.firstMonth ? true : undefined}
            {...register("firstMonth")}
          />
        </Field>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-heading">Se paga desde</legend>
        <p className="-mt-1 text-caption text-ink-muted">
          Opcional. Al pagarlo se propone donde se pagó la última vez, y se puede cambiar.
        </p>
        <Field label="Cuenta" htmlFor="account">
          <NativeSelect id="account" {...register("accountId")}>
            <option value="">Sin elegir</option>
            {(["USD", "VES"] as const).map((currency) => (
              <optgroup key={currency} label={CURRENCY_NAMES[currency]}>
                {usableAccounts(accounts.data ?? [], [values.accountId])
                  .filter((row) => row.currency === currency)
                  .map((row) => (
                    <option key={row.accountId} value={row.accountId}>
                      {row.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Sobre" htmlFor="envelope">
          <NativeSelect id="envelope" {...register("envelopeId")}>
            <option value="">Sin elegir</option>
            {usableEnvelopes(envelopes.data ?? [], [values.envelopeId]).map((envelope) => (
              <option key={envelope.id} value={envelope.id}>
                {envelope.emoji ? `${envelope.emoji} ${envelope.name}` : envelope.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </fieldset>

      <Field
        label="Lo pone (si no es del hogar)"
        htmlFor="funded-by"
        error={errors.fundedBy?.message}
      >
        <Input
          id="funded-by"
          autoComplete="off"
          placeholder="Quién pasa el dinero para pagarlo"
          aria-invalid={errors.fundedBy ? true : undefined}
          {...register("fundedBy")}
        />
      </Field>

      {extra}

      <div className="sticky bottom-0 -mx-4 mt-auto flex flex-col gap-2 border-t border-hairline bg-surface px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)_+_0.75rem)] md:-mx-8 md:px-8">
        {save.error && (
          <p role="alert" className="text-body text-destructive">
            No se guardó. {writeErrorMessage(save.error)}
          </p>
        )}
        <Button type="submit" pending={isSubmitting} disabled={!online || isSubmitting}>
          {isSubmitting ? "Guardando…" : previous ? "Guardar" : "Agregar el servicio"}
        </Button>
        {!online && (
          <p className="text-caption text-ink-muted">
            Sin conexión no se puede guardar: hazlo cuando haya red.
          </p>
        )}
      </div>
    </form>
  );
}
