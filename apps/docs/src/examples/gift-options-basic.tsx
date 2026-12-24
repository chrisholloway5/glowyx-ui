import { GiftOptions, SampleGood } from "glowyx-ui";

const wraps = [
  { id: "cloth", label: "Linen cloth", price: "6.50", image: <SampleGood good="blanket" /> },
  { id: "bag", label: "Canvas bag", price: "4.00", image: <SampleGood good="bag" /> },
  {
    id: "box",
    label: "Gift box",
    price: "9.00",
    disabled: true,
    reason: "Back on 4 January",
  },
];

export default function GiftOptionsBasic() {
  return (
    <GiftOptions
      defaultValue={{ gift: true, hidePrices: true, wrap: "cloth" }}
      wraps={wraps}
      suggestions={["Happy birthday!", "Thank you for everything", "Congratulations!"]}
      currency="EUR"
      locale="en-IE"
      className="max-w-xl"
    />
  );
}
