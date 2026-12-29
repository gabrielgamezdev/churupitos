import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { EnvelopeChip } from "@/components/envelope-chip";
import { List, ListRow } from "@/components/list";
import { Money } from "@/components/money";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  allCellsQuery,
  overdrawnCellsQuery,
  type OverdrawnCell,
} from "@/features/accounts/queries";
import { useAccountBalances, type AccountBalance } from "@/features/balances/use-account-balances";
import { budgetChecksQuery, expectedIncomesQuery } from "@/features/budget/queries";
import { dueLabel } from "@/features/debts/debt-view";
import { debtsQuery, type Debt } from "@/features/debts/queries";
import { envelopesQuery, type Envelope } from "@/features/envelopes/queries";
import { lastBackupQuery, useCloseMonth, useMonthLocks } from "@/features/months/queries";
import { CoverLink } from "@/features/operations/cover-link";
import { serviceMonthQuery, servicesQuery } from "@/features/services/queries";
import { serviceAlerts, type DueCharge, type ShortCell } from "@/features/services/service-alerts";
import { chargeStateText } from "@/features/services/service-view";
import { dayMonthLabel, monthLabel, monthName, monthOf, today } from "@/lib/months";
import { cn } from "@/lib/utils";

import { attention, backupDue, incomesToReceive, monthToPrepare } from "./attention";

// Cuántos de cada cosa se ven; el resto, en su pantalla.
const MAX_ROWS = 5;

// «Para revisar» en Inicio (M7). Es un bloque más, no un aviso: mientras carga o si no
// carga, no se ve, y sin nada que revisar, tampoco. Los ingresos por cobrar, si tardan o
// fallan, solo faltan ellos.
export function AttentionBlock() {
  const cells = useQuery(overdrawnCellsQuery);
  const incomes = useQuery(expectedIncomesQuery(monthOf(today())));
  const checks = useQuery(budgetChecksQuery);
  const debts = useQuery(debtsQuery);
  const accounts = useAccountBalances();
  const envelopes = useQuery(envelopesQuery);
  const locks = useMonthLocks();
  const closeMonth = useCloseMonth();
  const lastBackup = useQuery(lastBackupQuery);
  // Los servicios del mes (M18): si alguno no tiene con qué cobrarse, o se cobra ya.
  const services = useQuery(servicesQuery);
  const serviceMonth = useQuery(serviceMonthQuery(monthOf(today())));
  const allCells = useQuery(allCellsQuery);
  const accountById = useMemo(
    () => Object.fromEntries((accounts.data ?? []).map((row) => [row.accountId, row])),
    [accounts.data],
  );
  const envelopeById = useMemo(
    () => Object.fromEntries((envelopes.data ?? []).map((envelope) => [envelope.id, envelope])),
    [envelopes.data],
  );

  if (!cells.data || !debts.data || !accounts.data || !envelopes.data) return null;
  const todayDay = today();
  const { overdrafts, dueSoon } = attention(cells.data, debts.data, todayDay);
  // Si tardan o fallan, solo faltan ellos.
  const servicesAttention =
    services.data && serviceMonth.data && allCells.data
      ? serviceAlerts(
          services.data,
          serviceMonth.data,
          allCells.data,
          Object.fromEntries(accounts.data.map((row) => [row.accountId, row.currency])),
          todayDay,
        )
      : { short: [], due: [] };
  return (
    <AttentionList
      overdrafts={overdrafts}
      dueSoon={dueSoon}
      shortServiceCells={servicesAttention.short}
      dueServices={servicesAttention.due}
      toReceive={incomes.data ? incomesToReceive(incomes.data) : null}
      toPrepare={checks.data ? monthToPrepare(checks.data.at(-1)?.month, todayDay) : null}
      openedMonths={locks.openedMonths}
      backup={
        lastBackup.isSuccess ? backupDue(lastBackup.data, todayDay, locks.afterCutover) : null
      }
      onCloseMonth={(month) => closeMonth.mutate(month)}
      today={todayDay}
      accountById={accountById}
      envelopeById={envelopeById}
    />
  );
}

