import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";

import { AmountInput } from "@/components/amount-field";
import { EnvelopeChip } from "@/components/envelope-chip";
import { Field } from "@/components/field";
import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { accountCellsQuery } from "@/features/accounts/queries";
import { CaptureReader } from "@/features/capture/capture-reader";
import type { CaptureFields } from "@/features/capture/parse-capture";
import { captureHintsQuery } from "@/features/capture/queries";
import { useAccountBalances } from "@/features/balances/use-account-balances";
import {
  conceptUsageQuery,
  standaloneFeesQuery,
  envelopesQuery,
  envelopeUsageQuery,
  type EnvelopeUsage,
} from "@/features/envelopes/queries";
import { amountInputText, parseAmountInput } from "@/lib/amount-input";
import { formatMoney, formatRate, type Currency } from "@/lib/money";
import { addDays, monthName, monthOf, today } from "@/lib/months";
import { ClosedMonthNotice } from "@/features/months/closed-month-notice";
import { useMonthLocks } from "@/features/months/queries";
import { showToast } from "@/lib/toast";
import { useOnline } from "@/lib/use-online";
import { cn } from "@/lib/utils";
import { writeErrorMessage } from "@/lib/write-error";

import { conceptSuggestions, type ConceptSuggestion } from "./concept-suggestions";
import { proposedPaymentFee, usualFees, type UsualFee } from "./fee-proposal";
import { serviceMonthQuery, servicesQuery } from "@/features/services/queries";
import { matchingCharge } from "@/features/services/service-match";
import { Switch } from "@/components/ui/switch";
import { DayField } from "./day-field";
import { budgetOrder, envelopeOrder } from "./envelope-order";
import { KeptFeesNote } from "./kept-fees-note";
import { usableAccounts, usableEnvelopes } from "./usable";
import { EnvelopePicker } from "./envelope-picker";
import { EnvelopeSelect } from "./envelope-select";
import { AccountPicker } from "./account-picker";
import { rememberAccount, rememberedAccount } from "./last-account";
import { draftEntries, projectCells, type EntryInput, type OperationKind } from "./operation-draft";
import {
  FEE_DESCRIPTION,
  formDraft,
  operationFormSchema,
  splitPending,
  type OperationFormValues,
} from "./operation-form-schema";
import type { Paying } from "./paying";
import { undoSavedOperation, useSaveOperation, type SaveOperationArgs } from "./save";
import type { Carry } from "./move-form-schema";
import { Remaining } from "./remaining";
import { savedDetail } from "./saved-detail";

// Cuántos días atrás se mira para ordenar los sobres por uso: unos dos meses.
const USAGE_DAYS = 60;
// Y para proponer conceptos: medio año, para que salgan también los de cada tanto.
const CONCEPT_DAYS = 180;
// Las comisiones sueltas habituales salen de las de este tiempo: casi todas son de cada mes.
const USUAL_FEE_DAYS = 120;

const KINDS: { value: OperationKind | "move"; label: string }[] = [
  { value: "expense", label: "Gasto" },
  { value: "income", label: "Ingreso" },
];

// Al registrar, la tercera opción: lo que se mueve sin gastarse (M8).
const MOVE = { value: "move" as const, label: "Mover" };

interface OperationFormProps {
  // Lo pone quien abre el formulario, una sola vez: guardar dos veces lo mismo corrige
  // en vez de duplicar (ADR 0008).
  operationId: string;
  initial: OperationFormValues;
  // Al corregir, la operación como estaba: sus asientos no cuentan en lo de antes, y
  // «Deshacer» la deja así otra vez.
  previous?: SaveOperationArgs;
  // Solo las cuentas de una moneda: al registrar el pago de una deuda, la suya.
  onlyCurrency?: Currency;
  // Al registrar, quién lo hace: sin cuenta elegida, abre con la última que usó (M7).
  rememberFor?: string;
  // Al registrar, pasar a Mover con lo ya escrito.
  onMove?: (carry: Carry) => void;
  // Lo que paga este gasto, si paga algo (una deuda, M13; un mes de un servicio, M18): se
  // enseña arriba y queda pagado al guardar.
  paying?: Paying;
  // Al registrar, «Leer una captura» (M15): rellena lo que dice la captura del pago.
  readsCaptures?: boolean;
  // Llegó una con Compartir → Churupitos: se lee al abrir.
  readsSharedCapture?: boolean;
  onSaved: () => void;
}

