import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useCanGoBack, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { EmptyState, MissingData } from "@/components/states";
import { Skeleton } from "@/components/ui/skeleton";
import { OperationForm } from "@/features/operations/operation-form";
import { emptyOperationForm } from "@/features/operations/operation-form-schema";
import { servicesQuery, type Service } from "@/features/services/queries";
import { paymentPlace } from "@/features/services/service-view";
import { isMonth, monthName, monthOf, today } from "@/lib/months";

export const Route = createFileRoute("/_authenticated/operations/pay-service/$serviceId")({
  // Una función y no un esquema de zod: lo que no es el componente va en el bundle
  // principal (docs/TRAMPAS.md).
  validateSearch: (search: Record<string, unknown>): { month?: string } => ({
    month: isMonth(search.month) ? search.month : undefined,
  }),
  component: PayServicePage,
});

const HEADER = {
  title: "Pagar servicio",
  back: { to: "/debts", search: { view: "services" } },
  backLabel: "Volver sin guardar",
} as const;

// Pagar un mes de un servicio (M18, R23): un gasto, con el servicio arriba, que al guardar
// deja ese mes pagado en el mismo paso. Vuelve a Servicios, que ya lo enseña pagado.
function PayServicePage() {
  const { serviceId } = Route.useParams();
  const month = Route.useSearch().month ?? monthOf(today());
  const services = useQuery(servicesQuery);
  if (!services.data) {
    return (
      <Screen>
        <ScreenHeader {...HEADER} />
        <MissingData
          queries={[services]}
          errorMessage="No se pudo cargar el servicio."
          skeleton={<Skeleton aria-label="Cargando" className="h-64 w-full" />}
        />
      </Screen>
    );
  }
  const service = services.data.find((candidate) => candidate.id === serviceId);
  if (!service) {
    return (
      <Screen>
        <ScreenHeader {...HEADER} />
        <EmptyState className="rounded-lg bg-surface-raised">Ese servicio ya no existe.</EmptyState>
      </Screen>
    );
  }
  return <PayService service={service} month={month} />;
}

function PayService({ service, month }: { service: Service; month: string }) {
  const { session } = Route.useRouteContext();
  const router = useRouter();
  const canGoBack = useCanGoBack();
  // Una vez al abrir: guardar dos veces lo mismo no duplica (ADR 0008).
  const [operationId] = useState(() => crypto.randomUUID());
  // Donde se pagó la última vez, o el sitio de partida; se cambia en el formulario.
  const [initial] = useState(() => {
    const place = paymentPlace(service);
    return emptyOperationForm(today(), place.accountId ?? "", place.envelopeId ?? "", {
      kind: "expense",
      description: service.name,
    });
  });
  const close = () => {
    if (canGoBack) router.history.back();
    else void router.navigate({ to: "/debts", search: { view: "services" }, replace: true });
  };
  return (
    // Sin el hueco de la barra: abajo va «Pagar», fijo.
    <Screen className="pb-0">
      <ScreenHeader {...HEADER} />
      <OperationForm
        operationId={operationId}
        initial={initial}
        paying={{
          kind: "service",
          id: service.id,
          month,
          // El mes que se paga, junto al nombre: «Internet · diciembre».
          description: `${service.name} · ${monthName(month)}`,
          amountCents: service.priceCents,
          currency: service.currency,
          lastPaid: service.lastPayment
            ? { cents: service.lastPayment.cents, currency: service.lastPayment.currency }
            : null,
        }}
        rememberFor={session.user.id}
        onSaved={close}
      />
    </Screen>
  );
}
