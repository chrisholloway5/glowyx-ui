import {
  OrderCard,
  OrderCardActions,
  OrderCardHeader,
  OrderCardItems,
  SampleGood,
} from "glowyx-ui";

export default function OrderCardCancelled() {
  return (
    <OrderCard
      number="10220"
      status={{
        label: "Cancelled 14 October",
        tone: "error",
        detail: "€45.00 is on its way back to your card",
      }}
      placedAt="2026-10-13"
      total="45.00"
      currency="EUR"
      locale="en-IE"
      href="#order-10220"
      cancelled
      className="max-w-md"
    >
      <OrderCardHeader />
      <OrderCardItems items={[{ name: "Canvas bag", image: <SampleGood good="bag" /> }]} />
      <OrderCardActions actions={[{ label: "Buy again", href: "#bag" }]} />
    </OrderCard>
  );
}
