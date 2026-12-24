"use client";

import {
  MoneyProvider,
  OrderCard,
  OrderCardActions,
  OrderCardHeader,
  OrderCardItems,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: "/shirt.jpg". */
const draw = (shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#dfe5ee" d="M0 0h160v160H0z"/><path fill="#6f86a8" fill-rule="evenodd" d="${shape}"/></svg>`)}`;
const shirt = draw(
  "M60 34l-30 14-12 34 18 8 6-12v52h76V78l6 12 18-8-12-34-30-14c-6 10-34 10-40 0z",
);
const bowl = draw("M30 72h100c0 30-20 46-36 48v8H66v-8C50 118 30 102 30 72z");
const chair = draw("M48 30h10v50h44V30h10v100h-10V92H58v38H48z");
const blanket = draw("M30 50h100v18H30zM30 74h100v18H30zM30 98h100v18H30z");
const lamp = draw("M58 36h44l16 44H42zM76 80h8v40h20v8H56v-8h20z");
const mug = draw("M44 46h60v12h10a18 22 0 0 1 0 44h-10v16H44zM104 70v20h8a8 10 0 0 0 0-20z");
const plant = draw(
  "M60 96h40l-6 34H66zM78 94C40 92 40 56 44 46c26 4 34 24 36 40 2-24 14-40 36-44 2 30-12 50-34 52z",
);
const shoe = draw("M28 62c14 10 26 8 34-2l34 28c14 8 36 4 38 22v10H28z");

const orders = [
  {
    number: "10482",
    placedAt: "2026-12-18",
    status: { label: "Arrives Tuesday", tone: "info" },
    total: "96.50",
    items: [
      { name: "Linen shirt", image: shirt },
      { name: "Stoneware bowl", image: bowl },
    ],
  },
  {
    number: "10117",
    placedAt: "2026-09-02",
    status: { label: "Delivered 5 September", tone: "success" },
    total: "248.00",
    items: [
      { name: "Oak chair", image: chair, quantity: 2 },
      { name: "Wool blanket", image: blanket },
      { name: "Desk lamp", image: lamp },
      { name: "Blue mug", image: mug },
      { name: "Fern", image: plant, quantity: 3 },
    ],
  },
  {
    number: "09655",
    placedAt: "2026-03-06",
    status: { label: "Returned 21 March" },
    total: "79.00",
    items: [{ name: "Canvas shoes", image: shoe }],
  },
] as const;

export default function OrderCardList() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="flex w-full max-w-3xl flex-col gap-3">
        {orders.map(({ items, ...order }) => (
          <li key={order.number}>
            <OrderCard {...order} href={`#order-${order.number}`} variant="row" size="sm">
              <OrderCardHeader />
              <OrderCardItems items={items} />
              <OrderCardActions
                fold={1}
                actions={[
                  { label: "Buy again", variant: "ghost", onClick: () => {} },
                  { label: "Get the invoice", href: "#invoice" },
                  { label: "Return items", href: "#return" },
                ]}
              />
            </OrderCard>
          </li>
        ))}
      </ul>
    </MoneyProvider>
  );
}
