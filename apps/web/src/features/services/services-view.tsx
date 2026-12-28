import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronRight } from "lucide-react";

import { List, ListRow } from "@/components/list";
import { Money } from "@/components/money";
import { EmptyState, MissingData, StaleDataBanner } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccountBalances } from "@/features/balances/use-account-balances";
import { envelopesQuery } from "@/features/envelopes/queries";
import type { Currency } from "@/lib/money";
import { dayMonthLabel, monthLabel, monthName, monthOf } from "@/lib/months";
import { cn } from "@/lib/utils";

import { serviceMonthQuery, servicesQuery, type Service, type ServiceCharge } from "./queries";
import {
  chargeState,
  isActive,
  nextChargeMonth,
  paymentPlace,
  serviceTotals,
  type Amounts,
  type ChargeState,
} from "./service-view";

const CURRENCIES: Currency[] = ["USD", "VES"];

// La vista Servicios de Deudas (M18): lo que se va en ellos, los cobros de este mes por
// día, los que se cobran más adelante (los anuales, o los que empiezan después) y los dados
// de baja, plegados.
export function ServicesView({ today }: { today: string }) {
  const month = monthOf(today);
  const services = useQuery(servicesQuery);
  const charges = useQuery(serviceMonthQuery(month));
  const accounts = useAccountBalances();
  const envelopes = useQuery(envelopesQuery);

  if (!services.data || !charges.data) {
    return (
      <MissingData
        queries={[services, charges]}
        errorMessage="No se pudieron cargar los servicios."
        skeleton={
          <List aria-hidden="true">
            <ServiceRowSkeleton />
            <ServiceRowSkeleton />
            <ServiceRowSkeleton />
          </List>
        }
      />
    );
  }

  const byId = new Map(services.data.map((service) => [service.id, service]));
  const accountName = (id: string | null) =>
    accounts.data?.find((row) => row.accountId === id)?.name;
  const envelopeName = (id: string | null) => envelopes.data?.find((row) => row.id === id)?.name;
  const placeOf = (service: Service) => {
    const place = paymentPlace(service);
    return [accountName(place.accountId), envelopeName(place.envelopeId)]
      .filter(Boolean)
      .join(" · ");
  };

  const due = new Set(charges.data.map((charge) => charge.serviceId));
  const otherMonths = services.data.filter(
    (service) => !due.has(service.id) && isActive(service, today),
  );
  const ended = services.data.filter((service) => !isActive(service, today));
  const totals = serviceTotals(services.data, today);

  if (services.data.length === 0) {
    return (
      <EmptyState className="rounded-lg bg-surface-raised">
        Todavía no hay servicios. Agrega los que se cobran solos cada mes.
      </EmptyState>
    );
  }

  return (
    <>
      <StaleDataBanner queries={[services, charges]} />
      <List aria-label="Lo que se va en servicios">
        <ListRow>
          <span className="text-body">Al mes</span>
          <Amounts amounts={totals.monthly} />
        </ListRow>
        <ListRow>
          <span className="text-body">Al año</span>
          <Amounts amounts={totals.yearly} />
        </ListRow>
      </List>

      <section aria-labelledby="month-services-title" className="flex flex-col gap-3">
        <h2 id="month-services-title" className="text-heading">
          {monthLabel(month)}
        </h2>
        {charges.data.length === 0 ? (
          <EmptyState className="rounded-lg bg-surface-raised">
            Ninguno se cobra en {monthName(month)}.
          </EmptyState>
        ) : (
          <List>
            {charges.data.map((charge) => {
              const service = byId.get(charge.serviceId);
              if (!service) return null;
              return (
                <ServiceRow
                  key={charge.serviceId}
                  service={service}
                  charge={charge}
                  state={chargeState(charge, today)}
                  place={placeOf(service)}
                />
              );
            })}
          </List>
        )}
      </section>

      {otherMonths.length > 0 && (
        <section aria-labelledby="other-services-title" className="flex flex-col gap-3">
          <h2 id="other-services-title" className="text-heading">
            Más adelante
          </h2>
          <List>
            {otherMonths.map((service) => {
              const next = nextChargeMonth(service, month);
              return (
                <ServiceLinkRow
                  key={service.id}
                  service={service}
                  caption={next ? `Se cobra en ${monthName(next)}` : placeOf(service)}
                />
              );
            })}
          </List>
        </section>
      )}

      {ended.length > 0 && (
        <Collapsible className="flex flex-col gap-2">
          <CollapsibleTrigger className="group flex min-h-tap w-full items-center justify-between gap-3 rounded-lg bg-surface-raised px-4 text-body text-ink-muted active:bg-surface-sunken">
            <span>Dados de baja · {ended.length}</span>
            <ChevronDown
              aria-hidden="true"
              className="size-4 transition-transform group-data-[state=open]:rotate-180"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <List>
              {ended.map((service) => (
                <ServiceLinkRow
                  key={service.id}
                  service={service}
                  caption={
                    service.endedOn ? `De baja desde el ${dayMonthLabel(service.endedOn)}` : ""
                  }
                  muted
                />
              ))}
            </List>
          </CollapsibleContent>
        </Collapsible>
      )}
    </>
  );
}