interface AttentionListProps {
  overdrafts: OverdrawnCell[];
  dueSoon: Debt[];
  // Los servicios del mes (M18): las celdas que no alcanzan para lo suyo y los que se cobran
  // ya. Sin ellos (la galería), nada.
  shortServiceCells?: ShortCell[];
  dueServices?: DueCharge[];
  // Los ingresos del mes sin cobrar: una línea que lleva a Presupuesto.
  toReceive: { count: number; usdCents: number } | null;
  // El mes siguiente, si ya toca prepararlo y no está: lleva a Planear.
  toPrepare: string | null;
  // Los meses cerrados que alguien abrió a propósito (R21): se recuerdan para cerrarlos.
  openedMonths: string[];
  onCloseMonth: (month: string) => void;
  // Desde el corte, si toca copiar la base: hace cuántos días fue la última, o null si nunca.
  backup: { daysAgo: number | null } | null;
  today: string;
  accountById: Record<string, Pick<AccountBalance, "name">>;
  envelopeById: Record<string, Envelope>;
}

// Lo que pide atención, sin tono de alarma: cada sobre en descubierto con su cuenta, que
// lleva al sobre, cada cuota que vence pronto o venció, que lleva a Deudas, y lo que falta
// por cobrar del mes, que lleva a Presupuesto, y el mes siguiente sin preparar, que lleva
// a Planear.
export function AttentionList({
  overdrafts,
  dueSoon,
  shortServiceCells = [],
  dueServices = [],
  toReceive,
  toPrepare,
  openedMonths,
  onCloseMonth,
  backup,
  today,
  accountById,
  envelopeById,
}: AttentionListProps) {
  if (
    overdrafts.length === 0 &&
    dueSoon.length === 0 &&
    shortServiceCells.length === 0 &&
    dueServices.length === 0 &&
    !toReceive &&
    !toPrepare &&
    openedMonths.length === 0 &&
    !backup
  ) {
    return null;
  }
  return (
    <section
      aria-labelledby="attention-title"
      data-tour="attention"
      className="flex flex-col gap-3"
    >
      <h2 id="attention-title" className="text-heading">
        Para revisar
      </h2>
      <List>
        {overdrafts.slice(0, MAX_ROWS).map((cell) => {
          const envelope = envelopeById[cell.envelopeId];
          return (
            <ListRow key={`${cell.accountId}-${cell.envelopeId}`} className="gap-2 py-0 pr-3">
              <Link
                to="/envelopes/$envelopeId"
                params={{ envelopeId: cell.envelopeId }}
                className="flex min-h-tap min-w-0 flex-1 items-center justify-between gap-3 py-3"
              >
                <span className="flex min-w-0 flex-col items-start gap-0.5">
                  {envelope && (
                    <EnvelopeChip
                      name={envelope.name}
                      emoji={envelope.emoji}
                      isThirdParty={envelope.isThirdParty}
                      className={cn("text-body", !envelope.isThirdParty && "text-ink")}
                    />
                  )}
                  <span className="text-caption text-ink-muted">
                    en {accountById[cell.accountId]?.name ?? "otra cuenta"}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-0.5">
                  <Money
                    cents={cell.balanceCents}
                    currency={cell.currency}
                    className="text-amount"
                  />
                  <Badge variant="overdrawn">Descubierto</Badge>
                </span>
              </Link>
              <CoverLink
                accountId={cell.accountId}
                envelopeId={cell.envelopeId}
                shortfallCents={-cell.balanceCents}
                label={`Cubrir ${envelope?.name ?? "el sobre"} en ${accountById[cell.accountId]?.name ?? "su cuenta"}`}
              />
            </ListRow>
          );
        })}
        {overdrafts.length > MAX_ROWS && (
          <MoreRow to="/envelopes">
            Y {overdrafts.length - MAX_ROWS} sobres más en descubierto
          </MoreRow>
        )}
        {dueSoon.slice(0, MAX_ROWS).map((debt) => {
          const due = debt.dueOn ? dueLabel(debt.dueOn, today) : null;
          return (
            <ListRow key={debt.id} asChild>
              <Link to="/debts">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-body">{debt.description}</span>
                  {due && (
                    <span
                      className={cn("text-caption", due.overdue ? "text-danger" : "text-ink-muted")}
                    >
                      Por pagar · {due.text}
                    </span>
                  )}
                </span>
                <Money cents={debt.amountCents} currency={debt.currency} className="text-amount" />
              </Link>
            </ListRow>
          );
        })}
        {dueSoon.length > MAX_ROWS && (
          <MoreRow to="/debts">Y {dueSoon.length - MAX_ROWS} cuotas más que vencen pronto</MoreRow>
        )}
        {shortServiceCells.slice(0, MAX_ROWS).map((cell) => (
          <ShortServiceRow
            key={`${cell.accountId}-${cell.envelopeId}`}
            cell={cell}
            accountName={accountById[cell.accountId]?.name ?? "su cuenta"}
            envelopeName={envelopeById[cell.envelopeId]?.name ?? "su sobre"}
          />
        ))}
        {dueServices.slice(0, MAX_ROWS).map(({ service, charge, state }) => {
          const status = chargeStateText(state, charge.dueOn);
          return (
            <ListRow key={service.id} asChild>
              <Link to="/debts" search={{ view: "services" }}>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-body">{service.name}</span>
                  <span
                    className={cn("text-caption", status.urgent ? "text-danger" : "text-ink-muted")}
                  >
                    Servicio · {status.text}
                  </span>
                </span>
                <Money
                  cents={service.priceCents}
                  currency={service.currency}
                  className="text-amount"
                />
              </Link>
            </ListRow>
          );
        })}
        {toReceive && (
          <ListRow asChild>
            <Link to="/budget">
              <span className="text-body">
                {toReceive.count === 1
                  ? "1 ingreso por cobrar este mes"
                  : `${toReceive.count} ingresos por cobrar este mes`}
              </span>
              <Money cents={toReceive.usdCents} currency="USD" className="text-amount" />
            </Link>
          </ListRow>
        )}
        {toPrepare && (
          <ListRow asChild>
            <Link to="/budget/$month/plan" params={{ month: toPrepare }}>
              <span className="text-body">{monthLabel(toPrepare)} sin preparar</span>
              <span className="shrink-0 text-body text-brand">Preparar</span>
            </Link>
          </ListRow>
        )}
        {openedMonths.map((month) => (
          <ListRow key={month} className="py-2 pr-3">
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-body">{monthLabel(month)} está abierto</span>
              <span className="text-caption text-ink-muted">Se cierra solo al terminar el día</span>
            </span>
            <Button
              type="button"
              variant="outline"
              aria-label={`Cerrar ${monthName(month)}`}
              onClick={() => onCloseMonth(month)}
            >
              Cerrar
            </Button>
          </ListRow>
        ))}
        {backup && (
          // Se hace desde la computadora (npm run backup): aquí solo se recuerda.
          <ListRow className="flex-col items-start justify-center gap-0.5">
            <span className="text-body">Toca copiar la base</span>
            <span className="text-caption text-ink-muted">
              {backup.daysAgo === null
                ? "Todavía no hay ninguna copia"
                : `La última fue hace ${backup.daysAgo} días`}{" "}
              · se hace desde la computadora
            </span>
          </ListRow>
        )}
      </List>
    </section>
  );
}

