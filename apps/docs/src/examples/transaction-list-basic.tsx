import { TransactionList } from "glowyx-ui";

const payments = [
  {
    id: "p9",
    at: "2026-12-23T17:42:00Z",
    amount: "-4.80",
    name: "Corner bakery",
    detail: "Card payment",
    status: "pending",
  },
  {
    id: "p8",
    at: "2026-12-23T11:05:00Z",
    amount: "-62.35",
    name: "Marlow grocers",
    detail: "Card payment",
  },
  {
    id: "p7",
    at: "2026-12-23T08:00:00Z",
    amount: "2480.00",
    name: "Quarry Lane Studio",
    detail: "Salary for December",
  },
  {
    id: "p6",
    at: "2026-12-22T21:14:00Z",
    amount: "-18.00",
    name: "Lantern cinema",
    detail: "Card payment",
    status: "declined",
  },
  {
    id: "p5",
    at: "2026-12-22T21:16:00Z",
    amount: "-18.00",
    name: "Lantern cinema",
    detail: "Phone payment",
  },
  {
    id: "p4",
    at: "2026-12-22T09:30:00Z",
    amount: "39.90",
    name: "Harbour Books",
    detail: "Refund for 14 December",
    status: "returned",
  },
  {
    id: "p3",
    at: "2026-12-21T07:00:00Z",
    amount: "-720.00",
    name: "Ines Duarte",
    detail: "Standing order, rent",
  },
] as const;

export default function TransactionListBasic() {
  return (
    <TransactionList
      items={payments}
      currency="EUR"
      locale="en-IE"
      timeZone="Europe/Dublin"
      groupTotal="sum"
      className="max-w-xl"
    />
  );
}
