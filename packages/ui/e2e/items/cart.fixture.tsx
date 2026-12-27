import {
  Button,
  Cart,
  CartButton,
  CartFooter,
  CartHeader,
  type CartItem,
  CartList,
  type CartProps,
  CartSaved,
  CartTitle,
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  MoneyProvider,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

const many = (length: number): CartItem[] =>
  Array.from({ length }, (_, index) => ({
    id: `book-${index + 1}`,
    name: `Book ${index + 1}`,
    quantity: 1,
    price: "10.00",
  }));

/** A cart that keeps its goods itself. */
function Shop({ start, ...props }: Omit<CartProps, "items" | "ref"> & { start: CartItem[] }) {
  const [items, setItems] = useState(start);
  return (
    <Cart
      items={items}
      onQuantityChange={(id, quantity) =>
        setItems((last) => last.map((item) => (item.id === id ? { ...item, quantity } : item)))
      }
      onRemove={(id) => setItems((last) => last.filter((item) => item.id !== id))}
      onRestore={(item) => setItems((last) => [...last, item])}
      {...props}
    />
  );
}

function InADrawer() {
  const title = useRef<HTMLHeadingElement>(null);
  return (
    <Drawer>
      <DrawerTrigger render={<CartButton shape="label" count={50} />} />
      <DrawerContent scroll="body" initialFocus={title}>
        <Shop start={many(50)} layout="panel">
          <CartHeader>
            <CartTitle ref={title} tabIndex={-1} render={<DrawerTitle />} />
          </CartHeader>
          <CartList />
          <CartFooter note="Delivery is added at the checkout.">
            <Button size="lg">Check out</Button>
          </CartFooter>
        </Shop>
      </DrawerContent>
    </Drawer>
  );
}

const hard: CartItem[] = [
  {
    id: "wide",
    name: "W".repeat(40),
    quantity: 999,
    price: "1234567.89",
    was: "2345678.90",
    options: { Größenbezeichnung: "Donaudampfschifffahrtsgesellschaft" },
    note: "Lieferverzögerungsbenachrichtigung",
    image: "",
  },
  { id: "arabic", name: "قميص كتان أزرق فاتح", quantity: 2, price: 19 },
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <MoneyProvider currency="EUR" locale="en-IE">
    <InADrawer />
    <section id="page">
      <Shop start={many(12)} actions={<Button>Pay</Button>} />
    </section>
    <section id="narrow" style={{ width: 220 }}>
      <Shop start={hard}>
        <CartHeader />
        <CartList />
        <CartFooter>
          <Button>Pay</Button>
        </CartFooter>
        <CartSaved items={hard} onMoveToCart={() => {}} onRemove={() => {}} />
      </Shop>
    </section>
    <section id="read" style={{ height: 320, width: 280, display: "flex" }}>
      <Cart items={many(9)} layout="panel" />
    </section>
  </MoneyProvider>,
);
