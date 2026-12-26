"use client";

import {
  BuyBox,
  BuyBoxAction,
  BuyBoxPrice,
  BuyBoxQuantity,
  BuyBoxStock,
  BuyBoxTitle,
} from "glowyx-ui";

const bowl = {
  name: "Stoneware bowl",
  options: [],
  variants: [{ id: "bowl", options: {}, price: "24.00", stock: 6 }],
};

export default function BuyBoxSingle() {
  return (
    <BuyBox
      product={bowl}
      currency="EUR"
      locale="en-IE"
      className="w-full max-w-sm"
      onAdd={async () => {
        await new Promise((resolve) => setTimeout(resolve, 900));
        // Anything your server finds is said in its own words.
        return { error: "The last ones were just sold. We have more on Friday." };
      }}
    >
      <div className="flex flex-col gap-2">
        <BuyBoxTitle headingLevel={3} />
        <BuyBoxPrice />
      </div>
      <BuyBoxQuantity>
        <BuyBoxStock exact />
      </BuyBoxQuantity>
      <BuyBoxAction />
    </BuyBox>
  );
}
