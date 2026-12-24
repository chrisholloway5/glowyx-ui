import { OrderCard, OrderCardActions, OrderCardHeader, OrderCardItems } from "glowyx-ui";

export default function OrderCardPartly() {
  return (
    <OrderCard
      number="10391"
      status={{
        label: "One parcel still to come",
        tone: "warning",
        detail: "2 of 3 delivered, the last one is due on Friday",
      }}
      placedAt="2026-11-30"
      total="132.00"
      currency="EUR"
      locale="en-IE"
      href="#order-10391"
      className="max-w-md"
    >
      <OrderCardHeader />
      <OrderCardItems
        look="names"
        items={[{ name: "Reading lamp" }, { name: "Bookend", quantity: 2 }, { name: "Notebook" }]}
      />
      <OrderCardActions
        actions={[
          { label: "Track the last parcel", href: "#track" },
          { label: "Report a problem", href: "#help" },
          { label: "Return items", href: "#return" },
        ]}
      />
    </OrderCard>
  );
}
