import { ChevronRight } from "lucide-react";

import { Money } from "@/components/money";
import { Skeleton } from "@/components/ui/skeleton";
import { CURRENCY_NAMES, type Currency } from "@/lib/money";
import { useReveal } from "@/lib/reveal";
import { cn } from "@/lib/utils";
import { amountTransitionName } from "@/lib/screen-transition";

import { currencyDetails } from "./currency-summary";

interface CurrencyCardProps {
  currency: Currency;
  // Lo del hogar, sin «Otro» (R11): la cifra grande.
  ownCents: number;
  totalCents: number;
  thirdPartyCents: number;
  accountCount: number;
  // Si lleva a otra pantalla: la flecha lo dice.
  tappable?: boolean;
  // Lo que ya tiene destino este mes en esta moneda (M20): servicios y cuotas por pagar. Se
  // dice debajo, sin restarlo del total.
  committedCents?: number;
  className?: string;
}

// Una moneda en el inicio. Cada moneda va por su lado (R1): nunca se suman. Se reconoce
// por su marca redonda (Bs en azul, $ en violeta), nunca por el color de la cifra.
export function CurrencyCard({
  currency,
  ownCents,
  totalCents,
  thirdPartyCents,
  accountCount,
  tappable = false,
  committedCents,
  className,
}: CurrencyCardProps) {
  // Si llega en lugar de su esqueleto, se aclara (M17).
  const reveal = useReveal();
  return (
    <article
      aria-label={CURRENCY_NAMES[currency]}
      className={cn(
        "flex flex-col gap-3 rounded-xl bg-surface-raised p-4 shadow-card",
        reveal,
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full text-label",
            currency === "VES" ? "bg-ves-soft text-ves" : "bg-usd-soft text-usd",
          )}
        >
          {currency === "VES" ? "Bs" : "$"}
        </span>
        <h2 className="min-w-0 flex-1 text-heading">{CURRENCY_NAMES[currency]}</h2>
        {tappable && (
          <ChevronRight
            aria-hidden="true"
            className="size-5 text-ink-muted transition-transform duration-(--dur-base) ease-out group-hover/card:translate-x-0.5"
          />
        )}
      </div>
      <div className="flex flex-col gap-0.5">
        <Money
          cents={ownCents}
          currency={currency}
          className="self-start text-display-amount"
          // Al tocar la tarjeta, la cifra viaja a la cabecera de su moneda (M17). Mide lo que
          // su texto: así solo cambia de sitio, sin estirarse.
          style={tappable ? { viewTransitionName: amountTransitionName(currency) } : undefined}
        />
        <p className="text-caption text-ink-muted">
          {currencyDetails(currency, totalCents, thirdPartyCents, accountCount)}
        </p>
        {committedCents !== undefined && committedCents > 0 && (
          <p className="text-caption text-ink-muted">
            Por pagar este mes: <Money cents={committedCents} currency={currency} />
          </p>
        )}
      </div>
    </article>
  );
}

// Mientras carga: el esqueleto de una tarjeta.
export function CurrencyCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-3 rounded-xl bg-surface-raised p-4 shadow-card"
    >
      <div className="flex items-center gap-3">
        <Skeleton className="size-9 rounded-full" />
        <Skeleton className="h-5 w-24" />
      </div>
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-4 w-40" />
    </div>
  );
}
