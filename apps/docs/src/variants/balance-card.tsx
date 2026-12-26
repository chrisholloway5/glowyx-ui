import { BalanceCard } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type balanceCard from "../content/items/balance-card.ts";

const now = "2026-12-26T09:30:00Z";

export default function BalanceCardVariant({
  variant,
  size,
  state,
}: CombinationOf<typeof balanceCard>) {
  return (
    <BalanceCard
      variant={variant}
      size={size}
      name="Everyday"
      kind="Current account"
      balance={state === "overdrawn" ? "-84.20" : "1240.50"}
      available={state === "overdrawn" ? "415.80" : "1190.50"}
      currency="EUR"
      number="IE29AIBK93115212345678"
      defaultCovered={state === "covered"}
      updatedAt="2026-12-22T18:00:00Z"
      staleAfter={state === "out of date" ? undefined : Number.POSITIVE_INFINITY}
      now={now}
      className="w-80 max-w-full"
    />
  );
}
