import { TransactionList } from "glowyx-ui";

/** As a bank books it: a day, and what was left after each payment. */
const booked = [
  {
    id: "8",
    at: "2026-12-03",
    amount: -85,
    balance: 1204.5,
    name: "TOWN WATER WORKS REF 00412877 DIRECT DEBIT",
  },
  {
    id: "7",
    at: "2026-12-03",
    amount: -210.4,
    balance: 1289.5,
    name: "ROOFER M. OKORO INVOICE 2026-118",
  },
  { id: "6", at: "2026-12-01", amount: 640, balance: 1499.9, name: "MEMBERS' FEES DECEMBER" },
  { id: "5", at: "2026-11-28", amount: -32.1, balance: 859.9, name: "PRINT SHOP 0319" },
  { id: "4", at: "2026-11-02", amount: 610, balance: 892, name: "MEMBERS' FEES NOVEMBER" },
];

export default function TransactionListBalance() {
  return (
    <TransactionList
      label="Statement of the rowing club"
      items={booked}
      group="month"
      groupTotal="balance"
      size="sm"
      currency="GBP"
      locale="en-GB"
      className="max-w-2xl"
    />
  );
}
