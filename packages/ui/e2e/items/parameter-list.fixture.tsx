import { ParameterList } from "../../src/components/ui/parameter-list.js";

const items = [
  {
    name: "status",
    type: '"draft" | "placed" | "paid" | "packed" | "sent" | "delivered" | "returned" | "refunded"',
    description: "Where the order is now.",
    default: "",
  },
  {
    name: "delivery",
    type: "object",
    fields: [
      { name: "carrier", type: "string", description: "Who brings it." },
      {
        name: "address",
        type: "Address",
        fields: [
          { name: "postcode", type: "string", description: "Not every country has a zebra." },
        ],
      },
    ],
  },
];

/** Something above and below it, so that an address has to scroll. */
export function Fields() {
  return (
    <div style={{ padding: 16 }}>
      <div style={{ height: 1500 }} />
      <ParameterList items={items} idPrefix="order" openDepth={0} />
      <div style={{ height: 1500 }} />
    </div>
  );
}

export function Open() {
  return (
    <div style={{ padding: 16 }}>
      <ParameterList items={items} idPrefix="order" openDepth={3} />
    </div>
  );
}

/** Words that have no place to break. */
export function Long() {
  const word = "x".repeat(120);
  return (
    <div style={{ padding: 16 }}>
      <ParameterList
        openDepth={9}
        items={[
          { name: word, type: `"${word}" | ${word}`, default: word, example: word },
          {
            name: "a",
            fields: [
              {
                name: "b",
                fields: [{ name: "c", fields: [{ name: "d", fields: [{ name: word }] }] }],
              },
            ],
          },
        ]}
      />
    </div>
  );
}
