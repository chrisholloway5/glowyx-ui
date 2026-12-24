"use client";

import {
  AddToCartButton,
  type AddToCartButtonProps,
  Card,
  ImagePlaceholder,
  MoneyProvider,
  Price,
} from "glowyx-ui";

const products: {
  name: string;
  price: string;
  availability?: AddToCartButtonProps["availability"];
}[] = [
  { name: "Clay teapot", price: "46.00" },
  { name: "Oat bowl", price: "18.00", availability: "sold-out" },
  { name: "Milk jug", price: "22.00", availability: "pre-order" },
];

export default function AddToCartButtonInAList() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="grid w-full max-w-2xl grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-4">
        {products.map(({ name, price, availability }) => (
          <Card key={name} render={<li />} className="gap-0 overflow-hidden py-0">
            <ImagePlaceholder kind="product" tone="brand" ratio="square" />
            <div className="flex items-center justify-between gap-2 p-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">{name}</p>
                <Price size="sm" value={price} />
              </div>
              <AddToCartButton
                shape="icon"
                itemName={name}
                availability={availability}
                onUnavailablePress={() => {}}
                onAdd={() => new Promise((resolve) => setTimeout(resolve, 800))}
              />
            </div>
          </Card>
        ))}
      </ul>
    </MoneyProvider>
  );
}
