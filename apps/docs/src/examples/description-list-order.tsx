import { DescriptionList } from "glowyx-ui";

export default function DescriptionListOrder() {
  return (
    <DescriptionList
      layout="side"
      aria-label="Order"
      className="max-w-lg"
      items={[
        { term: "Order number", value: "A-10428", copy: "A-10428" },
        { term: "Placed", value: "24 December 2026" },
        { term: "Delivery", value: "Collect in the shop" },
        { term: "Address", value: "Mill Lane 12, 4th floor, Old Harbour" },
        { term: "Note", value: "" },
      ]}
    />
  );
}
