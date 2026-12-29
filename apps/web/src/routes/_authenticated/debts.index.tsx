import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, Plus } from "lucide-react";

import { List, ListRow } from "@/components/list";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { EmptyState, MissingData, StaleDataBanner } from "@/components/states";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { buttonVariants } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { DebtActions } from "@/features/debts/debt-actions";
import { DebtGroupList, DebtRow, DebtTotals } from "@/features/debts/debt-row";
import { installmentsOf, summarizeDebts } from "@/features/debts/debt-view";
import { debtsQuery, debtTotalsQuery, type Debt } from "@/features/debts/queries";
import { ServicesView } from "@/features/services/services-view";
import { monthOf, today } from "@/lib/months";

type DebtsView = "debts" | "services";

const VIEWS: { value: DebtsView; label: string }[] = [
  { value: "debts", label: "Deudas" },
  { value: "services", label: "Servicios" },
];

export const Route = createFileRoute("/_authenticated/debts/")({
  // Una función y no un esquema de zod: lo que no es el componente va en el bundle
  // principal (docs/TRAMPAS.md).
  validateSearch: (search: Record<string, unknown>): { view?: "services" } => ({
    view: search.view === "services" ? "services" : undefined,
  }),
  component: DebtsSection,
});

// La sección Deudas, con dos vistas (M18): las deudas y los servicios de cada mes, que son
// también «lo que hay que pagar». Se cambia arriba, sin moverse de sección.
function DebtsSection() {
  const view: DebtsView = Route.useSearch().view ?? "debts";
  const navigate = Route.useNavigate();
  const header = (
    <>
      <ScreenHeader
        title="Deudas"
        action={view === "services" ? <AddServiceLink /> : <AddDebtLink />}
      />
      <Segmented
        label="Qué ver"
        options={VIEWS}
        value={view}
        onChange={(next) =>
          void navigate({
            search: { view: next === "services" ? "services" : undefined },
            replace: true,
          })
        }
      />
    </>
  );
  if (view === "services") {
    return (
      <Screen>
        {header}
        <ServicesView today={today()} />
      </Screen>
    );
  }
  return <DebtsPage header={header} />;
}

// Deudas: lo que deben, por mes de vencimiento, y lo que les deben, como los bloques
// 📉 Deudas y 🔫 Deudores del Excel. Las pagadas del mes se ven aparte, plegadas.
function DebtsPage({ header }: { header: React.ReactNode }) {
  const debts = useQuery(debtsQuery);
  const totals = useQuery(debtTotalsQuery);
  const todayDay = today();

  if (!debts.data) {
    return (
      <Screen>
        {header}
        <MissingData
          queries={[debts]}
          errorMessage="No se pudieron cargar las deudas."
          skeleton={
            <List aria-hidden="true">
              <DebtRowSkeleton />
              <DebtRowSkeleton />
              <DebtRowSkeleton />
            </List>
          }
        />
      </Screen>
    );
  }

  const currentMonth = monthOf(todayDay);
  const { groups, paid } = summarizeDebts(debts.data, "payable", currentMonth);
  // «3 de 6» y lo que queda de cada compra (M19).
  const installments = installmentsOf(debts.data);
  const receivable = summarizeDebts(debts.data, "receivable", currentMonth);
  return (
    <Screen>
      {header}
      <StaleDataBanner queries={[debts, totals]} />

      {totals.data ? (
        <DebtTotals totals={totals.data} />
      ) : (
        <MissingData
          queries={[totals]}
          errorMessage="No se pudo cargar lo pendiente."
          skeleton={<DebtTotals totals={undefined} />}
        />
      )}

      <section aria-labelledby="payable-title" className="flex flex-col gap-3">
        <h2 id="payable-title" className="text-heading">
          Lo que deben
        </h2>
        {groups.length === 0 ? (
          <EmptyState className="rounded-lg bg-surface-raised">No deben nada.</EmptyState>
        ) : (
          groups.map((group) => (
            <DebtGroupList
              key={group.month ?? "sin-fecha"}
              group={group}
              today={todayDay}
              installments={installments}
              renderActions={(debt) => (
                <DebtActions debt={debt} installment={installments[debt.id]} />
              )}
            />
          ))
        )}
        <PaidDebts debts={paid} today={todayDay} />
      </section>

      <section aria-labelledby="receivable-title" className="flex flex-col gap-3">
        <h2 id="receivable-title" className="text-heading">
          Lo que les deben
        </h2>
        {receivable.pending.length === 0 ? (
          <EmptyState className="rounded-lg bg-surface-raised">No les deben nada.</EmptyState>
        ) : (
          <List>
            {receivable.pending.map((debt) => (
              <DebtRow
                key={debt.id}
                debt={debt}
                today={todayDay}
                actions={<DebtActions debt={debt} />}
              />
            ))}
          </List>
        )}
        <PaidDebts debts={receivable.paid} today={todayDay} />
      </section>
    </Screen>
  );
}

// Mientras carga: el esqueleto de una fila.
function DebtRowSkeleton() {
  return (
    <ListRow>
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-1/5" />
    </ListRow>
  );
}

// Las pagadas del mes, como las ✅ del Excel: se ven, plegadas, pero ya no se deben.
function PaidDebts({ debts, today }: { debts: Debt[]; today: string }) {
  if (debts.length === 0) return null;
  return (
    <Collapsible className="flex flex-col gap-2">
      <CollapsibleTrigger className="group flex min-h-tap w-full items-center justify-between gap-3 rounded-lg bg-surface-raised px-4 text-body text-ink-muted active:bg-surface-sunken">
        <span>Pagadas este mes · {debts.length}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 transition-transform group-data-[state=open]:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <List>
          {debts.map((debt) => (
            <DebtRow
              key={debt.id}
              debt={debt}
              today={today}
              actions={<DebtActions debt={debt} />}
            />
          ))}
        </List>
      </CollapsibleContent>
    </Collapsible>
  );
}

// Agregar un servicio, en la cabecera de su vista.
function AddServiceLink() {
  return (
    <Link to="/debts/services/new" className={buttonVariants({ variant: "outline" })}>
      <Plus aria-hidden="true" />
      Agregar
    </Link>
  );
}

// Agregar una deuda, en la cabecera: el ＋ de la barra es para registrar movimientos.
function AddDebtLink() {
  return (
    <Link to="/debts/new" className={buttonVariants({ variant: "outline" })}>
      <Plus aria-hidden="true" />
      Agregar
    </Link>
  );
}