function MoreRow({ to, children }: { to: "/envelopes" | "/debts"; children: React.ReactNode }) {
  return (
    <ListRow asChild>
      <Link to={to} className="text-body text-brand">
        {children}
      </Link>
    </ListRow>
  );
}

// Una celda que no alcanza para los servicios que se le cobran este mes: cuánto falta y
// para qué, con «Cubrir», que lleva a Mover con lo que falta. Si todo lo pone otra persona,
// es para pedírselo: el dinero llega de fuera, no se mueve.
function ShortServiceRow({
  cell,
  accountName,
  envelopeName,
}: {
  cell: ShortCell;
  accountName: string;
  envelopeName: string;
}) {
  const names = cell.services.map((service) => service.name).join(", ");
  const firstDue = cell.services.map((service) => service.dueOn).sort()[0];
  const when = firstDue ? ` · se cobra el ${dayMonthLabel(firstDue)}` : "";
  return (
    <ListRow className="gap-2 py-0 pr-3">
      <Link
        to="/debts"
        search={{ view: "services" }}
        className="flex min-h-tap min-w-0 flex-1 items-center justify-between gap-3 py-3"
      >
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-body">
            {cell.askFrom ? `Pídele a ${cell.askFrom} lo de ${names}` : `Falta para ${names}`}
          </span>
          <span className="text-caption text-ink-muted">
            {envelopeName} en {accountName}
            {when}
          </span>
        </span>
        <Money
          cents={cell.missingCents}
          currency={cell.currency}
          className="shrink-0 text-amount"
        />
      </Link>
      {!cell.askFrom && (
        <CoverLink
          accountId={cell.accountId}
          envelopeId={cell.envelopeId}
          shortfallCents={cell.missingCents}
          label={`Cubrir ${envelopeName} en ${accountName}`}
        />
      )}
    </ListRow>
  );
}
