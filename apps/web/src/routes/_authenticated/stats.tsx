import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { EnvelopeChip } from "@/components/envelope-chip";
import { Money } from "@/components/money";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { EmptyState, MissingData } from "@/components/states";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccountBalances } from "@/features/balances/use-account-balances";
import { envelopeBalancesQuery, envelopesQuery, type Envelope } from "@/features/envelopes/queries";
import { GoalProgressView } from "@/features/goals/goal-section";
import { envelopeGoalsQuery } from "@/features/goals/queries";
import { MonthPicker } from "@/features/ledger/month-picker";
import { serviceMonthQuery, servicesQuery } from "@/features/services/queries";
import { BarList } from "@/features/stats/bar-list";
import { YearTrend } from "@/features/stats/year-trend";
import { monthlyStatsQuery, type MonthlyStats } from "@/features/stats/queries";
import {
  cobroRate,
  exchangeGap,
  feesByAccount,
  lendingByEnvelope,
  monthTotals,
  spendingByEnvelope,
  toUsd,
  type Amounts,
  type EnvelopeAmount,
} from "@/features/stats/stats";
import { formatRate, type Currency } from "@/lib/money";
import { addMonths, firstDay, isMonth, monthName, monthOf, today } from "@/lib/months";

export const Route = createFileRoute("/_authenticated/stats")({
  // Una función y no un esquema de zod: lo que no es el componente va en el bundle
  // principal (docs/TRAMPAS.md).
  validateSearch: (search: Record<string, unknown>): { month?: string } => ({
    month: isMonth(search.month) ? search.month : undefined,
  }),
  component: StatsPage,
});

// Cuántos meses atrás se piden las sumas: el año, para la tendencia, y así cambiar de mes
// no vuelve a pedir nada.
const MONTHS_BACK = 12;
const CURRENCIES: Currency[] = ["VES", "USD"];

// Estadísticas (M20): las preguntas de las finanzas del hogar, un mes a la vez, cada una
// con su respuesta en una frase y, si ayuda, una lista con barras.
function StatsPage() {
  const currentMonth = monthOf(today());
  const month = Route.useSearch().month ?? currentMonth;
  const navigate = Route.useNavigate();
  const [since] = useState(() => firstDay(addMonths(currentMonth, -MONTHS_BACK)));
  const stats = useQuery(monthlyStatsQuery(since));
  const envelopes = useQuery(envelopesQuery);
  const header = (
    <ScreenHeader title="Estadísticas" back={{ to: "/" }} backLabel="Volver a Inicio" />
  );

  const picker = (
    <MonthPicker
      month={month}
      isCurrent={month === currentMonth}
      hasPrevious={month > monthOf(since)}
      hasNext={month < currentMonth}
      onChange={(next) =>
        void navigate({
          search: { month: next === currentMonth ? undefined : next },
          replace: true,
        })
      }
    />
  );

  if (!stats.data || !envelopes.data) {
    return (
      <Screen>
        {header}
        {picker}
        <MissingData
          queries={[stats, envelopes]}
          errorMessage="No se pudieron cargar las estadísticas."
          skeleton={<Skeleton aria-label="Cargando" className="h-64 w-full rounded-xl" />}
        />
      </Screen>
    );
  }

  const envelopeById = new Map(envelopes.data.map((envelope) => [envelope.id, envelope]));
  return (
    <Screen>
      {header}
      {picker}
      <Spending stats={stats.data} month={month} envelopeById={envelopeById} />
      <Lending stats={stats.data} month={month} envelopeById={envelopeById} />
      <Fees stats={stats.data} month={month} />
      <Services month={month} />
      <Rates stats={stats.data} month={month} />
      <YearTrend stats={stats.data} month={month} envelopes={envelopes.data} />
      <Goals envelopeById={envelopeById} />
    </Screen>
  );
}

// Una pregunta: su título y su respuesta, en una tarjeta.
function Question({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-heading">
        {title}
      </h2>
      <div className="flex flex-col gap-4 rounded-xl bg-surface-raised p-4 shadow-card">
        {children}
      </div>
    </section>
  );
}