// Lo que dice el estado de un cobro, y si es para preocuparse.
function stateText(state: ChargeState, dueOn: string): { text: string; urgent: boolean } {
  switch (state.kind) {
    case "paid":
      return { text: state.on ? `Pagado el ${dayMonthLabel(state.on)}` : "Pagado", urgent: false };
    case "overdue":
      return {
        text: `Se cobraba el ${dayMonthLabel(dueOn)}: hace ${state.days} ${state.days === 1 ? "día" : "días"}`,
        urgent: true,
      };
    case "today":
      return { text: "Se cobra hoy", urgent: true };
    case "soon":
      return {
        text: `Se cobra ${state.days === 1 ? "mañana" : `en ${state.days} días`}, el ${dayMonthLabel(dueOn)}`,
        urgent: false,
      };
    case "later":
      return { text: `Se cobra el ${dayMonthLabel(dueOn)}`, urgent: false };
  }
}

interface ServiceRowProps {
  service: Service;
  charge: ServiceCharge;
  state: ChargeState;
  // «Cuenta · Sobre», donde se paga.
  place: string;
}

// Un cobro del mes: el nombre, cuándo y dónde, el precio y si ya se pagó. Al tocarlo se
// despliega lo que se hace con él.
function ServiceRow({ service, charge, state, place }: ServiceRowProps) {
  const paid = state.kind === "paid";
  const status = stateText(state, charge.dueOn);
  const paidOther = charge.paid && charge.paid.currency !== service.currency ? charge.paid : null;
  return (
    <Collapsible asChild>
      <li>
        <CollapsibleTrigger
          className={cn(
            "group flex min-h-tap w-full items-center justify-between gap-3 px-4 py-3 text-left active:bg-surface-sunken",
            paid && "text-ink-muted",
          )}
        >
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-body">{service.name}</span>
            {paid && <StatusBadge done>Pagado</StatusBadge>}
            <span className={cn("text-caption", status.urgent ? "text-danger" : "text-ink-muted")}>
              {status.text}
            </span>
            {place && <span className="text-caption text-ink-muted">{place}</span>}
            {service.fundedBy && !paid && (
              <span className="text-caption text-ink-muted">Lo pone {service.fundedBy}</span>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-1">
            <span className="flex flex-col items-end">
              <Money
                cents={service.priceCents}
                currency={service.currency}
                className="text-amount"
              />
              {paidOther && (
                <Money
                  cents={paidOther.cents}
                  currency={paidOther.currency}
                  className="text-caption text-ink-muted"
                />
              )}
            </span>
            <ChevronDown
              aria-hidden="true"
              className="size-4 text-ink-muted transition-transform group-data-[state=open]:rotate-180"
            />
          </span>
        </CollapsibleTrigger>
        <CollapsibleContent className="px-4 pb-3">
          <div className="flex flex-col gap-2 rounded-md bg-surface-sunken p-3">
            <Link
              to="/debts/services/$serviceId"
              params={{ serviceId: service.id }}
              className={buttonVariants({ variant: "outline" })}
            >
              Corregir
            </Link>
          </div>
        </CollapsibleContent>
      </li>
    </Collapsible>
  );
}

// Uno que este mes no se cobra, o dado de baja: lleva a corregirlo.
function ServiceLinkRow({
  service,
  caption,
  muted = false,
}: {
  service: Service;
  caption: string;
  muted?: boolean;
}) {
  return (
    <ListRow asChild className={cn(muted && "text-ink-muted")}>
      <Link to="/debts/services/$serviceId" params={{ serviceId: service.id }}>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-body">{service.name}</span>
          {caption && <span className="text-caption text-ink-muted">{caption}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <Money cents={service.priceCents} currency={service.currency} className="text-amount" />
          <ChevronRight aria-hidden="true" className="size-5 text-ink-muted" />
        </span>
      </Link>
    </ListRow>
  );
}

function Amounts({ amounts }: { amounts: Amounts }) {
  const present = CURRENCIES.filter((currency) => amounts[currency] !== undefined);
  if (present.length === 0) return <span className="text-body text-ink-muted">Nada</span>;
  return (
    <span className="flex flex-col items-end">
      {present.map((currency) => (
        <Money
          key={currency}
          cents={amounts[currency] ?? 0}
          currency={currency}
          className="text-amount"
        />
      ))}
    </span>
  );
}

function ServiceRowSkeleton() {
  return (
    <ListRow>
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-1/5" />
    </ListRow>
  );
}
