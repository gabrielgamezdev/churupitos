import { Link } from "@tanstack/react-router";

import { Button, buttonVariants } from "@/components/ui/button";
import { undoDeletedOperation, useDeleteOperation } from "@/features/operations/save";
import { showToast } from "@/lib/toast";
import { useOnline } from "@/lib/use-online";
import { cn } from "@/lib/utils";
import { writeErrorMessage } from "@/lib/write-error";

import type { Service, ServiceCharge } from "./queries";
import { undoServicePaid, useSetServicePaid } from "./write";

// Lo que se hace con un cobro del mes desde su fila (M18): pagarlo, que registra el gasto
// en el mismo paso (R23); marcarlo pagado sin gasto, si se pagó por otro medio; y corregir
// el servicio. Uno pagado con un gasto se deshace borrando el gasto, como una deuda. Sin
// red, todo se apaga.
export function ServiceActions({ service, charge }: { service: Service; charge: ServiceCharge }) {
  const online = useOnline();
  const setPaid = useSetServicePaid();
  const removePayment = useDeleteOperation();
  const error = setPaid.error ?? removePayment.error;
  const busy = !online || setPaid.isPending || removePayment.isPending;

  const mark = (paid: boolean) =>
    setPaid.mutate(
      { serviceId: service.id, month: charge.month, paid },
      {
        onSuccess: () =>
          showToast({
            message: paid ? "Marcado como pagado" : "Desmarcado",
            detail: service.name,
            action: {
              label: "Deshacer",
              run: undoServicePaid(service.id, charge.month, {
                paid: !paid,
                day: charge.paidOn,
              }),
            },
          }),
      },
    );

  // Borra el gasto: la base devuelve el mes a pendiente, y «Deshacer» lo deja como estaba.
  const undoPayment = (operationId: string) =>
    removePayment.mutate(operationId, {
      onSuccess: (snapshot) =>
        showToast(
          snapshot
            ? {
                message: "Pago deshecho",
                detail: service.name,
                action: { label: "Deshacer", run: undoDeletedOperation(snapshot) },
              }
            : { message: "Ya estaba deshecho" },
        ),
    });

  return (
    <div className="flex flex-col gap-2 rounded-md bg-surface-sunken p-3">
      {Boolean(error) && (
        <p role="alert" className="text-body text-destructive">
          {removePayment.error ? "No se deshizo." : "No se guardó."} {writeErrorMessage(error)}
        </p>
      )}
      {charge.operationId ? (
        <Button
          variant="outline"
          disabled={busy}
          pending={removePayment.isPending}
          onClick={() => charge.operationId && undoPayment(charge.operationId)}
        >
          Deshacer el pago
        </Button>
      ) : charge.marked ? (
        <Button variant="outline" disabled={busy} onClick={() => mark(false)}>
          Desmarcar
        </Button>
      ) : (
        <>
          <Link
            to="/operations/pay-service/$serviceId"
            params={{ serviceId: service.id }}
            search={{ month: charge.month }}
            disabled={!online}
            className={cn(buttonVariants(), !online && "opacity-50")}
          >
            Pagar
          </Link>
          <Button variant="outline" disabled={busy} onClick={() => mark(true)}>
            Ya está pagado
          </Button>
        </>
      )}
      <Link
        to="/debts/services/$serviceId"
        params={{ serviceId: service.id }}
        className={buttonVariants({ variant: "ghost" })}
      >
        Corregir el servicio
      </Link>
    </div>
  );
}
