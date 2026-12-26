import {
  BuyBox,
  BuyBoxAction,
  BuyBoxOptions,
  BuyBoxPrice,
  BuyBoxPromises,
  type BuyBoxProps,
  BuyBoxQuantity,
  BuyBoxStock,
  BuyBoxTitle,
  StickyBuyBar,
  useBuyBox,
  WishlistButton,
} from "glowyx-ui";
import { type RefObject, useRef, useState } from "react";

const sizes = ["S", "M", "L"];
const colours = ["Moss", "Clay"];
const stock: Record<string, number> = { "Moss-M": 2, "Moss-L": 0 };
const coat = {
  name: "Rain coat",
  options: [
    { name: "Colour", values: colours.map((value) => ({ value })) },
    { name: "Size", values: sizes.map((value) => ({ value })) },
  ],
  variants: colours.flatMap((colour) =>
    sizes.map((size) => ({
      id: `${colour}-${size}`,
      options: { Colour: colour, Size: size },
      price: colour === "Clay" ? "119.00" : "129.00",
      was: colour === "Clay" ? "129.00" : undefined,
      stock: stock[`${colour}-${size}`] ?? 14,
    })),
  ),
};

function Bar({ target }: { target: RefObject<HTMLDivElement | null> }) {
  const { product, names } = useBuyBox();
  return (
    <StickyBuyBar
      target={target}
      from="always"
      product={{
        name: product.name,
        detail: names.join(", "),
        price: <BuyBoxPrice size="sm" />,
      }}
      action={<BuyBoxAction buttonOnly />}
    />
  );
}

function Page(props: Partial<BuyBoxProps>) {
  const target = useRef<HTMLDivElement>(null);
  const [added, setAdded] = useState<string[]>([]);
  return (
    <main style={{ padding: 16 }}>
      <BuyBox
        product={coat}
        currency="EUR"
        locale="en-IE"
        onAdd={async ({ variant, quantity }) => {
          setAdded((last) => [...last, `${quantity} ${variant.id}`]);
          await new Promise((resolve) => setTimeout(resolve, 300));
        }}
        onNotify={() => {}}
        {...props}
      >
        <BuyBoxTitle />
        <BuyBoxPrice />
        <BuyBoxOptions />
        <BuyBoxQuantity>
          <BuyBoxStock />
        </BuyBoxQuantity>
        <div ref={target}>
          <BuyBoxAction>
            <WishlistButton itemName="Rain coat" size="lg" />
          </BuyBoxAction>
        </div>
        <BuyBoxPromises items={[{ text: "Free returns for 30 days", href: "#returns" }]} />
        <Bar target={target} />
      </BuyBox>
      <output data-testid="added">{added.join(" and ")}</output>
      <div style={{ height: 2000 }} />
    </main>
  );
}

export const Coat = () => <Page />;

const long = "Donaudampfschifffahrtsgesellschaftskapitänsmantel";
const longCoat = {
  name: long,
  options: [{ name: long, values: [{ value: long }, { value: `${long}-2` }] }],
  variants: [
    { id: "one", options: { [long]: long }, price: "1234567.89", was: "2234567.89", stock: 1 },
    { id: "two", options: { [long]: `${long}-2` }, price: "1", stock: 0 },
  ],
};
export const Long = () => (
  <Page
    product={longCoat}
    defaultValue={{ [long]: long }}
    onAdd={async () => ({ error: `${long} can't be sent to your address.` })}
  />
);
