"use client";

import {
  BuyBox,
  BuyBoxAction,
  BuyBoxOptions,
  BuyBoxPrice,
  BuyBoxStock,
  BuyBoxTitle,
} from "glowyx-ui";

const blanket = {
  name: "Wool blanket",
  options: [{ name: "Size", values: [{ value: "130 × 200" }, { value: "150 × 220" }] }],
  variants: [
    { id: "small", options: { Size: "130 × 200" }, price: "149.00", stock: 0 },
    { id: "large", options: { Size: "150 × 220" }, price: "179.00", stock: 9 },
  ],
};

export default function BuyBoxSoldOut() {
  return (
    <BuyBox
      product={blanket}
      defaultValue={{ Size: "130 × 200" }}
      currency="EUR"
      locale="en-IE"
      className="w-full max-w-sm"
      onNotify={async ({ variant, email }) => {
        await new Promise((resolve) => setTimeout(resolve, 600));
        console.info("Write to", email, "about", variant.id);
      }}
    >
      <div className="flex flex-col gap-2">
        <BuyBoxTitle headingLevel={3} />
        <BuyBoxPrice />
      </div>
      <BuyBoxOptions />
      <BuyBoxStock />
      <BuyBoxAction />
    </BuyBox>
  );
}
