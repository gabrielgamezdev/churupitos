import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown } from "lucide-react";
import { useRef, useState } from "react";

import { List } from "@/components/list";
import { Money } from "@/components/money";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import type { AccountBalance } from "@/features/balances/use-account-balances";
import { envelopeUsageQuery } from "@/features/envelopes/queries";
import { CURRENCY_NAMES, type Currency } from "@/lib/money";
import { addDays, today } from "@/lib/months";
import { cn } from "@/lib/utils";

import { usualAccounts } from "./usual-accounts";

const CURRENCIES: Currency[] = ["VES", "USD"];
// Cuántos días atrás se mira qué cuentas se usan más: unos dos meses, como los sobres.
const USAGE_DAYS = 60;

interface AccountPickerProps extends Omit<React.ComponentProps<"select">, "value" | "title"> {
  // Las que se pueden elegir, en el orden de las hojas del Excel.
  accounts: AccountBalance[];
  // La elegida ahora, para enseñarla: el valor de verdad lo lleva el formulario.
  selected: string;
  invalid: boolean;
  // El título de la hoja: «¿De qué cuenta sale?».
  title: string;
}

// La cuenta de un formulario (M19): una fila con la elegida y su saldo, que abre una hoja
// con «Las de siempre» arriba y las demás por moneda, cada una con su saldo. En vez de la
// lista del sistema, que abrumaba, y sin llenar el formulario de fichas.
//
// Por dentro sigue siendo un <select> oculto, registrado en el formulario como antes:
// elegir en la hoja le cambia el valor y lanza su «change», así que los `onChange` de
// quien lo usa siguen funcionando igual.
export function AccountPicker({
  accounts,
  selected,
  invalid,
  title,
  id,
  ref,
  ...selectProps
}: AccountPickerProps) {
  const select = useRef<HTMLSelectElement | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [since] = useState(() => addDays(today(), -USAGE_DAYS));
  const usage = useQuery(envelopeUsageQuery(since));
  const account = accounts.find((row) => row.accountId === selected);
  const usual = usualAccounts(accounts, usage.data ?? []);
  const usualIds = new Set(usual.map((option) => option.accountId));

  const pick = (accountId: string) => {
    const element = select.current;
    setOpen(false);
    if (!element || element.value === accountId) return;
    // El `value` nativo y su «change», para que el formulario se entere como si se hubiera
    // elegido en la lista.
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(
      element,
      accountId,
    );
    element.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const row = (option: AccountBalance) => {
    const checked = option.accountId === selected;
    return (
      <li key={option.accountId}>
        <button
          type="button"
          aria-pressed={checked}
          onClick={() => pick(option.accountId)}
          className="flex min-h-tap w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-(--dur-fast) ease-out hover:bg-surface-sunken/60 active:bg-surface-sunken"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-body">{option.name}</span>
            {checked && <Check aria-hidden="true" className="size-4 shrink-0 text-brand" />}
          </span>
          <Money
            cents={option.balanceCents}
            currency={option.currency}
            className="shrink-0 text-amount"
          />
        </button>
      </li>
    );
  };

  return (
    <>
      <select
        ref={(element) => {
          select.current = element;
          if (typeof ref === "function") ref(element);
          else if (ref) ref.current = element;
        }}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        // Si el formulario lo enfoca (un error), el foco va a la fila que se ve.
        onFocus={() => trigger.current?.focus()}
        {...selectProps}
      >
        <option value="" />
        {accounts.map((option) => (
          <option key={option.accountId} value={option.accountId}>
            {option.name}
          </option>
        ))}
      </select>
      <button
        ref={trigger}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-invalid={invalid ? true : undefined}
        onClick={() => setOpen(true)}
        className={cn(
          "flex min-h-tap w-full items-center justify-between gap-3 rounded-md border bg-surface-raised px-3 py-2 text-left transition-colors duration-(--dur-fast) ease-out hover:bg-surface-sunken/60",
          invalid ? "border-danger" : "border-line-strong",
        )}
      >
        {account ? (
          <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
            <span className="truncate text-body text-ink">{account.name}</span>
            <Money
              cents={account.balanceCents}
              currency={account.currency}
              className="shrink-0 text-caption text-ink-muted"
            />
          </span>
        ) : (
          <span className="text-body text-ink-muted">Elige la cuenta</span>
        )}
        <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent title={title}>
          {usual.length > 0 && (
            <section aria-label="Las de siempre" className="flex flex-col gap-2">
              <h3 className="px-1 text-label text-ink-muted">Las de siempre</h3>
              <List>{usual.map(row)}</List>
            </section>
          )}
          {CURRENCIES.map((currency) => {
            // Las de siempre ya salen arriba: debajo, las demás.
            const rows = accounts.filter(
              (option) => option.currency === currency && !usualIds.has(option.accountId),
            );
            if (rows.length === 0) return null;
            return (
              <section
                key={currency}
                aria-label={CURRENCY_NAMES[currency]}
                className="flex flex-col gap-2"
              >
                <h3 className="px-1 text-label text-ink-muted">{CURRENCY_NAMES[currency]}</h3>
                <List>{rows.map(row)}</List>
              </section>
            );
          })}
        </SheetContent>
      </Sheet>
    </>
  );
}
