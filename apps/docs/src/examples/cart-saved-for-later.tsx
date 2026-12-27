"use client";

import {
  Button,
  Cart,
  CartEmpty,
  CartFooter,
  CartHeader,
  type CartItem,
  CartList,
  CartSaved,
  MoneyProvider,
} from "glowyx-ui";
import { useState } from "react";

const start: CartItem[] = [
  { id: "lamp", name: "Paper lamp", options: { Size: "40 cm" }, quantity: 1, price: "36.00" },
  { id: "throw", name: "Wool throw", options: { Colour: "Oat" }, quantity: 1, price: "89.00" },
  { id: "hook", name: "Brass hook", quantity: 4, price: "6.50" },
];
const kept: CartItem[] = [
  { id: "stool", name: "Ash stool", quantity: 1, price: "74.00", was: "98.00" },
];

const without = (id: string) => (list: CartItem[]) => list.filter((item) => item.id !== id);

export default function CartSavedForLater() {
  const [items, setItems] = useState(start);
  const [saved, setSaved] = useState(kept);

  const saveForLater = (item: CartItem) => {
    setItems(without(item.id));
    setSaved((last) => [item, ...last]);
  };
  const moveToCart = (id: string) => {
    setItems((last) => [...last, ...saved.filter((item) => item.id === id)]);
    setSaved(without(id));
  };

  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <Cart
        items={items}
        onQuantityChange={(id, quantity) =>
          setItems((last) => last.map((item) => (item.id === id ? { ...item, quantity } : item)))
        }
        onRemove={(id) => setItems(without(id))}
        onRestore={(item) => setItems((last) => [...last, item])}
        itemActions={(item) => (
          <Button
            variant="ghost"
            size="sm"
            className="px-2.5 text-muted-foreground hover:text-foreground"
            aria-label={`Save for later, ${item.name}`}
            onClick={() => saveForLater(item)}
          >
            Save for later
          </Button>
        )}
      >
        <CartHeader />
        <CartList />
        <CartEmpty>
          <Button variant="outline">See what is new</Button>
        </CartEmpty>
        <CartFooter>
          <Button size="lg">Check out</Button>
        </CartFooter>
        <CartSaved
          items={saved}
          onMoveToCart={moveToCart}
          onRemove={(id) => setSaved(without(id))}
          onRestore={(item) => setSaved((last) => [...last, item])}
        />
      </Cart>
    </MoneyProvider>
  );
}