// Lo de cada moneda, «Bs X · $Y», o «nada».
function AmountsText({ amounts }: { amounts: Amounts }) {
  const present = CURRENCIES.filter((currency) => (amounts[currency] ?? 0) !== 0);
  if (present.length === 0) return <>nada</>;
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

function EnvelopeLabel({ envelope }: { envelope: Envelope | undefined }) {
  if (!envelope) return <>Un sobre</>;
  return (
    <EnvelopeChip
      name={envelope.name}
      emoji={envelope.emoji}
      isThirdParty={envelope.isThirdParty}
      className={envelope.isThirdParty ? undefined : "text-ink"}
    />
  );
}

// Las barras de unos sobres, comparadas en dólares, con lo de cada moneda en texto.
function envelopeBars(rows: EnvelopeAmount[], envelopeById: Map<string, Envelope>) {
  const max = rows[0]?.usdCents ?? 0;
  return rows.map((row) => ({
    key: row.envelopeId,
    label: <EnvelopeLabel envelope={envelopeById.get(row.envelopeId)} />,
    value: <AmountsText amounts={row.amounts} />,
    ratio: max > 0 ? row.usdCents / max : 0,
  }));
}

const APPROX =
  "Para comparar, los Bs se pasan a dólares a la tasa de los cobros del mes: es aproximado.";

function Spending({
  stats,
  month,
  envelopeById,
}: {
  stats: MonthlyStats;
  month: string;
  envelopeById: Map<string, Envelope>;
}) {
  // «Otro» es dinero de otros (R11): no es gasto del hogar, y se dice aparte.
  const thirdParty = new Set(
    [...envelopeById.values()].filter((envelope) => envelope.isThirdParty).map((row) => row.id),
  );
  const own = stats.spending.filter((row) => !thirdParty.has(row.envelopeId));
  const others = monthTotals(
    stats.spending.filter((row) => thirdParty.has(row.envelopeId)),
    month,
  );
  const rows = spendingByEnvelope(own, month, stats.rates);
  const totals = monthTotals(own, month);
  const top = rows[0];
  return (
    <Question id="spending-title" title="¿En qué se fue el dinero?">
      {rows.length === 0 ? (
        <EmptyState className="p-0">Sin gastos en {monthName(month)}.</EmptyState>
      ) : (
        <>
          <p className="text-body">
            En {monthName(month)} se gastó <AmountsText amounts={totals} />. Lo que más,{" "}
            <EnvelopeLabel envelope={top && envelopeById.get(top.envelopeId)} />.
          </p>
          <BarList items={envelopeBars(rows, envelopeById)} />
          {Object.keys(others).length > 0 && (
            <p className="text-body text-ink-muted">
              Además, <AmountsText amounts={others} /> de «Otro», que es dinero de otros.
            </p>
          )}
          <p className="text-caption text-ink-muted">{APPROX}</p>
        </>
      )}
    </Question>
  );
}

function Lending({
  stats,
  month,
  envelopeById,
}: {
  stats: MonthlyStats;
  month: string;
  envelopeById: Map<string, Envelope>;
}) {
  const { given, received } = lendingByEnvelope(stats.moves, month, stats.rates);
  const giver = given[0];
  const taker = received[0];
  return (
    <Question id="lending-title" title="¿Qué sobre prestó más?">
      {!giver || !taker ? (
        <EmptyState className="p-0">En {monthName(month)} ningún sobre prestó a otro.</EmptyState>
      ) : (
        <>
          <p className="text-body">
            <EnvelopeLabel envelope={envelopeById.get(giver.envelopeId)} /> dio{" "}
            <AmountsText amounts={giver.amounts} /> a otros sobres, y{" "}
            <EnvelopeLabel envelope={envelopeById.get(taker.envelopeId)} /> fue el que más recibió:{" "}
            <AmountsText amounts={taker.amounts} />.
          </p>
          <div className="flex flex-col gap-2">
            <h3 className="text-label text-ink-muted">Dieron</h3>
            <BarList items={envelopeBars(given, envelopeById)} first={3} />
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-label text-ink-muted">Recibieron</h3>
            <BarList items={envelopeBars(received, envelopeById)} first={3} />
          </div>
        </>
      )}
    </Question>
  );
}

function Fees({ stats, month }: { stats: MonthlyStats; month: string }) {
  const accounts = useAccountBalances();
  const rows = feesByAccount(stats.fees, month);
  const totals = monthTotals(stats.fees, month);
  // Las barras, comparadas en dólares: cada moneda con su escala engañaba.
  const rate = cobroRate(stats.rates, month);
  const usdOf = (row: { cents: number; currency: Currency }) =>
    toUsd(row.cents, row.currency, rate) ?? 0;
  const maxUsd = Math.max(0, ...rows.map(usdOf));
  return (
    <Question id="fees-title" title="¿Cuánto se fue en comisiones?">
      {rows.length === 0 ? (
        <EmptyState className="p-0">Sin comisiones en {monthName(month)}.</EmptyState>
      ) : (
        <>
          <p className="text-body">
            En {monthName(month)}, <AmountsText amounts={totals} /> en comisiones, en{" "}
            {rows.length === 1 ? "una cuenta" : `${rows.length} cuentas`}.
          </p>
          <BarList
            items={rows.map((row) => ({
              key: row.accountId,
              label:
                accounts.data?.find((account) => account.accountId === row.accountId)?.name ??
                "Una cuenta",
              value: <Money cents={row.cents} currency={row.currency} />,
              ratio: maxUsd > 0 ? usdOf(row) / maxUsd : 0,
            }))}
          />
        </>
      )}
    </Question>
  );
}

function Services({ month }: { month: string }) {
  const services = useQuery(servicesQuery);
  const charges = useQuery(serviceMonthQuery(month));
  if (!services.data || !charges.data) return null;
  const paid = charges.data.filter((charge) => charge.paid);
  const totals: Amounts = {};
  for (const charge of paid) {
    if (!charge.paid) continue;
    totals[charge.paid.currency] = (totals[charge.paid.currency] ?? 0) + charge.paid.cents;
  }
  const marked = charges.data.filter((charge) => charge.marked).length;
  return (
    <Question id="services-title" title="¿Cuánto se fue en servicios?">
      {charges.data.length === 0 ? (
        <EmptyState className="p-0">Ningún servicio se cobraba en {monthName(month)}.</EmptyState>
      ) : (
        <p className="text-body">
          De {charges.data.length} servicios que se cobraban en {monthName(month)}, se pagaron{" "}
          {paid.length + marked}
          {paid.length > 0 && (
            <>
              : <AmountsText amounts={totals} /> con su gasto
            </>
          )}
          {marked > 0 && `${paid.length > 0 ? ", y" : ":"} ${marked} por otro medio`}.
        </p>
      )}
    </Question>
  );
}

function Rates({ stats, month }: { stats: MonthlyStats; month: string }) {
  const gap = exchangeGap(stats.rates, month);
  const row = stats.rates.find((candidate) => candidate.month === month);
  return (
    <Question id="rates-title" title="¿A qué tasa se cobró, y a cuál se compraron dólares?">
      {!row || (row.receivedUsdCents === 0 && row.boughtUsdCents === 0) ? (
        <EmptyState className="p-0">
          En {monthName(month)} no hubo cobros en Bs ni compras de dólares.
        </EmptyState>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3">
            <Tile
              label="Los cobros"
              value={
                row.receivedUsdCents > 0
                  ? `Bs ${formatRate(row.receivedVesCents, row.receivedUsdCents)}`
                  : "Sin cobros"
              }
            />
            <Tile
              label="Las compras de dólares"
              value={
                row.boughtUsdCents > 0
                  ? `Bs ${formatRate(row.soldVesCents, row.boughtUsdCents)}`
                  : "Sin compras"
              }
            />
          </dl>
          {gap && (
            <p className="text-body">
              {gap.costUsdCents > 0 ? (
                <>
                  Comprar más caro que la tasa de los cobros costó{" "}
                  <Money cents={gap.costUsdCents} currency="USD" />: con los mismos Bs, a la tasa de
                  los cobros, habrían sido{" "}
                  <Money cents={gap.compra.usdCents + gap.costUsdCents} currency="USD" />.
                </>
              ) : (
                <>
                  Los dólares salieron más baratos que la tasa de los cobros:{" "}
                  <Money cents={-gap.costUsdCents} currency="USD" /> a favor.
                </>
              )}
            </p>
          )}
          <p className="text-caption text-ink-muted">
            Bs por dólar: la tasa es el cociente de lo que pasó.
          </p>
        </>
      )}
    </Question>
  );
}

// Cómo van las metas de ahorro (M20), cada una con lo que lleva su sobre en su moneda.
function Goals({ envelopeById }: { envelopeById: Map<string, Envelope> }) {
  const goals = useQuery(envelopeGoalsQuery);
  const balances = useQuery(envelopeBalancesQuery());
  if (!goals.data || !balances.data || goals.data.length === 0) return null;
  return (
    <Question id="goals-title" title="¿Cómo van las metas?">
      {goals.data.map((goal) => (
        <GoalProgressView
          key={goal.envelopeId}
          goal={goal}
          savedCents={
            balances.data.find(
              (row) => row.envelopeId === goal.envelopeId && row.currency === goal.currency,
            )?.balanceCents ?? 0
          }
          title={
            <h3 className="text-body font-medium">
              <EnvelopeLabel envelope={envelopeById.get(goal.envelopeId)} />
            </h3>
          }
        />
      ))}
    </Question>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg bg-surface-sunken p-3">
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="text-amount">{value}</dd>
    </div>
  );
}
