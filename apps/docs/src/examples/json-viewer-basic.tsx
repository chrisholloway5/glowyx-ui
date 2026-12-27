import { JsonViewer } from "glowyx-ui";

const response = {
  id: "ord_1042",
  createdAt: "2026-12-24T09:41:07Z",
  paid: true,
  coupon: null,
  customer: {
    name: "Ana Silva",
    email: "ana@example.com",
    address: { city: "Porto", country: "PT" },
  },
  items: [
    { sku: "LAMP-01", name: "Desk lamp", quantity: 1, price: 49.9 },
    { sku: "BULB-E27", name: "Warm bulb", quantity: 4, price: 6.5 },
  ],
  tags: [],
};

export default function JsonViewerBasic() {
  return (
    <JsonViewer
      value={response}
      label="Order 1042"
      rootName="order"
      defaultOpenDepth={2}
      className="w-full max-w-lg"
    />
  );
}
