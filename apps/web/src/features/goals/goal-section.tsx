import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { AmountInput } from "@/components/amount-field";
import { Field } from "@/components/field";
import { Money } from "@/components/money";
import { ProgressBar } from "@/components/progress-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { envelopeBalancesQuery, type Envelope } from "@/features/envelopes/queries";
import { amountInputText, parseAmountInput } from "@/lib/amount-input";
import { formatMoney, type Currency } from "@/lib/money";
import { isMonth, monthLabel, monthName, today } from "@/lib/months";
import { showToast } from "@/lib/toast";
import { useOnline } from "@/lib/use-online";
import { writeErrorMessage } from "@/lib/write-error";

import { goalProgress } from "./goal-progress";
import { envelopeGoalsQuery, type Goal } from "./queries";
import { undoDeletedGoal, undoSavedGoal, useDeleteGoal, useSaveGoal } from "./write";

const CURRENCIES: { value: Currency; label: string }[] = [
  { value: "USD", label: "Dólares" },
  { value: "VES", label: "Bolívares" },
];

// La meta de ahorro de un sobre (M20), en su pantalla: cuánto lleva, cuánto falta y, si
// tiene fecha, cuánto toca poner cada mes. Se pone, se cambia y se quita aquí mismo.
export function GoalSection({ envelope }: { envelope: Envelope }) {
  const goals = useQuery(envelopeGoalsQuery);
  const balances = useQuery(envelopeBalancesQuery());
  const [editing, setEditing] = useState(false);
  if (envelope.isThirdParty || !goals.data || !balances.data) return null;
  const goal = goals.data.find((row) => row.envelopeId === envelope.id);

  return (
    <section aria-labelledby="goal-title" className="flex flex-col gap-3">
      <h2 id="goal-title" className="text-heading">
        Meta de ahorro
      </h2>
      {editing ? (
        <GoalForm envelopeId={envelope.id} previous={goal} onDone={() => setEditing(false)} />
      ) : goal ? (
        <GoalCard
          goal={goal}
          savedCents={
            balances.data.find(
              (row) => row.envelopeId === envelope.id && row.currency === goal.currency,
            )?.balanceCents ?? 0
          }
          onEdit={() => setEditing(true)}
        />
      ) : (
        <Button variant="outline" onClick={() => setEditing(true)}>
          Ponerle una meta
        </Button>
      )}
    </section>
  );
}

// Cómo va una meta, en una tarjeta: también en Estadísticas.
export function GoalProgressView({
  goal,
  savedCents,
  title,
}: {
  goal: Goal;
  savedCents: number;
  title?: React.ReactNode;
}) {
  const progress = goalProgress(goal, savedCents, today());
  return (
    <div className="flex flex-col gap-2">
      {title}
      <p className="text-body">
        Lleva <Money cents={progress.saved} currency={goal.currency} /> de{" "}
        <Money cents={goal.targetCents} currency={goal.currency} />
        {goal.targetMonth && ` para ${monthLabel(goal.targetMonth).toLowerCase()}`}.
      </p>
      <ProgressBar
        value={progress.saved}
        max={goal.targetCents}
        label="Lo que lleva de la meta"
        valueText={`${formatMoney(progress.saved, goal.currency)} de ${formatMoney(goal.targetCents, goal.currency)}`}
      />
      <p className="text-caption text-ink-muted">
        {progress.done
          ? "¡Meta cumplida!"
          : progress.late
            ? `Ya pasó ${monthName(goal.targetMonth ?? "")}: faltan ${formatMoney(progress.left, goal.currency)}.`
            : progress.perMonthCents !== null
              ? `Faltan ${formatMoney(progress.left, goal.currency)}: unos ${formatMoney(progress.perMonthCents, goal.currency)} al mes, contando este.`
              : `Faltan ${formatMoney(progress.left, goal.currency)}.`}
      </p>
    </div>
  );
}

function GoalCard({
  goal,
  savedCents,
  onEdit,
}: {
  goal: Goal;
  savedCents: number;
  onEdit: () => void;
}) {
  const online = useOnline();
  const remove = useDeleteGoal();
  const deleteIt = () =>
    remove.mutate(goal.envelopeId, {
      onSuccess: () =>
        showToast({
          message: "Meta quitada",
          action: { label: "Deshacer", run: undoDeletedGoal(goal) },
        }),
    });
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-surface-raised p-4 shadow-card">
      <GoalProgressView goal={goal} savedCents={savedCents} />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" disabled={!online} onClick={onEdit}>
          Cambiar
        </Button>
        <Button variant="ghost" disabled={!online || remove.isPending} onClick={deleteIt}>
          Quitar
        </Button>
      </div>
      {remove.error && (
        <p role="alert" className="text-body text-destructive">
          No se quitó. {writeErrorMessage(remove.error)}
        </p>
      )}
    </div>
  );
}

function GoalForm({
  envelopeId,
  previous,
  onDone,
}: {
  envelopeId: string;
  previous: Goal | undefined;
  onDone: () => void;
}) {
  const online = useOnline();
  const save = useSaveGoal();
  const [currency, setCurrency] = useState<Currency>(previous?.currency ?? "USD");
  const [amount, setAmount] = useState(previous ? amountInputText(previous.targetCents) : "");
  const [month, setMonth] = useState(previous?.targetMonth ?? "");
  const cents = parseAmountInput(amount);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (cents === null) return;
    const goal: Goal = {
      envelopeId,
      targetCents: cents,
      currency,
      targetMonth: isMonth(month) ? month : null,
    };
    save.mutate(goal, {
      onSuccess: () => {
        showToast({
          message: previous ? "Meta cambiada" : "Meta puesta",
          action: { label: "Deshacer", run: undoSavedGoal(envelopeId, previous) },
        });
        onDone();
      },
    });
  };

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-xl bg-surface-raised p-4 shadow-card"
    >
      <Segmented
        label="Moneda de la meta"
        options={CURRENCIES}
        value={currency}
        onChange={setCurrency}
      />
      <Field label="Cuánto" htmlFor="goal-amount">
        <AmountInput
          id="goal-amount"
          currency={currency}
          invalid={false}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </Field>
      <Field label="Para cuándo (si tiene fecha)" htmlFor="goal-month">
        <Input
          id="goal-month"
          type="month"
          value={month}
          onChange={(event) => setMonth(event.target.value)}
        />
      </Field>
      {save.error && (
        <p role="alert" className="text-body text-destructive">
          No se guardó. {writeErrorMessage(save.error)}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button
          type="submit"
          pending={save.isPending}
          disabled={!online || cents === null || save.isPending}
        >
          Guardar
        </Button>
      </div>
    </form>
  );
}
