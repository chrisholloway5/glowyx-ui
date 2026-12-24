import {
  OrderCard,
  OrderCardActions,
  OrderCardHeader,
  OrderCardItems,
  SampleGood,
} from "glowyx-ui";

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
          { name: "Linen shirt", image: <SampleGood good="shirt" /> },
          { name: "Stoneware bowl", image: <SampleGood good="bowl" />, quantity: 2 },
          { name: "Desk lamp", image: <SampleGood good="lamp" /> },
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
