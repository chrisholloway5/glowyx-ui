import { BalanceCard } from "glowyx-ui";

const now = "2026-12-26T09:30:00Z";

export default function BalanceCardOverdrawn() {
  return (
    <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-3">
      <BalanceCard
        size="sm"
        name="Everyday"
        balance="-84.20"
        available="415.80"
        currency="GBP"
        number="40-11-60 71884420"
      />
      <BalanceCard
        size="sm"
        name="Joint account"
        balance="962.15"
        currency="GBP"
        number="40-11-60 23341907"
        updatedAt="2026-12-22T18:00:00Z"
        now={now}
      />
      <BalanceCard
        size="sm"
        name="Card from another bank"
        balance={null}
        currency="GBP"
        number="5520"
      />
    </div>
  );
}
