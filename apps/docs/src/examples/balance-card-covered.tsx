import { BalanceCard, BalanceCardActions, Button, Sparkline } from "glowyx-ui";

const spring = [820, 1460, 1310, 990, 1720, 1540, 1240];
const summer = [2100, 2100, 2350, 2350, 2600, 2600, 2850];

export default function BalanceCardCovered() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <BalanceCard
        name="Everyday"
        balance="1240.50"
        figures={[{ label: "This month", amount: "-300.00", signed: true }]}
        currency="EUR"
        storageKey="example-balances"
        chart={
          <Sparkline data={spring} label="The last seven weeks" size="lg" className="w-full" />
        }
      >
        <BalanceCardActions>
          <Button size="sm">Send</Button>
          <Button size="sm" variant="outline">
            Request
          </Button>
        </BalanceCardActions>
      </BalanceCard>
      <BalanceCard
        name="Holidays"
        balance="2850.00"
        figures={[{ label: "This month", amount: "250.00", signed: true }]}
        currency="EUR"
        storageKey="example-balances"
        chart={
          <Sparkline data={summer} label="The last seven weeks" size="lg" className="w-full" />
        }
      >
        <BalanceCardActions>
          <Button size="sm">Pay in</Button>
        </BalanceCardActions>
      </BalanceCard>
    </div>
  );
}
