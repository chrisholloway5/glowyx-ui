"use client";

import { AddToCartButton } from "glowyx-ui";

/** Stands for your server. */
async function addToCart() {
  await new Promise((resolve) => setTimeout(resolve, 1000));
}

export default function AddToCartButtonBasic() {
  return <AddToCartButton itemName="Linen shirt" onAdd={addToCart} />;
}