// Registrar un gasto o un ingreso: monto, cuenta, sobre, concepto, fecha y, si la
// hubo, la comisión (R16). Antes de guardar enseña cómo queda cada sobre; un
// descubierto se avisa y se guarda igual (R6).
export function OperationForm({
  operationId,
  initial,
  previous,
  onlyCurrency,
  rememberFor,
  onMove,
  paying,
  readsCaptures = false,
  readsSharedCapture = false,
  onSaved,
}: OperationFormProps) {
  const online = useOnline();
  // R21: en un mes cerrado no se guarda; se abre a propósito.
  const locks = useMonthLocks();
  const accounts = useAccountBalances();
  const envelopes = useQuery(envelopesQuery);
  const save = useSaveOperation();
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<OperationFormValues>({
    resolver: zodResolver(operationFormSchema),
    defaultValues: initial,
  });

  const remembered = useRef(false);
  useEffect(() => {
    if (remembered.current || !rememberFor || !accounts.data) return;
    remembered.current = true;
    if (getValues("accountId")) return;
    const usable = usableAccounts(accounts.data).filter(
      (row) => !onlyCurrency || row.currency === onlyCurrency,
    );
    const accountId = rememberedAccount(
      rememberFor,
      usable.map((row) => row.accountId),
    );
    if (accountId) setValue("accountId", accountId);
  }, [accounts.data, getValues, onlyCurrency, rememberFor, setValue]);

  // De una deuda pagada en otra moneda, cuánto cubre (M19); vacío, lo que falta.
  const [coversText, setCoversText] = useState("");
  const lines = useFieldArray({ control, name: "lines" });
  const values = useWatch({ control }) as OperationFormValues;
  const account = accounts.data?.find((row) => row.accountId === values.accountId);
  // Lo que falta de lo que se paga: de una deuda con partes, lo que no cubrieron (M19).
  const payingLeft = paying
    ? paying.amountCents - (paying.kind === "debt" ? paying.coveredCents : 0)
    : 0;
  // Pagando en la moneda de lo que se paga, el monto es el suyo; en otra, lo dice quien paga.
  const accountCurrency = account?.currency;
  useEffect(() => {
    if (paying && accountCurrency === paying.currency && !getValues("total")) {
      setValue("total", amountInputText(payingLeft));
    }
  }, [accountCurrency, paying, payingLeft, getValues, setValue]);
  const cells = useQuery({
    ...accountCellsQuery(values.accountId),
    enabled: values.accountId !== "",
  });
  const cellByEnvelope = new Map(cells.data?.map((cell) => [cell.envelopeId, cell.balanceCents]));
  // Los asientos de antes en la cuenta elegida: los de otra cuenta no tocan estos sobres.
  const previousEntries = (accountId: string): EntryInput[] =>
    (previous?.entries ?? []).filter((entry) => entry.account_id === accountId);
  const changes = cells.data
    ? projectCells(draftEntries(formDraft(values)), cells.data, previousEntries(values.accountId))
    : [];
  const envelopeById = new Map(envelopes.data?.map((envelope) => [envelope.id, envelope]));
  // Sin lo archivado, salvo lo que ya estaba elegido (R20).
  const choosable = usableEnvelopes(envelopes.data ?? [], [
    ...values.lines.map((line) => line.envelopeId),
    values.fee.envelopeId,
  ]);
  const envelopeOptions = budgetOrder(choosable);
  // Cuánto se usa cada sobre, fijado al abrir: que no salten mientras se elige (M7).
  const [since] = useState(() => addDays(today(), -USAGE_DAYS));
  const usage = useQuery(envelopeUsageQuery(since));
  const [frozenUsage, setFrozenUsage] = useState<EnvelopeUsage[] | null>(null);
  if (frozenUsage === null && usage.data) setFrozenUsage(usage.data);
  const order = envelopeOrder(choosable, frozenUsage ?? [], values.accountId);
  // Los conceptos de antes, para proponerlos al escribir con su sobre (M7).
  const [conceptsSince] = useState(() => addDays(today(), -CONCEPT_DAYS));
  const concepts = useQuery(conceptUsageQuery(conceptsSince));
  // El concepto que se eligió de las sugerencias: mientras no se cambie, no se proponen más.
  const [pickedConcept, setPickedConcept] = useState<string | null>(null);
  const suggestions =
    values.description === pickedConcept
      ? []
      : conceptSuggestions(
          concepts.data ?? [],
          values.description,
          values.kind,
          values.accountId,
        ).filter((suggestion) => envelopeById.has(suggestion.envelopeId));
  // Al aparecer, a la vista: con el teclado abierto quedarían debajo de «Guardar».
  const suggestionsRef = useRef<HTMLUListElement>(null);
  const hasSuggestions = suggestions.length > 0;
  useEffect(() => {
    if (hasSuggestions) suggestionsRef.current?.scrollIntoView({ block: "nearest" });
  }, [hasSuggestions]);
  const pickConcept = (suggestion: ConceptSuggestion) => {
    setValue("description", suggestion.description);
    setPickedConcept(suggestion.description);
    // Con un solo sobre, el del concepto: se ve en la sugerencia y en los botones.
    if (getValues("lines").length === 1) {
      setValue("lines.0.envelopeId", suggestion.envelopeId, {
        shouldValidate: Boolean(errors.lines?.[0]?.envelopeId),
      });
    }
  };

  const submit = handleSubmit(async (submitted) => {
    const entries = draftEntries(formDraft(submitted));
    try {
      await save.mutateAsync({
        id: operationId,
        kind: submitted.kind,
        day: submitted.day,
        description: submitted.description.trim(),
        entries,
        debtId: paying?.kind === "debt" ? paying.id : undefined,
        debtPartCents: debtPart ?? undefined,
        service:
          paying?.kind === "service"
            ? { id: paying.id, month: paying.month }
            : linkedService
              ? { id: linkedService.service.id, month: linkedService.charge.month }
              : undefined,
      });
      if (rememberFor) rememberAccount(rememberFor, submitted.accountId);
      // Cómo quedó, con los saldos de antes de guardar: los de después aún no llegaron.
      const savedAccount = accounts.data?.find((row) => row.accountId === submitted.accountId);
      const detail =
        cells.data && savedAccount
          ? savedDetail(
              entries,
              projectCells(entries, cells.data, previousEntries(submitted.accountId)),
              (id) => envelopeById.get(id),
              savedAccount.currency,
            )
          : undefined;
      showToast({
        message: paying
          ? paying.kind === "debt"
            ? debtPart !== null
              ? "Parte pagada"
              : "Deuda pagada"
            : "Servicio pagado"
          : linkedService
            ? "Servicio pagado"
            : previous
              ? "Corrección guardada"
              : submitted.kind === "income"
                ? "Ingreso guardado"
                : submitted.isFee
                  ? "Comisión guardada"
                  : "Gasto guardado",
        detail,
        action: { label: "Deshacer", run: undoSavedOperation(operationId, previous) },
      });
      onSaved();
    } catch {
      // `save.error` lo dice debajo del botón.
    }
  });

  // Las cuentas que se pueden elegir, con lo que delata a cada una en sus capturas (M15).
  const captureHints = useQuery({ ...captureHintsQuery, enabled: readsCaptures });
  const choosableIds = new Set(
    usableAccounts(accounts.data ?? [])
      .filter((row) => !onlyCurrency || row.currency === onlyCurrency)
      .map((row) => row.accountId),
  );
  const captureAccounts = (captureHints.data ?? []).filter((row) =>
    choosableIds.has(row.accountId),
  );
  // Lo que se leyó de la captura pisa lo escrito; lo que no se encontró, queda: sin cuenta
  // reconocida, la de siempre. Sin fecha, la de hoy. Una factura no dice con qué se pagó:
  // sin cuenta, que la elija quien registra.
  const fillFromCapture = ({
    amountCents,
    day,
    description,
    accountId,
    receipt,
  }: CaptureFields) => {
    if (amountCents !== null) {
      setValue("total", amountInputText(amountCents), { shouldValidate: Boolean(errors.total) });
    }
    if (accountId !== null || receipt) {
      setValue("accountId", accountId ?? "", { shouldValidate: Boolean(errors.accountId) });
    }
    setValue("day", day ?? today(), { shouldValidate: Boolean(errors.day) });
    if (description !== null) setValue("description", description);
  };

  const toggleFee = () => {
    if (getValues("hasFee")) {
      setValue("hasFee", false);
      return;
    }
    // Sin monto escrito, se propone el del banco mientras no se escriba otro (M19).
    setProposingFee(!getValues("fee.amount"));
    // La comisión sale, si no se cambia, del mismo sobre que el gasto.
    if (!getValues("fee.envelopeId")) setValue("fee.envelopeId", getValues("lines.0.envelopeId"));
    setValue("hasFee", true);
  };

  // Una comisión suelta (M13): sin concepto escrito, se llama así.
  const markFee = () => {
    if (!getValues("description").trim()) setValue("description", FEE_DESCRIPTION);
    // Las habituales de la cuenta ya se proponen con su monto: las sugerencias de concepto
    // esperan a que se escriba algo (M19).
    setPickedConcept(getValues("description"));
    setValue("isFee", true);
  };
  const standaloneFee = values.kind === "expense" && values.isFee === true;

  // El servicio que paga este gasto, por su concepto (M19): se propone enlazarlo aunque no
  // se haya entrado por «Pagar», y se puede decir que no. Solo al registrar un gasto nuevo.
  const linksServices = values.kind === "expense" && !paying && !previous;
  const services = useQuery({ ...servicesQuery, enabled: linksServices });
  const serviceCharges = useQuery({
    ...serviceMonthQuery(monthOf(values.day || today())),
    enabled: linksServices,
  });
  const serviceMatch =
    linksServices && services.data && serviceCharges.data
      ? matchingCharge(values.description, services.data, serviceCharges.data)
      : null;
  const matchKey = serviceMatch ? `${serviceMatch.service.id}:${serviceMatch.charge.month}` : null;
  const [declinedLink, setDeclinedLink] = useState<string | null>(null);
  const linkedService = serviceMatch && declinedLink !== matchKey ? serviceMatch : null;

  // La comisión de un pago en Bs, propuesta (M19, D4): el 0,3 % con un mínimo de Bs 14,
  // que sigue al monto mientras no se escriba otra. Solo al agregarla aquí: la de un gasto
  // que se corrige no se toca.
  const [proposingFee, setProposingFee] = useState(false);
  const feeProposal =
    values.kind === "expense" && values.hasFee && account
      ? proposedPaymentFee(parseAmountInput(values.total) ?? 0, account.currency)
      : null;
  const feeTyped = Boolean(dirtyFields.fee?.amount);
  useEffect(() => {
    if (!proposingFee || feeTyped || feeProposal === null) return;
    setValue("fee.amount", amountInputText(feeProposal));
  }, [proposingFee, feeProposal, feeTyped, setValue]);
  const showsFeeProposal = feeProposal !== null && !feeTyped && proposingFee;

  // Las comisiones sueltas habituales de la cuenta (M19): el mantenimiento, el SMS…, con
  // su monto de la última vez.
  const [feesSince] = useState(() => addDays(today(), -USUAL_FEE_DAYS));
  const standaloneFees = useQuery({ ...standaloneFeesQuery(feesSince), enabled: standaloneFee });
  const usual = standaloneFee ? usualFees(standaloneFees.data ?? [], values.accountId) : [];
  const pickUsualFee = (fee: UsualFee) => {
    setValue("description", fee.description);
    setPickedConcept(fee.description);
    setValue("total", amountInputText(fee.amountCents), { shouldValidate: Boolean(errors.total) });
  };

  const lineError = errors.lines?.[0];
  const split = lines.fields.length > 1;
  const total = parseAmountInput(values.total) ?? 0;
  const pending = splitPending(values);
  const addLine = () => lines.append({ envelopeId: "", amount: "" });
  // Lo que falta, en el sobre de esa línea, sumado a lo que ya tenía.
  const restHere = (index: number) => {
    if (pending === null || pending <= 0) return;
    const current = parseAmountInput(getValues(`lines.${index}.amount`)) ?? 0;
    setValue(`lines.${index}.amount`, amountInputText(current + pending), {
      shouldValidate: Boolean(errors.lines),
    });
  };
  // La tasa a la que se pagó, si es en otra moneda: sale de los dos montos (R8). Y de un
  // servicio pagado en otra moneda que su precio, lo de la última vez, como guía.
  // Una deuda se puede pagar en partes (M19): en su moneda, lo pagado es lo que cubre; en
  // otra, se dice cuánto de la deuda cubre, y sin decirlo cubre lo que falta. Si no llega a
  // lo que falta, es una parte.
  const otherCurrency = Boolean(paying && account && account.currency !== paying.currency);
  const covers = paying
    ? otherCurrency
      ? (parseAmountInput(coversText) ?? payingLeft)
      : total
    : 0;
  const debtPart = paying?.kind === "debt" && covers > 0 && covers < payingLeft ? covers : null;
  const lastPaid =
    paying?.kind === "service" &&
    paying.lastPaid &&
    account &&
    account.currency === paying.lastPaid.currency &&
    account.currency !== paying.currency
      ? paying.lastPaid
      : null;
  const paidRate =
    paying && account && total > 0 && account.currency !== paying.currency && covers > 0
      ? account.currency === "VES"
        ? formatRate(total, covers)
        : formatRate(covers, total)
      : null;
  const saveLabel = paying
    ? paying.kind === "debt"
      ? debtPart !== null
        ? "Pagar la parte"
        : "Pagar deuda"
      : "Pagar servicio"
    : previous
      ? "Guardar corrección"
      : values.kind === "income"
        ? "Guardar ingreso"
        : standaloneFee
          ? "Guardar comisión"
          : "Guardar gasto";
  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col gap-5">
      {paying ? (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-surface-raised p-4">
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-body">{paying.description}</span>
            {paying.kind === "debt" && paying.coveredCents > 0 && (
              <span className="text-caption text-ink-muted">
                Ya se pagó <Money cents={paying.coveredCents} currency={paying.currency} />: falta{" "}
                <Money cents={payingLeft} currency={paying.currency} />
              </span>
            )}
          </span>
          <Money
            cents={paying.amountCents}
            currency={paying.currency}
            className="shrink-0 text-amount"
          />
        </div>
      ) : (
        <Segmented
          label="Tipo"
          options={onMove ? [...KINDS, MOVE] : KINDS}
          value={values.kind}
          onChange={(kind) =>
            kind === "move"
              ? onMove?.({
                  amount: getValues("total"),
                  accountId: getValues("accountId"),
                  day: getValues("day"),
                  description: getValues("description"),
                })
              : setValue("kind", kind)
          }
        />
      )}
      {readsCaptures && (
        <CaptureReader
          accounts={captureAccounts}
          readsShared={readsSharedCapture}
          onRead={fillFromCapture}
        />
      )}

      <Field
        label={paying ? "Lo que se pagó" : "Monto"}
        htmlFor="amount"
        error={errors.total?.message}
      >
        <AmountInput
          id="amount"
          size="hero"
          currency={account?.currency}
          invalid={Boolean(errors.total)}
          // Al registrar, lo primero es la cifra: el teclado ya abierto. Salvo si llega una
          // captura compartida, que la trae.
          autoFocus={!previous && !initial.total && !readsSharedCapture}
          {...register("total")}
        />
      </Field>
      {lastPaid && (
        <p className="-mt-3 text-caption text-ink-muted">
          La última vez: <Money cents={lastPaid.cents} currency={lastPaid.currency} />
        </p>
      )}
      {paying?.kind === "debt" && otherCurrency && (
        <Field label="De la deuda, cubre" htmlFor="covers">
          <AmountInput
            id="covers"
            currency={paying.currency}
            invalid={false}
            placeholder={amountInputText(payingLeft)}
            value={coversText}
            onChange={(event) => setCoversText(event.target.value)}
          />
        </Field>
      )}
      {paidRate && (
        <p className="-mt-3 text-caption text-ink-muted">Tasa: Bs {paidRate} por dólar</p>
      )}
      {debtPart !== null && paying && (
        <p className="-mt-3 text-caption text-ink-muted">
          Es una parte: faltarán <Money cents={payingLeft - debtPart} currency={paying.currency} />
        </p>
      )}

      <Field label="Cuenta" htmlFor="account" error={errors.accountId?.message}>
        <AccountPicker
          id="account"
          title={values.kind === "income" ? "¿A qué cuenta llega?" : "¿De qué cuenta sale?"}
          accounts={usableAccounts(accounts.data ?? [], [values.accountId]).filter(
            (row) => !onlyCurrency || row.currency === onlyCurrency,
          )}
          selected={values.accountId}
          invalid={Boolean(errors.accountId)}
          {...register("accountId")}
        />
      </Field>

      {split ? (
        // Un gasto repartido: cada sobre con su parte, y cuánto falta por repartir.
        <fieldset className="flex flex-col gap-3">
          <legend className="pb-2 text-body font-medium">Sobres</legend>
          {lines.fields.map((field, index) => {
            const error = errors.lines?.[index];
            return (
              <div key={field.id} className="flex flex-col gap-2 rounded-lg bg-surface-raised p-3">
                <div className="flex items-center gap-1">
                  <span className="min-w-0 flex-1">
                    <EnvelopeSelect
                      aria-label={`Sobre ${index + 1}`}
                      envelopes={envelopeOptions}
                      account={account}
                      cellByEnvelope={cellByEnvelope}
                      invalid={Boolean(error?.envelopeId)}
                      {...register(`lines.${index}.envelopeId`)}
                    />
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Quitar el sobre ${index + 1}`}
                    onClick={() => lines.remove(index)}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1">
                    <AmountInput
                      aria-label={`Monto del sobre ${index + 1}`}
                      currency={account?.currency}
                      invalid={Boolean(error?.amount)}
                      {...register(`lines.${index}.amount`)}
                    />
                  </span>
                  {pending !== null && pending > 0 && (
                    <Button type="button" variant="outline" onClick={() => restHere(index)}>
                      Resto aquí
                    </Button>
                  )}
                </div>
                {(error?.envelopeId ?? error?.amount) && (
                  <p className="text-body text-destructive">
                    {error?.envelopeId?.message ?? error?.amount?.message}
                  </p>
                )}
              </div>
            );
          })}
          <Button type="button" variant="outline" onClick={addLine}>
            Agregar otro sobre
          </Button>
          {account && pending !== null && (
            <p className="flex justify-between gap-3 px-1 text-body">
              <span>
                {pending > 0
                  ? "Falta por repartir"
                  : pending < 0
                    ? "Repartido de más"
                    : "Todo repartido"}
              </span>
              {pending !== 0 && (
                <Money
                  cents={Math.abs(pending)}
                  currency={account.currency}
                  className={cn("text-amount", pending < 0 && "text-destructive")}
                />
              )}
            </p>
          )}
          {errors.lines?.root?.message && (
            <p className="px-1 text-body text-destructive">{errors.lines.root.message}</p>
          )}
        </fieldset>
      ) : (
        <div className="flex flex-col gap-1">
          <EnvelopePicker
            top={order.top}
            rest={order.rest}
            value={values.lines[0]?.envelopeId ?? ""}
            onChange={(envelopeId) =>
              setValue("lines.0.envelopeId", envelopeId, {
                shouldValidate: Boolean(lineError?.envelopeId),
              })
            }
            cellByEnvelope={cellByEnvelope}
            currency={account?.currency}
            error={lineError?.envelopeId?.message}
          />
          <Button type="button" variant="link" className="self-start px-0" onClick={addLine}>
            Repartir entre varios sobres
          </Button>
        </div>
      )}

      {account && <Remaining changes={changes} envelopeById={envelopeById} account={account} />}

      <div className="flex flex-col gap-2">
        <Field label="Concepto" htmlFor="description">
          <Input
            id="description"
            autoComplete="off"
            aria-controls={suggestions.length > 0 ? "concept-suggestions" : undefined}
            {...register("description")}
          />
        </Field>
        {suggestions.length > 0 && (
          <ul
            ref={suggestionsRef}
            id="concept-suggestions"
            aria-label="Conceptos de antes"
            // El margen es lo que ocupa «Guardar», pegado abajo.
            className="flex scroll-mb-24 flex-col divide-y divide-hairline overflow-hidden rounded-lg bg-surface-raised"
          >
            {suggestions.map((suggestion) => {
              const envelope = envelopeById.get(suggestion.envelopeId);
              return (
                <li key={suggestion.description}>
                  <button
                    type="button"
                    onClick={() => pickConcept(suggestion)}
                    className="flex min-h-tap w-full items-center justify-between gap-3 px-4 py-2 text-left active:bg-surface-sunken"
                  >
                    <span className="min-w-0 truncate text-body">{suggestion.description}</span>
                    {envelope && (
                      <EnvelopeChip
                        name={envelope.name}
                        emoji={envelope.emoji}
                        isThirdParty={envelope.isThirdParty}
                        className="shrink-0 text-caption"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {serviceMatch && (
          // Toda la fila enciende y apaga: el <label> lleva al interruptor.
          <label
            htmlFor="link-service"
            className="flex cursor-pointer items-center justify-between gap-3 rounded-lg bg-surface-raised p-4"
          >
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-body">Es el pago de {serviceMatch.service.name}</span>
              <span className="text-caption text-ink-muted">
                El de {monthName(serviceMatch.charge.month)}: queda pagado en Servicios
              </span>
            </span>
            <Switch
              id="link-service"
              checked={linkedService !== null}
              onCheckedChange={(on) => setDeclinedLink(on ? null : matchKey)}
            />
          </label>
        )}
      </div>

      <DayField
        value={values.day}
        today={today()}
        onChange={(day) => setValue("day", day, { shouldValidate: Boolean(errors.day) })}
        dateInput={register("day")}
        error={errors.day?.message}
      />

      {standaloneFee ? (
        <div className="flex flex-col gap-3 rounded-lg bg-surface-raised p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-body">Este gasto es una comisión</span>
            <Button type="button" variant="ghost" onClick={() => setValue("isFee", false)}>
              Quitar
            </Button>
          </div>
          {usual.length > 0 && account && (
            <div className="flex flex-col gap-2">
              <span className="text-caption text-ink-muted">Las habituales de {account.name}</span>
              <div className="flex flex-wrap gap-2">
                {usual.map((fee) => (
                  <Button
                    key={fee.description}
                    type="button"
                    variant="outline"
                    className="h-auto min-h-tap flex-col items-start gap-0 px-3 py-2 text-left whitespace-normal"
                    onClick={() => pickUsualFee(fee)}
                  >
                    <span>{fee.description}</span>
                    <Money
                      cents={fee.amountCents}
                      currency={account.currency}
                      className="text-caption text-ink-muted"
                    />
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : values.hasFee ? (
        <fieldset className="flex flex-col gap-4 rounded-lg bg-surface-raised p-4">
          <legend className="sr-only">Comisión</legend>
          <div className="flex items-center justify-between gap-3">
            <span className="text-heading">Comisión</span>
            <Button type="button" variant="ghost" onClick={toggleFee}>
              Quitar
            </Button>
          </div>
          <Field
            label="Monto de la comisión"
            htmlFor="fee-amount"
            error={errors.fee?.amount?.message}
          >
            <AmountInput
              id="fee-amount"
              currency={account?.currency}
              invalid={Boolean(errors.fee?.amount)}
              {...register("fee.amount")}
            />
          </Field>
          {showsFeeProposal && (
            <p className="-mt-2 text-caption text-ink-muted">
              El 0,3 % del pago, y como mínimo Bs 14. Si fue otra, se cambia.
            </p>
          )}
          <Field
            label="Sale del sobre"
            htmlFor="fee-envelope"
            error={errors.fee?.envelopeId?.message}
          >
            <EnvelopeSelect
              id="fee-envelope"
              envelopes={envelopeOptions}
              account={account}
              cellByEnvelope={cellByEnvelope}
              invalid={Boolean(errors.fee?.envelopeId)}
              {...register("fee.envelopeId")}
            />
          </Field>
          <Field label="Concepto de la comisión" htmlFor="fee-description">
            <Input
              id="fee-description"
              autoComplete="off"
              placeholder={FEE_DESCRIPTION}
              {...register("fee.description")}
            />
          </Field>
        </fieldset>
      ) : (
        <div className="flex flex-wrap gap-x-6">
          <Button type="button" variant="link" className="px-0" onClick={toggleFee}>
            Agregar comisión
          </Button>
          {values.kind === "expense" && !paying && (
            <Button type="button" variant="link" className="px-0" onClick={markFee}>
              Es una comisión
            </Button>
          )}
        </div>
      )}
      <KeptFeesNote count={values.keptFees?.length ?? 0} />

      {/* Pegado abajo mientras se baja por el formulario, y encima del teclado cuando
          está abierto (`interactive-widget` en index.html): siempre se alcanza. */}
      <div className="sticky bottom-0 -mx-4 mt-auto md:-mx-8 md:px-8 flex flex-col gap-2 border-t border-hairline bg-surface px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)_+_0.75rem)]">
        {save.error && (
          <p role="alert" className="text-body text-destructive">
            No se guardó. {writeErrorMessage(save.error)}
          </p>
        )}
        {!online && (
          <p className="text-caption text-ink-muted">
            Sin conexión no se puede registrar: guárdalo cuando haya red.
          </p>
        )}
        {locks.isDayClosed(values.day) && (
          <ClosedMonthNotice month={monthOf(values.day)} purpose="para registrar en él" />
        )}
        <Button
          type="submit"
          pending={isSubmitting}
          disabled={!online || isSubmitting || locks.isDayClosed(values.day)}
        >
          {isSubmitting
            ? "Guardando…"
            : `${saveLabel}${account && total > 0 ? ` · ${formatMoney(total, account.currency)}` : ""}`}
        </Button>
      </div>
    </form>
  );
}
