import { type TransactionItem, TransactionList } from "glowyx-ui";
import { type ReactNode, useState } from "react";

function Page({ children, width }: { children: ReactNode; width?: number | undefined }) {
  return <div style={{ fontFamily: "Arial", padding: 16, maxWidth: width }}>{children}</div>;
}

const long = "DONAUDAMPFSCHIFFFAHRTSGESELLSCHAFTSKAPITAENSWITWENRENTENAMT 00412877";
const items: TransactionItem[] = [
  {
    id: "bakery",
    at: "2026-12-23T17:42:00Z",
    amount: "-4.80",
    name: "Corner bakery",
    detail: "Card payment",
    status: "pending",
  },
  { id: "long", at: "2026-12-23T11:05:00Z", amount: "-1234567890.12", name: long, detail: long },
  {
    id: "far",
    at: "2026-12-22T11:05:00Z",
    amount: "98765432109876.54",
    name: "Quarry Lane Studio",
    original: { amount: "1234567890123456", currency: "IDR" },
  },
];

function Pressed() {
  const [said, setSaid] = useState("");
  return (
    <Page width={560}>
      <TransactionList
        items={items}
        currency="EUR"
        locale="en-IE"
        timeZone="Europe/Dublin"
        groupTotal="sum"
        onItemClick={({ id }) => setSaid(id)}
      />
      <output data-testid="said">{said}</output>
    </Page>
  );
}

export { Pressed };

export const Read = () => (
  <Page>
    <TransactionList
      items={items}
      currency="EUR"
      locale="en-IE"
      timeZone="Europe/Dublin"
      groupTotal="sum"
      variant="card"
    />
  </Page>
);

export const FromRightToLeft = () => (
  <div dir="rtl">
    <Read />
  </div>
);

const HOUR = 3_600_000;
const many = Array.from(
  { length: 3000 },
  (_, i): TransactionItem => ({
    id: `p${i}`,
    at: Date.UTC(2026, 11, 24, 20) - i * 3 * HOUR,
    amount: ((i * 37) % 9000) / 100 - 60,
    name: `Shop ${i}`,
    detail: "Card payment",
    href: `#p${i}`,
  }),
);

export const Many = () => (
  <Page width={560}>
    <TransactionList items={many} currency="EUR" locale="en-IE" timeZone="UTC" groupTotal="sum" />
  </Page>
);
