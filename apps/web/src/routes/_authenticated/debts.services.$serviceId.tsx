import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useCanGoBack, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { EmptyState, MissingData } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { servicesQuery, type Service } from "@/features/services/queries";
import { ServiceForm } from "@/features/services/service-form";
import { serviceFormFrom, serviceInputFrom } from "@/features/services/service-form-schema";
import { isActive } from "@/features/services/service-view";
import {
  undoDeletedService,
  undoServiceEnded,
  useDeleteService,
  useSetServiceEnded,
} from "@/features/services/write";
import { dayMonthLabel, today } from "@/lib/months";
import { showToast } from "@/lib/toast";
import { useOnline } from "@/lib/use-online";
import { writeErrorMessage } from "@/lib/write-error";

export const Route = createFileRoute("/_authenticated/debts/services/$serviceId")({
  component: EditServicePage,
});

const HEADER = {
  title: "Corregir servicio",
  back: { to: "/debts", search: { view: "services" } },
  backLabel: "Volver sin guardar",
} as const;

// Corregir un servicio (M18), darlo de baja o reactivarlo, y borrarlo si nunca se pagó.
function EditServicePage() {
  const { serviceId } = Route.useParams();
  const services = useQuery(servicesQuery);
  const service = services.data?.find((row) => row.id === serviceId);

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
  if (!service) {
    return (
      <Screen>
        <ScreenHeader {...HEADER} />
        <EmptyState className="rounded-lg bg-surface-raised">Ese servicio ya no está.</EmptyState>
      </Screen>
    );
  }
  return <EditService service={service} />;
}

function EditService({ service }: { service: Service }) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const [initial] = useState(() => serviceFormFrom(service));
  // Como estaba al abrir: lo que «Deshacer» vuelve a guardar.
  const [previous] = useState(() => serviceInputFrom(service));

  const close = () => {
    if (canGoBack) router.history.back();
    else void router.navigate({ to: "/debts", search: { view: "services" }, replace: true });
  };

  return (
    <Screen>
      <ScreenHeader {...HEADER} />
      <ServiceForm
        id={service.id}
        initial={initial}
        previous={previous}
        onSaved={close}
        extra={<RetireService service={service} onDone={close} />}
      />
    </Screen>
  );
}

// Qué hacer con uno que ya no se usa: darlo de baja desde hoy (lo pagado se sigue viendo),
// reactivarlo, o borrarlo si nunca se pagó (R20).
function RetireService({ service, onDone }: { service: Service; onDone: () => void }) {
  const online = useOnline();
  const setEnded = useSetServiceEnded();
  const remove = useDeleteService();
  const todayDay = today();
  const active = isActive(service, todayDay);
  const disabled = !online || setEnded.isPending || remove.isPending;

  const end = async (ended: string | null) => {
    try {
      await setEnded.mutateAsync({ id: service.id, ended });
      showToast({
        message: ended ? "Servicio dado de baja" : "Servicio reactivado",
        detail: service.name,
        action: { label: "Deshacer", run: undoServiceEnded(service.id, service.endedOn) },
      });
      onDone();
    } catch {
      // `setEnded.error` lo dice debajo.
    }
  };
  const deleteIt = async () => {
    try {
      const snapshot = await remove.mutateAsync(service.id);
      showToast({
        message: "Servicio borrado",
        detail: service.name,
        action: { label: "Deshacer", run: undoDeletedService(snapshot) },
      });
      onDone();
    } catch {
      // `remove.error` lo dice debajo.
    }
  };

  const error = setEnded.error ?? remove.error;
  return (
    <section aria-labelledby="retire-title" className="flex flex-col gap-3">
      <h2 id="retire-title" className="text-heading">
        {active ? "Si ya no se usa" : "Dado de baja"}
      </h2>
      {active ? (
        <>
          <p className="text-body text-ink-muted">
            Desde hoy no se esperan más cobros. Lo pagado se sigue viendo, y se puede reactivar.
          </p>
          <Button variant="outline" disabled={disabled} onClick={() => void end(todayDay)}>
            Dar de baja
          </Button>
        </>
      ) : (
        <>
          <p className="text-body text-ink-muted">
            {service.endedOn ? `Desde el ${dayMonthLabel(service.endedOn)}. ` : ""}Al reactivarlo se
            vuelven a esperar sus cobros.
          </p>
          <Button variant="outline" disabled={disabled} onClick={() => void end(null)}>
            Reactivar
          </Button>
        </>
      )}
      {service.lastPayment === null && (
        <Button variant="ghost" disabled={disabled} onClick={() => void deleteIt()}>
          Borrar el servicio
        </Button>
      )}
      {Boolean(error) && (
        <p role="alert" className="text-body text-destructive">
          No se pudo. {writeErrorMessage(error)}
        </p>
      )}
    </section>
  );
}
