import { PaymentMark, PaymentMarks } from "glowyx-ui";

export default function PaymentMarkFooter() {
  return (
    <footer className="flex w-full max-w-lg flex-wrap items-center justify-between gap-4 border-border border-t pt-4 text-muted-foreground text-xs">
      <p>Prices include tax. Delivery from €4.</p>
      <PaymentMarks label="Ways to pay" className="gap-3">
        <PaymentMark variant="mono" kind="card" label="Card" />
        <PaymentMark variant="mono" kind="bank" label="Direct debit" />
        <PaymentMark variant="mono" kind="wallet" label="Wallet" />
        <PaymentMark variant="mono" kind="invoice" label="Invoice" />
      </PaymentMarks>
    </footer>
  );
}
