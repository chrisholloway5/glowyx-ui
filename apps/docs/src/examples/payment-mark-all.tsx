import { PaymentMark, type PaymentMarkProps } from "glowyx-ui";

const ways: { kind: PaymentMarkProps["kind"]; name: string }[] = [
  { kind: "card", name: "Card" },
  { kind: "bank", name: "Direct debit" },
  { kind: "transfer", name: "Bank transfer" },
  { kind: "wallet", name: "Wallet" },
  { kind: "invoice", name: "Invoice" },
  { kind: "later", name: "Pay later" },
  { kind: "cash", name: "Cash" },
  { kind: "gift-card", name: "Gift card" },
  { kind: "coin", name: "Coins" },
];

export default function PaymentMarkAll() {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(9em,1fr))] gap-x-8 gap-y-3 text-sm">
      {ways.map(({ kind, name }) => (
        // The name is written beside it, so the mark needs no label.
        <li key={kind} className="flex items-center gap-2.5">
          <PaymentMark kind={kind} />
          {name}
        </li>
      ))}
    </ul>
  );
}
