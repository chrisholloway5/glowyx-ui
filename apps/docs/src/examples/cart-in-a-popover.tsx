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
  MoneyProvider,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";
import { useRef, useState } from "react";

const start: CartItem[] = [
  { id: "brush", name: "Beech nail brush", quantity: 1, price: "7.80" },
  { id: "soap", name: "Olive oil soap", quantity: 3, price: "5.50" },
];
const balm: CartItem = { id: "balm", name: "Beeswax hand balm", quantity: 1, price: "11.40" };

export default function CartInAPopover() {
  const [items, setItems] = useState(start);
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<string>();
  const title = useRef<HTMLHeadingElement>(null);
  const setQuantity = (id: string, quantity: number) =>
    setItems((last) => last.map((item) => (item.id === id ? { ...item, quantity } : item)));

  const addBalm = () => {
    const there = items.find(({ id }) => id === balm.id);
    if (there) setQuantity(there.id, there.quantity + 1);
    else setItems((last) => [balm, ...last]);
    setAdded(balm.id);
    setOpen(true);
  };

  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="flex w-full max-w-lg flex-wrap items-center justify-between gap-4">
        <Button onClick={addBalm}>Add the hand balm</Button>
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setAdded(undefined);
          }}
        >
          <PopoverTrigger
            render={
              <CartButton
                variant="outline"
                count={items.reduce((sum, { quantity }) => sum + quantity, 0)}
              />
            }
          />
          <PopoverContent size="lg" padding="none" align="end" initialFocus={title}>
            <Cart
              layout="panel"
              density="compact"
              items={items}
              added={added}
              onQuantityChange={setQuantity}
              onRemove={(id) => setItems((last) => last.filter((item) => item.id !== id))}
              onRestore={(item) => setItems((last) => [...last, item])}
            >
              <CartHeader>
                <CartTitle ref={title} tabIndex={-1} render={<PopoverTitle />} />
              </CartHeader>
              <CartList />
              <CartFooter>
                <Button>Check out</Button>
              </CartFooter>
            </Cart>
          </PopoverContent>
        </Popover>
      </div>
    </MoneyProvider>
  );
}
