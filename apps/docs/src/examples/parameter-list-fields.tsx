import { ParameterList, type ParameterListItem } from "glowyx-ui";

const order: ParameterListItem[] = [
  {
    name: "id",
    type: "string",
    required: true,
    example: "ord_8fK2",
    description: "Never changes.",
  },
  {
    name: "status",
    type: '"draft" | "placed" | "paid" | "packed" | "sent" | "delivered" | "returned" | "refunded" | "cancelled" | "lost" | "on-hold"',
    required: true,
    description: "Where the order is now.",
  },
  {
    name: "total",
    type: "Money",
    required: true,
    description: "With tax and delivery.",
    fields: [
      { name: "amount", type: "integer", required: true, description: "In cents: 4900 is 49.00." },
      { name: "currency", type: "string", required: true, example: "EUR" },
    ],
  },
  {
    name: "delivery",
    type: "object | null",
    description: "Null for what is collected in the shop.",
    fields: [
      { name: "carrier", type: "string", description: "Who brings it." },
      {
        name: "address",
        type: "Address",
        fields: [
          { name: "street", type: "string", required: true },
          { name: "city", type: "string", required: true },
          { name: "postcode", type: "string", description: "Not every country has them." },
        ],
      },
    ],
  },
];

export default function ParameterListFields() {
  return (
    <ParameterList
      items={order}
      idPrefix="order"
      openDepth={1}
      typeLinks={{ Money: "#order-total" }}
      className="max-w-4xl"
    />
  );
}
