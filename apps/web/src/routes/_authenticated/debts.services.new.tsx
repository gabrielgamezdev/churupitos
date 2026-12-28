import { createFileRoute, useCanGoBack, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { ServiceForm } from "@/features/services/service-form";
import { emptyServiceForm } from "@/features/services/service-form-schema";
import { today } from "@/lib/months";

export const Route = createFileRoute("/_authenticated/debts/services/new")({
  component: NewServicePage,
});

// Agregar un servicio (M18). Al guardar vuelve a Servicios.
function NewServicePage() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  // Una sola vez al abrir: guardar dos veces no duplica.
  const [id] = useState(() => crypto.randomUUID());
  const [initial] = useState(() => emptyServiceForm(today()));

  const close = () => {
    if (canGoBack) router.history.back();
    else void router.navigate({ to: "/debts", search: { view: "services" }, replace: true });
  };

  return (
    <Screen>
      <ScreenHeader
        title="Agregar servicio"
        back={{ to: "/debts", search: { view: "services" } }}
        backLabel="Volver sin guardar"
      />
      <ServiceForm id={id} initial={initial} onSaved={close} />
    </Screen>
  );
}
