import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useCanGoBack, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { EmptyState, MissingData } from "@/components/states";
import { Skeleton } from "@/components/ui/skeleton";
import { incomePendingUsdCents } from "@/features/budget/budget-view";
import {
  budgetLinesQuery,
  expectedIncomeQuery,
  expectedIncomesQuery,
  incomeAllocationsQuery,
  type BudgetLine,
  type ExpectedIncome,
} from "@/features/budget/queries";
import { envelopesQuery, type Envelope } from "@/features/envelopes/queries";
import { budgetOrder } from "@/features/operations/envelope-order";
import {
  fundingShares,
  proposeAllocation,
  sharesLeft,
  sharesOf,
} from "@/features/receipts/allocation";
import { ReceiveForm } from "@/features/receipts/receive-form";
import { emptyReceiveForm, toReceive } from "@/features/receipts/receive-form-schema";
import { today } from "@/lib/months";

export const Route = createFileRoute("/_authenticated/operations/receive/$incomeId")({
  component: ReceivePage,
});

const HEADER = {
  title: "Cobrar",
  back: { to: "/budget" },
  backLabel: "Volver sin guardar",
} as const;

// Cobrar un ingreso esperado (M9), o la parte que le falta (M16): al guardar vuelve a
// Presupuesto, que ya lo enseña ✅, o lo que falta todavía.
function ReceivePage() {
  const { incomeId } = Route.useParams();
  const income = useQuery(expectedIncomeQuery(incomeId));
  const plan = useQuery({
    ...budgetLinesQuery(income.data?.month ?? ""),
    enabled: income.data !== undefined,
  });
  // Los demás ingresos del mes: para saber qué sobres comparten fuente.
  const incomes = useQuery({
    ...expectedIncomesQuery(income.data?.month ?? ""),
    enabled: income.data !== undefined,
  });
  const envelopes = useQuery(envelopesQuery);
  // Lo que sus cobros de antes ya le dieron a cada sobre.
  const given = useQuery({
    ...incomeAllocationsQuery(income.data?.receipts ?? []),
    enabled: income.data !== undefined,
  });
  // La propuesta se hace una vez: con lo de la caché a medio refrescar (lo esperado de antes
  // de cambiar el plan, por ejemplo) saldría mal. Se espera la primera vez a que no quede
  // nada pidiéndose; sin red no se pide nada, y vale lo guardado. Después ya no se espera:
  // un refresco a mitad no desmonta lo que se está escribiendo.
  const queries = [income, plan, incomes, envelopes, given];
  const [settled, setSettled] = useState(false);
  if (!settled && queries.every((query) => query.data !== undefined && !query.isFetching)) {
    setSettled(true);
  }

  if (!settled || !income.data || !plan.data || !incomes.data || !envelopes.data || !given.data) {
    return (
      <Screen>
        <ScreenHeader {...HEADER} />
        <MissingData
          queries={[income, plan, incomes, envelopes, given]}
          errorMessage="No se pudo cargar el ingreso."
          skeleton={<Skeleton aria-label="Cargando" className="h-64 w-full" />}
        />
      </Screen>
    );
  }
  if (income.data.isReceived) {
    return (
      <Screen>
        <ScreenHeader {...HEADER} />
        <EmptyState className="rounded-lg bg-surface-raised">
          Este ingreso ya está cobrado: se corrige desde su movimiento. Si llegó más, sube antes lo
          esperado en el plan.
        </EmptyState>
      </Screen>
    );
  }
  return (
    <NewReceipt
      income={income.data}
      plan={plan.data}
      otherIncomeNames={incomes.data
        .filter((other) => other.id !== income.data.id)
        .map((other) => other.name)}
      shares={sharesLeft(
        sharesOf(fundingShares(incomes.data, plan.data), income.data.id),
        new Map(Object.entries(given.data)),
      )}
      envelopes={envelopes.data}
    />
  );
}

function NewReceipt({
  income,
  plan,
  otherIncomeNames,
  shares,
  envelopes,
}: {
  income: ExpectedIncome & { month: string };
  plan: BudgetLine[];
  otherIncomeNames: string[];
  // Lo que pone este ingreso en cada sobre, si el plan lo deja deducir (R22).
  shares: ReadonlyMap<string, number> | undefined;
  envelopes: Envelope[];
}) {
  const { session } = Route.useRouteContext();
  const router = useRouter();
  const canGoBack = useCanGoBack();
  // Una vez al abrir: guardar dos veces lo mismo no duplica (ADR 0008).
  const [operationId] = useState(() => crypto.randomUUID());
  // El reparto se propone una vez, desde el plan y con lo que falta del ingreso: lo que se
  // cambie después no se pisa.
  const [initial] = useState(() =>
    emptyReceiveForm({
      accountId: "",
      day: today(),
      incomeName: income.name,
      pendingUsdCents: incomePendingUsdCents(income),
      partsBefore: income.receipts.length,
      proposal: proposeAllocation(
        income.name,
        incomePendingUsdCents(income),
        plan,
        budgetOrder(envelopes).map((envelope) => envelope.id),
        otherIncomeNames,
        shares,
      ),
    }),
  );

  const close = () => {
    if (canGoBack) router.history.back();
    else void router.navigate({ to: "/budget", replace: true });
  };

  return (
    // Sin el hueco de la barra: abajo va «Guardar», fijo.
    <Screen className="pb-0">
      <ScreenHeader {...HEADER} />
      <ReceiveForm
        operationId={operationId}
        income={toReceive(income)}
        plan={plan}
        initial={initial}
        rememberFor={session.user.id}
        onSaved={close}
      />
    </Screen>
  );
}
