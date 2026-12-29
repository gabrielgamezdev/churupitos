import { useState } from "react";

import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import type { Envelope } from "@/features/envelopes/queries";
import type { Currency } from "@/lib/money";
import { monthLabel, monthName } from "@/lib/months";
import { cn } from "@/lib/utils";

import { BarList } from "./bar-list";
import type { MonthlyStats } from "./queries";
import { envelopeTrend, spendingByEnvelope, type Amounts } from "./stats";

const CURRENCIES: Currency[] = ["VES", "USD"];
// La inicial de cada mes, para debajo de las columnas.
const INITIALS = ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

// Cómo va un sobre en el año (M20): doce columnas de un solo color, una por mes, comparadas
// en dólares con la tasa de cada mes. Tocar una dice lo de ese mes; «Ver los meses» lo da en
// una lista, que se lee sin mirar el gráfico.
export function YearTrend({
  stats,
  month,
  envelopes,
}: {
  stats: MonthlyStats;
  month: string;
  envelopes: Envelope[];
}) {
  // Los sobres con algún gasto en el año, sin «Otro» (R11); de partida, el que más gastó
  // el mes que se mira.
  const spent = new Set(stats.spending.map((row) => row.envelopeId));
  const choosable = envelopes.filter(
    (envelope) => spent.has(envelope.id) && !envelope.isThirdParty,
  );
  const topThisMonth = spendingByEnvelope(
    stats.spending.filter((row) => choosable.some((envelope) => envelope.id === row.envelopeId)),
    month,
    stats.rates,
  )[0]?.envelopeId;
  const [chosen, setChosen] = useState<string | null>(null);
  const envelopeId = chosen ?? topThisMonth ?? choosable[0]?.id ?? "";
  const [picked, setPicked] = useState<string | null>(null);
  const [asList, setAsList] = useState(false);

  if (!envelopeId) return null;
  const points = envelopeTrend(stats.spending, stats.rates, envelopeId, month);
  const max = Math.max(...points.map((point) => point.usdCents));
  const withSpending = points.filter((point) => point.usdCents > 0);
  const average =
    withSpending.length > 0
      ? Math.round(points.reduce((sum, point) => sum + point.usdCents, 0) / points.length)
      : 0;
  const highest = points.reduce((best, point) => (point.usdCents > best.usdCents ? point : best));
  const focus = points.find((point) => point.month === (picked ?? month)) ?? points.at(-1);

  return (
    <section aria-labelledby="trend-title" className="flex flex-col gap-3">
      <h2 id="trend-title" className="text-heading">
        ¿Cómo va cada sobre en el año?
      </h2>
      <div className="flex flex-col gap-4 rounded-xl bg-surface-raised p-4 shadow-card">
        <NativeSelect
          aria-label="Sobre"
          value={envelopeId}
          onChange={(event) => {
            setChosen(event.target.value);
            setPicked(null);
          }}
        >
          {choosable.map((envelope) => (
            <option key={envelope.id} value={envelope.id}>
              {envelope.emoji ? `${envelope.emoji} ${envelope.name}` : envelope.name}
            </option>
          ))}
        </NativeSelect>

        <p className="text-body">
          En el año, unos <Money cents={average} currency="USD" /> al mes; el mes que más,{" "}
          {monthName(highest.month)}, con <Money cents={highest.usdCents} currency="USD" />.
        </p>

        {asList ? (
          <BarList
            first={12}
            items={[...points].reverse().map((point) => ({
              key: point.month,
              label: monthLabel(point.month),
              value: <AmountsText amounts={point.amounts} />,
              ratio: max > 0 ? point.usdCents / max : 0,
            }))}
          />
        ) : (
          <div className="flex flex-col gap-2">
            {focus && (
              <p className="text-caption text-ink-muted" aria-live="polite">
                {monthLabel(focus.month)}: <AmountsText amounts={focus.amounts} />
              </p>
            )}
            <div className="flex h-32 items-end gap-0.5">
              {points.map((point) => {
                const selected = point.month === focus?.month;
                return (
                  <button
                    key={point.month}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`${monthLabel(point.month)}: ${point.usdCents > 0 ? "con gasto" : "sin gasto"}`}
                    onClick={() => setPicked(point.month)}
                    // La zona que se toca es la columna entera, no solo la barra.
                    className="flex h-full flex-1 items-end"
                  >
                    <span
                      className={cn(
                        "w-full rounded-t-[4px] transition-colors duration-(--dur-fast) ease-out",
                        selected ? "bg-brand" : "bg-brand/40",
                      )}
                      style={{
                        height: `${max > 0 ? Math.max((point.usdCents / max) * 100, 2) : 2}%`,
                      }}
                    />
                  </button>
                );
              })}
            </div>
            <div aria-hidden="true" className="flex gap-0.5 text-center text-label text-ink-muted">
              {points.map((point) => (
                <span key={point.month} className="flex-1">
                  {INITIALS[Number(point.month.slice(5, 7)) - 1]}
                </span>
              ))}
            </div>
          </div>
        )}
        <Button
          type="button"
          variant="link"
          className="self-start px-0"
          onClick={() => setAsList(!asList)}
        >
          {asList ? "Ver el gráfico" : "Ver los meses"}
        </Button>
        <p className="text-caption text-ink-muted">
          Cada mes, los Bs pasados a dólares a la tasa de sus cobros: es aproximado.
        </p>
      </div>
    </section>
  );
}

function AmountsText({ amounts }: { amounts: Amounts }) {
  const present = CURRENCIES.filter((currency) => (amounts[currency] ?? 0) !== 0);
  if (present.length === 0) return <>sin gasto</>;
  return (
    <>
      {present.map((currency, index) => (
        <span key={currency}>
          {index > 0 && " y "}
          <Money cents={amounts[currency] ?? 0} currency={currency} />
        </span>
      ))}
    </>
  );
}
