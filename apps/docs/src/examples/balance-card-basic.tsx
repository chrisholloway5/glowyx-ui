import { BalanceCard } from "glowyx-ui";

export default function BalanceCardBasic() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <BalanceCard
        name="Everyday"
        kind="Current account"
        balance="1240.50"
        available="1190.50"
        currency="EUR"
        number="IE29AIBK93115212345678"
        href="#everyday"
      />
      <BalanceCard
        name="House fund"
        kind="Savings, 2.1% a year"
        balance="18400.00"
        currency="EUR"
        number="IE64IRCE92050112341190"
        href="#house-fund"
      />
    </div>
  );
}
