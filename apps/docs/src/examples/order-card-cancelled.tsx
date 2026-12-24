import { OrderCard, OrderCardActions, OrderCardHeader, OrderCardItems } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: "/bag.jpg". */
const bag = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#dfe5ee" d="M0 0h160v160H0z"/><path fill="#6f86a8" fill-rule="evenodd" d="M44 64h72l8 62H36zM58 64c0-36 44-36 44 0h-8c0-24-28-24-28 0z"/></svg>`)}`;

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
      <OrderCardItems items={[{ name: "Canvas bag", image: bag }]} />
      <OrderCardActions actions={[{ label: "Buy again", href: "#bag" }]} />
    </OrderCard>
  );
}
