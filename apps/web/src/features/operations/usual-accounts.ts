import type { AccountBalance } from "@/features/balances/use-account-balances";
import type { EnvelopeUsage } from "@/features/envelopes/queries";

// Cuántas salen en «Las de siempre», y desde cuántas cuentas para elegir tiene sentido: con
// pocas, se ven todas de un vistazo y la sección sobraría.
export const MAX_USUAL_ACCOUNTS = 3;
const MIN_ACCOUNTS_FOR_USUAL = 5;

// Las cuentas que más se usaron (por asientos, en los días que trae `usage`), de la más
// usada a la menos, hasta tres. Las que no se usaron no salen.
export function usualAccounts(accounts: AccountBalance[], usage: EnvelopeUsage[]) {
  if (accounts.length < MIN_ACCOUNTS_FOR_USUAL) return [];
  const uses = new Map<string, number>();
  for (const row of usage) uses.set(row.accountId, (uses.get(row.accountId) ?? 0) + row.uses);
  return accounts
    .filter((account) => (uses.get(account.accountId) ?? 0) > 0)
    .sort((a, b) => (uses.get(b.accountId) ?? 0) - (uses.get(a.accountId) ?? 0))
    .slice(0, MAX_USUAL_ACCOUNTS);
}
