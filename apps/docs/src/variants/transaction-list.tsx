import { TransactionList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type transactionList from "../content/items/transaction-list.ts";

export default function TransactionListVariant({
  variant,
  size,
  groupTotal,
  status,
}: CombinationOf<typeof transactionList>) {
  return (
    <TransactionList
      variant={variant}
      size={size}
      groupTotal={groupTotal}
      currency="EUR"
      locale="en-IE"
      timeZone="Europe/Dublin"
      className="w-80 max-w-full"
      items={[
        {
          id: "b",
          at: "2026-12-21T12:00:00Z",
          amount: "-4.80",
          name: "Corner bakery",
          detail: "Card",
          status,
          balance: "95.20",
        },
        {
          id: "a",
          at: "2026-12-21T09:00:00Z",
          amount: "100.00",
          name: "Ana Silva",
          detail: "Transfer",
          balance: "100.00",
        },
      ]}
    />
  );
}
