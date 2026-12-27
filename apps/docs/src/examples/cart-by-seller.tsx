"use client";

import {
  Button,
  Cart,
  CartFooter,
  CartGroup,
  CartHeader,
  type CartItem,
  CartStatus,
  formatMoney,
  MoneyProvider,
  multiplyMoney,
  sumMoney,
} from "glowyx-ui";
import { useState } from "react";

interface Goods extends CartItem {
  seller: string;
}

const sellers = [
  { id: "kiln", name: "Kiln & Clay", arrives: "Arrives on 5 January", delivery: "4.90" },
  { id: "press", name: "Oak Street Press", arrives: "Arrives on 8 January", delivery: "3.50" },
];

const start: Goods[] = [
  { id: "vase", seller: "kiln", name: "Ribbed vase", quantity: 1, price: "42.00" },
  {
    id: "notebook",
    seller: "press",
    name: "Dotted notebook, A5",
    quantity: 3,
    price: "9.50",
    note: "It was €8.90 when you put it in.",
  },
  { id: "plate", seller: "kiln", name: "Dinner plate", quantity: 4, price: "18.00" },
];

const euros = { currency: "EUR", locale: "en-IE" };

export default function CartBySeller() {
  const [items, setItems] = useState(start);
  const inCart = sellers.filter(({ id }) => items.some(({ seller }) => seller === id));
  const total = sumMoney(
    [
      ...items.map(({ price, quantity }) => multiplyMoney(price, quantity, "EUR")),
      ...inCart.map(({ delivery }) => delivery),
    ],
    "EUR",
  );
  return (
    <MoneyProvider {...euros}>
      <Cart
        items={items}
        total={total}
        onQuantityChange={(id, quantity) =>
          setItems((last) => last.map((item) => (item.id === id ? { ...item, quantity } : item)))
        }
        onRemove={(id) => setItems((last) => last.filter((item) => item.id !== id))}
        onRestore={(item) => setItems((last) => [...last, item])}
      >
        <CartHeader />
        <CartStatus>One price has changed since your last visit.</CartStatus>
        {sellers.map(({ id, name, arrives, delivery }) => (
          <CartGroup<Goods>
            key={id}
            label={name}
            description={`${arrives}, delivery ${formatMoney(delivery, euros)}`}
            filter={({ seller }) => seller === id}
          />
        ))}
        <CartFooter note="With the delivery of each seller.">
          <Button size="lg">Check out</Button>
        </CartFooter>
      </Cart>
    </MoneyProvider>
  );
}
