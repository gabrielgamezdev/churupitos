import { ArrowLeftRight, Layers } from "lucide-react";

import { EnvelopeChip } from "@/components/envelope-chip";
import { ListRow } from "@/components/list";
import { Money } from "@/components/money";
import type { AccountBalance } from "@/features/balances/use-account-balances";
import type { Envelope } from "@/features/envelopes/queries";
import { dayLabel } from "@/lib/months";
import { cn } from "@/lib/utils";

import { summarizeOperation } from "./operation-summary";
import type { OperationItem } from "./queries";

interface OperationRowProps {
  operation: OperationItem;
  today: string;
  // En una lista ya agrupada por días, el día sobra en cada fila.
  showDay?: boolean;
  accountById: Record<string, Pick<AccountBalance, "name" | "currency">>;
  envelopeById: Record<string, Envelope>;
  onOpen: () => void;
}

// Lo que se mueve sin gastarse: entre sobres, entre cuentas o de una moneda a otra.
const MOVES = new Set(["envelope_transfer", "account_transfer", "exchange"]);

// Una operación: delante, su sobre en un círculo (M17), para leer la lista de un vistazo;
// luego su concepto, sus sobres y su cuenta; a la derecha, cuánto, y debajo qué día y
// quién la registró («por Ana»: hay sobres con nombre de persona).
export function OperationRow({
  operation,
  today,
  showDay = true,
  accountById,
  envelopeById,
  onOpen,
}: OperationRowProps) {
  const { totals, accountIds, envelopeIds } = summarizeOperation(
    operation.entries,
    (accountId) => accountById[accountId]?.currency,
  );
  const envelope = envelopeIds.length === 1 ? envelopeById[envelopeIds[0] ?? ""] : undefined;
  const accountNames = accountIds.map((id) => accountById[id]?.name ?? "Otra cuenta").join(" · ");
  const below = [
    showDay && dayLabel(operation.day, today),
    operation.authorName && `por ${operation.authorName}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <ListRow asChild>
      <button type="button" aria-haspopup="dialog" onClick={onOpen} className="w-full text-left">
        <OperationMark
          emoji={envelope?.emoji ?? null}
          isThirdParty={envelope?.isThirdParty ?? false}
          isMove={MOVES.has(operation.kind)}
          isSplit={!envelope}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-body">{operation.description || "Sin concepto"}</span>
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-caption text-ink-muted">
            {envelope ? (
              // El emoji ya está en el círculo: aquí, solo el nombre.
              <EnvelopeChip
                name={envelope.name}
                isThirdParty={envelope.isThirdParty}
                className="text-caption"
              />
            ) : (
              <span>{envelopeIds.length} sobres</span>
            )}
            <span aria-hidden="true">·</span>
            <span>{accountNames}</span>
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-0.5">
          {totals.map(({ currency, cents, movedCents }) =>
            // Un traspaso no cambia lo que hay en total: se dice cuánto pasó, sin signo.
            cents === 0 ? (
              <Money
                key={currency}
                cents={movedCents}
                currency={currency}
                className="text-amount"
              />
            ) : (
              <Money
                key={currency}
                cents={cents}
                currency={currency}
                kind="movement"
                className="text-amount"
              />
            ),
          )}
          {below && <span className="text-caption text-ink-muted">{below}</span>}
        </span>
      </button>
    </ListRow>
  );
}

// El círculo de delante: el emoji del sobre; flechas en lo que se mueve sin gastarse; capas
// si son varios sobres; «Otro», con su borde punteado. Es adorno: el lector de pantalla
// ya oye el nombre del sobre.
function OperationMark({
  emoji,
  isThirdParty,
  isMove,
  isSplit,
}: {
  emoji: string | null;
  isThirdParty: boolean;
  isMove: boolean;
  isSplit: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full text-base",
        isThirdParty && !isMove
          ? "border border-dashed border-third-party bg-third-party-soft text-third-party"
          : "bg-surface-sunken text-ink-muted",
      )}
    >
      {isMove ? (
        <ArrowLeftRight className="size-5" />
      ) : isSplit ? (
        <Layers className="size-5" />
      ) : emoji ? (
        emoji
      ) : (
        <span className="text-label">{isThirdParty ? "Otro" : "·"}</span>
      )}
    </span>
  );
}
