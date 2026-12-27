"use client";

import {
  Button,
  Cart,
  CartButton,
  CartFooter,
  CartHeader,
  type CartItem,
  CartList,
  CartTitle,
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  MoneyProvider,
} from "glowyx-ui";
import { useRef, useState } from "react";

const start: CartItem[] = [
  { id: "bowl", name: "Oat bowl", options: { Glaze: "Speckled" }, quantity: 4, price: "16.00" },
  { id: "spoon", name: "Olive wood spoon", quantity: 1, price: "9.50" },
  {
    id: "towel",
    name: "Linen tea towel",
    options: { Colour: "Clay" },
    quantity: 2,
    price: "12.00",
  },
];

/** Stands in for your server, which takes a moment and says yes. */
const save = () => new Promise<void>((done) => setTimeout(done, 700));

export default function CartInADrawer() {
  const [items, setItems] = useState(start);
  const title = useRef<HTMLHeadingElement>(null);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <Drawer>
        <DrawerTrigger render={<CartButton shape="label" variant="outline" count={count} />} />
        <DrawerContent scroll="body" initialFocus={title}>
          <Cart
            layout="panel"
            items={items}
            saveDelay={300}
            onQuantityChange={async (id, quantity) => {
              await save();
              setItems((last) =>
                last.map((item) => (item.id === id ? { ...item, quantity } : item)),
              );
            }}
            onRemove={async (id) => {
              await save();
              setItems((last) => last.filter((item) => item.id !== id));
            }}
            onRestore={async (item) => {
              await save();
              setItems((last) => [...last, item]);
            }}
          >
            <CartHeader>
              <CartTitle ref={title} tabIndex={-1} render={<DrawerTitle />} />
            </CartHeader>
            <CartList />
            <CartFooter note="Delivery is added at the checkout.">
              <Button size="lg">Check out</Button>
              <Button variant="ghost">See the whole cart</Button>
            </CartFooter>
          </Cart>
        </DrawerContent>
      </Drawer>
    </MoneyProvider>
  );
}
