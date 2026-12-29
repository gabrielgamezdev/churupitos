import { useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChartColumn, ChevronRight, Settings } from "lucide-react";

import { Screen } from "@/components/screen";
import { EmptyState, MissingData, StaleDataBanner } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { CurrencyCard, CurrencyCardSkeleton } from "@/features/balances/currency-card";
import { useAccountBalances } from "@/features/balances/use-account-balances";
import { useCurrencyTotals } from "@/features/balances/use-currency-totals";
import { RecentOperations } from "@/features/ledger/recent-operations";
import { debtsQuery } from "@/features/debts/queries";
import { committedThisMonth } from "@/features/home/committed";
import { serviceMonthQuery, servicesQuery } from "@/features/services/queries";
import { AttentionBlock } from "@/features/home/attention-block";
import { useCurrentMember } from "@/features/household/use-current-member";
import { useFirstVisit } from "@/lib/first-visit";
import { IS_DEMO } from "@/lib/demo";
import { Tour } from "@/features/tour/tour";
import { tourSeen } from "@/features/tour/steps";
import { currencySlug } from "@/lib/money";
import { monthName, monthOf, today } from "@/lib/months";

export const Route = createFileRoute("/_authenticated/")({
  // `?tour=1` abre el recorrido guiado (M22): lo pide Ajustes.
  validateSearch: (search: Record<string, unknown>): { tour?: boolean } => ({
    tour: search.tour === 1 || search.tour === "1" || search.tour === true ? true : undefined,
  }),
  component: HomePage,
});

// El inicio: el saludo, Ajustes, lo que hay hoy en cada moneda, lo que hay que revisar y
// lo último registrado.
// Sin cabecera de pantalla: es la primera, y no hay adónde volver.
function HomePage() {
  // Al abrir la app, los bloques suben uno tras otro, a 50 ms (M17); al volver, ya están.
  const stagger = useFirstVisit("inicio");
  const { tour } = Route.useSearch();
  const navigate = Route.useNavigate();
  // En la demo, el recorrido sale solo la primera vez; en cualquiera, cuando se pide.
  const [touring, setTouring] = useState(() => tour === true || (IS_DEMO && !tourSeen()));
  const closeTour = useCallback(() => {
    setTouring(false);
    void navigate({ search: {}, replace: true });
  }, [navigate]);
  return (
    <Screen
      className={cn(
        "pt-[max(1.5rem,env(safe-area-inset-top))]",
        stagger && "*:animate-rise *:[animation-delay:calc((sibling-index()_-_1)_*_50ms)]",
      )}
    >
      <Greeting />
      <TodayByCurrency />
      <StatsLink />
      <AttentionBlock />
      <RecentOperations />
      {(touring || tour) && <Tour onClose={closeTour} />}
    </Screen>
  );
}

// La entrada a Estadísticas (M20): una fila, que en el teléfono no hay pestaña para ella.
function StatsLink() {
  return (
    <Link
      to="/stats"
      data-tour="stats"
      className="group/stats flex min-h-tap items-center gap-3 rounded-xl bg-surface-raised px-4 py-3 shadow-card transition-transform duration-(--dur-press) ease-out active:scale-[0.98] motion-reduce:active:scale-100"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
        <ChartColumn aria-hidden="true" className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-body font-medium">Estadísticas de {monthName(monthOf(today()))}</span>
        <span className="text-caption text-ink-muted">En qué se fue, comisiones, tasas…</span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-5 text-ink-muted transition-transform duration-(--dur-base) ease-out group-hover/stats:translate-x-0.5"
      />
    </Link>
  );
}

function Greeting() {
  const { session } = Route.useRouteContext();
  const member = useCurrentMember(session.user.id);

  if (member.isPending) return <Skeleton aria-label="Cargando" className="h-[1.625rem] w-40" />;
  if (member.data === null) {
    return <p className="text-body">Tu cuenta no pertenece a este hogar.</p>;
  }
  // Sin el nombre (no cargó), el saludo se queda en «Hola».
  return (
    <div className="flex items-center justify-between gap-2">
      <h1 className="text-title">Hola{member.data ? `, ${member.data.display_name}` : ""}</h1>
      {/* Ajustes no tiene pestaña: se usa poco, y la barra es para lo de cada día. */}
      <Link
        to="/settings"
        aria-label="Ajustes"
        // En la tablet o el PC, Ajustes está en la barra lateral.
        className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "md:hidden")}
      >
        <Settings aria-hidden="true" />
      </Link>
    </div>
  );
}

// Una tarjeta por moneda, que lleva a sus cuentas: lo del hogar, el total con «Otro»
// y cuántas cuentas hay.
function TodayByCurrency() {
  const totals = useCurrencyTotals();
  const accounts = useAccountBalances();
  // Lo que ya tiene destino este mes (M20); si tarda, las tarjetas salen sin ello.
  const debts = useQuery(debtsQuery);
  const services = useQuery(servicesQuery);
  const charges = useQuery(serviceMonthQuery(monthOf(today())));
  const committed =
    debts.data && services.data && charges.data
      ? committedThisMonth(debts.data, services.data, charges.data, today())
      : {};
  const queries = [totals, accounts];

  if (!totals.data || !accounts.data) {
    return (
      <MissingData
        queries={queries}
        errorMessage="No se pudieron cargar los saldos."
        skeleton={
          <div className="flex flex-col gap-3 md:grid md:grid-cols-2">
            <CurrencyCardSkeleton />
            <CurrencyCardSkeleton />
          </div>
        }
      />
    );
  }

  if (totals.data.length === 0) {
    return <EmptyState>Todavía no hay datos importados.</EmptyState>;
  }

  return (
    <section aria-label="Lo que hay hoy" data-tour="currencies" className="flex flex-col gap-3">
      <StaleDataBanner queries={queries} />
      {/* En la tablet o el PC, las dos monedas lado a lado. */}
      <div className="flex flex-col gap-3 md:grid md:grid-cols-2">
        {totals.data.map((total) => (
          <Link
            key={total.currency}
            to="/currencies/$currency"
            params={{ currency: currencySlug(total.currency) }}
            // Toda la tarjeta se pulsa: se hunde al tocarla.
            className="group/card rounded-xl transition-transform duration-(--dur-press) ease-out active:scale-[0.98] motion-reduce:active:scale-100"
          >
            <CurrencyCard
              currency={total.currency}
              ownCents={total.ownCents}
              totalCents={total.totalCents}
              thirdPartyCents={total.thirdPartyCents}
              accountCount={
                accounts.data.filter((a) => a.currency === total.currency && !a.archived).length
              }
              tappable
              committedCents={committed[total.currency]}
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
