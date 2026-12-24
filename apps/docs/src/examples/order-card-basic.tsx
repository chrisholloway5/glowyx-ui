"use client";

import { OrderCard, OrderCardActions, OrderCardHeader, OrderCardItems } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: "/shirt.jpg". */
const draw = (shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#dfe5ee" d="M0 0h160v160H0z"/><path fill="#6f86a8" fill-rule="evenodd" d="${shape}"/></svg>`)}`;
const shirt = draw(
  "M60 34l-30 14-12 34 18 8 6-12v52h76V78l6 12 18-8-12-34-30-14c-6 10-34 10-40 0z",
);
const bowl = draw("M30 72h100c0 30-20 46-36 48v8H66v-8C50 118 30 102 30 72z");
const lamp = draw("M58 36h44l16 44H42zM76 80h8v40h20v8H56v-8h20z");

export default function OrderCardBasic() {
  return (
    <OrderCard
      number="10482"
      status={{ label: "Arrives Tuesday", tone: "info" }}
      placedAt="2026-12-18T09:12:00Z"
      timeZone="Europe/Dublin"
      total="96.50"
      currency="EUR"
      locale="en-IE"
      href="#order-10482"
      progress={0.6}
      className="max-w-md"
    >
      <OrderCardHeader />
      <OrderCardItems
        items={[
          { name: "Linen shirt", image: shirt },
          { name: "Stoneware bowl", image: bowl, quantity: 2 },
          { name: "Desk lamp", image: lamp },
        ]}
      />
      <OrderCardActions
        actions={[
          { label: "Track parcel", href: "#track" },
          { label: "Buy again", variant: "ghost", onClick: () => {} },
        ]}
      />
    </OrderCard>
  );
}
