import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";

import { ListRow } from "@/components/list";
import { Money } from "@/components/money";
import { StatusBadge } from "@/components/status-badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRate } from "@/lib/money";
import { dayMonthLabel } from "@/lib/months";
import { cn } from "@/lib/utils";

import { incomePendingUsdCents } from "./budget-view";
import type { ExpectedIncome } from "./queries";

interface IncomeRowProps {
  income: ExpectedIncome;
  // En un mes cerrado (R21), uno pendiente no ofrece «Cobrar».
  canReceive?: boolean;
  // La cuenta donde cayó cada cobro.
  accountNameOf: (accountId: string) => string | undefined;
  // Lo que se despliega al tocar un ingreso con cobros: cada uno, con su reparto por sobre.
  // Solo se monta abierto, así que la consulta no sale hasta que se toca.
  detail: React.ReactNode;
}

// Un ingreso esperado, como una fila de «Ingresos esperados» del Excel: lo que se
// espera en dólares y ✅/⏳. Cada cobro dice cuándo, dónde y, en bolívares, a qué tasa
// (R8, la de ese cobro). Uno pendiente ofrece «Cobrar» (M9), en cualquier mes, por si el
// dinero llega antes; también uno a medias, para la parte que falta (M16).
export function IncomeRow({ income, canReceive = true, accountNameOf, detail }: IncomeRowProps) {
  const { receipts } = income;
  const pending = incomePendingUsdCents(income);
  const over = income.receivedUsdCents - income.expectedUsdCents;
  const receive = !income.isReceived && canReceive && (
    <Link
      to="/operations/receive/$incomeId"
      params={{ incomeId: income.id }}
      aria-label={
        receipts.length > 0 ? `Cobrar otra parte de ${income.name}` : `Cobrar ${income.name}`
      }
      className={cn(buttonVariants({ variant: "outline" }), "shrink-0 px-3")}
    >
      Cobrar
    </Link>
  );
  // A medias (M16): lo que llegó y lo que falta. Si se puede cobrar, va abajo, en su propia
  // línea con «Cobrar»: al lado de los cobros apretaría el texto.
  const partial = receipts.length > 0 && pending > 0 && (
    <span className="text-caption text-ink">
      Llegaron <Money cents={income.receivedUsdCents} currency="USD" /> · faltan{" "}
      <Money cents={pending} currency="USD" />
    </span>
  );
  const content = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-body">
          {income.emoji ? `${income.emoji} ${income.name}` : income.name}
        </span>
        {receipts.map((receipt) => (
          <span key={receipt.operationId} className="flex flex-col gap-0.5">
            <span className="text-caption text-ink-muted">
              El {dayMonthLabel(receipt.day)} en {accountNameOf(receipt.accountId) ?? "otra cuenta"}
            </span>
            {receipt.currency === "VES" && (
              <span className="text-caption text-ink-muted">
                <Money cents={receipt.amountCents} currency="VES" /> · tasa{" "}
                <span className="tabular-nums">
                  {formatRate(receipt.amountCents, receipt.usdCents)}
                </span>
              </span>
            )}
          </span>
        ))}
        {!receive && partial}
        {over > 0 && (
          <span className="text-caption text-ink">
            <Money cents={over} currency="USD" /> más de lo esperado
          </span>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <span className="flex flex-col items-end gap-0.5">
          <Money cents={income.expectedUsdCents} currency="USD" className="text-amount" />
          <StatusBadge done={income.isReceived}>
            {income.isReceived ? "Cobrado" : "Pendiente"}
          </StatusBadge>
        </span>
        {receipts.length > 0 && (
          <ChevronDown
            aria-hidden="true"
            className="size-4 text-ink-muted transition-transform group-data-[state=open]:rotate-180"
          />
        )}
      </span>
    </>
  );

  if (receipts.length === 0) {
    return (
      <ListRow className={receive ? "py-2 pr-3" : undefined}>
        {content}
        {receive}
      </ListRow>
    );
  }
  return (
    <Collapsible asChild>
      <li>
        <CollapsibleTrigger className="group flex min-h-tap w-full items-center justify-between gap-3 px-4 py-3 text-left active:bg-surface-sunken">
          {content}
        </CollapsibleTrigger>
        {receive && (
          <div className="-mt-1 flex items-center justify-between gap-3 px-4 pb-3">
            {partial}
            {receive}
          </div>
        )}
        <CollapsibleContent className="px-4 pb-3">{detail}</CollapsibleContent>
      </li>
    </Collapsible>
  );
}

// Mientras carga: el esqueleto de una fila.
export function IncomeRowSkeleton() {
  return (
    <ListRow aria-hidden="true">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-4 w-1/4" />
    </ListRow>
  );
}
