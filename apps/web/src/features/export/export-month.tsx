import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { accountBalancesQuery } from "@/features/balances/use-account-balances";
import { envelopesQuery } from "@/features/envelopes/queries";
import { monthOperationsQuery } from "@/features/ledger/queries";
import { isMonth, monthName, monthOf, today } from "@/lib/months";
import { showToast } from "@/lib/toast";
import { writeErrorMessage } from "@/lib/write-error";

import { operationsCsv } from "./csv";

// «Tus datos» en Ajustes (M19): un mes de movimientos en CSV, para abrirlo en una hoja de
// cálculo. Se arma en el teléfono con lo que ya lee la app, y se descarga ahí mismo.
export function ExportMonth() {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(() => monthOf(today()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      const [operations, accounts, envelopes] = await Promise.all([
        queryClient.fetchQuery(monthOperationsQuery(month)),
        queryClient.fetchQuery(accountBalancesQuery),
        queryClient.fetchQuery(envelopesQuery),
      ]);
      const csv = operationsCsv(
        operations,
        (id) => accounts.find((row) => row.accountId === id),
        (id) => envelopes.find((row) => row.id === id)?.name,
      );
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `churupitos-${month}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      showToast({
        message: "Descargado",
        detail: `${operations.length} movimientos de ${monthName(month)}`,
      });
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="export-title" className="flex flex-col gap-3">
      <h2 id="export-title" className="text-heading">
        Tus datos
      </h2>
      <p className="text-body text-ink-muted">
        Un mes de movimientos en CSV, para abrirlo en una hoja de cálculo.
      </p>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <Input
          type="month"
          aria-label="Mes que se descarga"
          value={month}
          onChange={(event) => setMonth(event.target.value)}
        />
        <Button
          variant="outline"
          pending={busy}
          disabled={busy || !isMonth(month)}
          onClick={() => void download()}
        >
          Descargar
        </Button>
      </div>
      {Boolean(error) && (
        <p role="alert" className="text-body text-destructive">
          No se pudo. {writeErrorMessage(error)}
        </p>
      )}
    </section>
  );
}
