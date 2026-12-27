"use client";

import { Button, Cart, type CartItem, MoneyProvider } from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours are files: image: "/shirt.jpg". */
const draw = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">${shapes}</svg>`)}`;

const start: CartItem[] = [
  {
    id: "shirt-moss-m",
    name: "Linen shirt",
    href: "#linen-shirt",
    image: draw(
      '<path fill="#dfe8e0" d="M0 0h160v160H0z"/><path fill="#6f8f78" d="M60 34l-30 14-12 34 18 8 6-12v52h76V78l6 12 18-8-12-34-30-14c-6 10-34 10-40 0z"/>',
    ),
    options: { Colour: "Moss", Size: "M" },
    quantity: 2,
    price: "49.00",
    max: 6,
  },
  {
    id: "mug-sand",
    name: "Stoneware mug",
    href: "#stoneware-mug",
    image: draw(
      '<path fill="#efe6da" d="M0 0h160v160H0z"/><path fill="none" stroke="#b08c66" stroke-width="10" d="M104 66h10a16 16 0 010 36h-10"/><path fill="#c9a57e" d="M44 50h62v54a16 16 0 01-16 16H60a16 16 0 01-16-16z"/>',
    ),
    options: { Colour: "Sand" },
    quantity: 1,
    price: "14.50",
    was: "18.00",
    note: "Only 3 left",
    noteTone: "warning",
    max: 3,
  },
  {
    id: "candle",
    name: "Beeswax candle, 40 hours",
    href: "#beeswax-candle",
    image: draw(
      '<path fill="#e9e4f1" d="M0 0h160v160H0z"/><path fill="#8b7ba8" d="M48 64h64v64H48z"/><path stroke="#4c4263" stroke-width="4" d="M80 64V50"/><path fill="#f0a35c" d="M80 26c9 11 9 18 0 26-9-8-9-15 0-26z"/>',
    ),
    quantity: 1,
    price: "18.90",
  },
];

export default function CartBasic() {
  const [items, setItems] = useState(start);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <Cart
        items={items}
        onQuantityChange={(id, quantity) =>
          setItems((last) => last.map((item) => (item.id === id ? { ...item, quantity } : item)))
        }
        onRemove={(id) => setItems((last) => last.filter((item) => item.id !== id))}
        onRestore={(item) => setItems((last) => [...last, item])}
        actions={<Button size="lg">Check out</Button>}
        empty={<Button variant="outline">See what is new</Button>}
      />
    </MoneyProvider>
  );
}
