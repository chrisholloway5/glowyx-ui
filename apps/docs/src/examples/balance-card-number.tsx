import { BalanceCard, BalanceCardActions, Button } from "glowyx-ui";

export default function BalanceCardNumber() {
  return (
    <BalanceCard
      name="Business"
      kind="Harbour Studio"
      balance="32718.04"
      pending="-1860.00"
      currency="EUR"
      number="IE29AIBK93115212345678"
      fullNumber
      variant="primary"
      size="lg"
      className="w-full max-w-md"
    >
      <BalanceCardActions>
        <Button variant="secondary">Pay a bill</Button>
        <Button variant="secondary">Statements</Button>
      </BalanceCardActions>
    </BalanceCard>
  );
}
