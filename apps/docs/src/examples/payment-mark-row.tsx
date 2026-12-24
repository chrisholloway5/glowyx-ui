import { PaymentMark, PaymentMarks } from "glowyx-ui";

export default function PaymentMarkRow() {
  return (
    <PaymentMarks label="We accept" max={5}>
      <PaymentMark kind="card" label="Credit card" />
      <PaymentMark kind="bank" label="Direct debit" />
      <PaymentMark kind="wallet" label="Phone wallet" />
      <PaymentMark kind="invoice" label="Invoice" />
      <PaymentMark kind="gift-card" label="Gift card" />
      <PaymentMark kind="transfer" label="Bank transfer" />
      <PaymentMark kind="cash" label="Cash on delivery" />
    </PaymentMarks>
  );
}
