"use client";

import {
  BuyBox,
  BuyBoxAction,
  BuyBoxDelivery,
  BuyBoxOptions,
  BuyBoxPrice,
  BuyBoxPromises,
  BuyBoxQuantity,
  BuyBoxRating,
  BuyBoxStock,
  BuyBoxTitle,
  Link,
  VariantOption,
  WishlistButton,
} from "glowyx-ui";
import { RotateCcwIcon, ScissorsIcon } from "lucide-react";

const colours = [
  { value: "moss", label: "Moss", color: "#5c6b3c" },
  { value: "clay", label: "Clay", color: "#b4633f" },
  { value: "navy", label: "Navy", color: "#2b3554" },
];
const sizes = ["XS", "S", "M", "L", "XL"];

// Moss in L is sold out, and of clay in M there are two left.
const stock: Record<string, number> = { "moss-L": 0, "clay-M": 2 };

const coat = {
  name: "Rain coat",
  rating: 4.6,
  reviews: 212,
  options: [
    { name: "Colour", values: colours },
    { name: "Size", values: sizes.map((value) => ({ value })) },
  ],
  variants: colours.flatMap(({ value: colour }) =>
    sizes.map((size) => ({
      id: `${colour}-${size}`,
      options: { Colour: colour, Size: size },
      price: colour === "navy" ? "119.00" : "129.00",
      was: colour === "navy" ? "129.00" : undefined,
      stock: stock[`${colour}-${size}`] ?? 14,
    })),
  ),
};

export default function BuyBoxBasic() {
  return (
    <BuyBox
      product={coat}
      currency="EUR"
      locale="en-IE"
      className="w-full max-w-sm"
      onAdd={async ({ variant, quantity }) => {
        // Yours sends both to your server.
        await new Promise((resolve) => setTimeout(resolve, 900));
        console.info("Added", variant.id, quantity);
      }}
      onNotify={({ variant, email }) => console.info("Write to", email, "about", variant.id)}
    >
      <div className="flex flex-col items-start gap-2">
        <BuyBoxTitle headingLevel={3} />
        <BuyBoxRating href="#reviews" />
        <BuyBoxPrice />
      </div>
      <BuyBoxOptions>
        <VariantOption name="Colour" />
        <VariantOption
          name="Size"
          action={
            <Link href="#sizes" className="text-sm">
              Size guide
            </Link>
          }
        />
      </BuyBoxOptions>
      <BuyBoxQuantity>
        <BuyBoxStock />
      </BuyBoxQuantity>
      <BuyBoxAction>
        <WishlistButton itemName="Rain coat" variant="outline" size="lg" />
      </BuyBoxAction>
      <BuyBoxDelivery arrivesText="With you in 2 to 3 working days" />
      <BuyBoxPromises
        items={[
          { icon: <RotateCcwIcon />, text: "Free returns for 30 days", href: "#returns" },
          { icon: <ScissorsIcon />, text: "Repairs for as long as you wear it" },
        ]}
      />
    </BuyBox>
  );
}
