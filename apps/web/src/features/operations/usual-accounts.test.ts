import { describe, expect, it } from "vitest";

import type { AccountBalance } from "@/features/balances/use-account-balances";

import { usualAccounts } from "./usual-accounts";

const account = (accountId: string): AccountBalance => ({
  accountId,
  name: accountId,
  currency: "VES",
  balanceCents: 0,
  thirdPartyCents: 0,
  archived: false,
});
const accounts = ["a", "b", "c", "d", "e"].map(account);

describe("las cuentas de siempre", () => {
  it("las tres más usadas, sumando todos sus sobres, de la más usada a la menos", () => {
    const usage = [
      { accountId: "c", envelopeId: "x", uses: 4 },
      { accountId: "c", envelopeId: "y", uses: 4 },
      { accountId: "a", envelopeId: "x", uses: 10 },
      { accountId: "e", envelopeId: "x", uses: 1 },
      { accountId: "d", envelopeId: "x", uses: 2 },
    ];
    expect(usualAccounts(accounts, usage).map((row) => row.accountId)).toEqual(["a", "c", "d"]);
  });

  it("sin uso no sale ninguna, y con pocas cuentas la sección sobra", () => {
    expect(usualAccounts(accounts, [])).toEqual([]);
    expect(
      usualAccounts(accounts.slice(0, 4), [{ accountId: "a", envelopeId: "x", uses: 3 }]),
    ).toEqual([]);
  });
});
