"use client";

import {
  addressField,
  Button,
  Cart,
  type CartItem,
  Drawer,
  DrawerContent,
  DrawerTrigger,
  InlineMessage,
  StickyBar,
  useAddressState,
} from "glowyx-ui";
import { ShoppingBasket } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { card, type Dish, kitchen } from "@/content/house";
import { pages } from "@/content/site";
import { order as words } from "@/content/words";
import { useBasket } from "@/lib/basket";
import { chosenOf, dishOf, type Line, priceOfLine, sumsOf } from "@/lib/orders";
import { sumOf } from "@/lib/prices";
import { isPretend } from "@/lib/server";
import { useNewView } from "@/lib/use-new-view";
import { useWhenIdle } from "@/lib/use-when-idle";
import { AllergenLine } from "./allergen-line";
import { DishLine } from "./dish-line";
import { PageHead } from "./page-head";
import { WithoutScripts } from "./without-scripts";

/** What only a press brings to light comes after the page, so that the dishes are there sooner on a slow phone. */
const parts = {
  dish: () => import("./order-dish"),
  checkout: () => import("./order-checkout"),
  kept: () => import("./order-kept"),
};
const loadParts = () => {
  // Without a network nothing comes. The press asks for it again.
  for (const load of Object.values(parts)) load().catch(() => undefined);
};
const loading = () => <div className="min-h-dvh" />;
const OrderDish = dynamic(() => parts.dish().then((part) => part.OrderDish));
const OrderCheckout = dynamic(() => parts.checkout().then((part) => part.OrderCheckout), {
  loading,
});
const OrderKept = dynamic(() => parts.kept().then((part) => part.OrderKept), { loading });

const fields = {
  step: addressField.choice(["dishes", "checkout"], "dishes"),
  order: addressField.text(),
};

/** What goes home, course by course. */
const courses = card
  .map((course) => ({ ...course, dishes: course.dishes.filter(({ home }) => home) }))
  .filter(({ dishes }) => dishes.length > 0);

/** A line of the basket as the cart shows it. */
function itemOf(line: Line): CartItem {
  const options: Record<string, string> = {};
  for (const { choice, option } of chosenOf(line)) {
    const before = options[choice.name];
    options[choice.name] = before ? `${before}, ${option.name}` : option.name;
  }
  return {
    id: line.id,
    name: dishOf(line)?.name ?? "",
    quantity: line.quantity,
    price: priceOfLine(line),
    options,
    max: kitchen.most,
  };
}

/**
 * The page on which people order: the dishes with the basket, the checkout, and the order that was made. Which of
 * them is seen stands in the address, so that the browser's Back and a kept link do what people expect.
 */
export function OrderDesk() {
  const [{ step, order }, setPlace] = useAddressState(fields, { history: "push" });
  const { lines, known, add, setQuantity, empty } = useBasket();
  /** The dish that somebody is asked about. `undefined` until the first one. */
  const [open, setOpen] = useState<Dish | null>();
  const [said, setSaid] = useState("");
  const [isBasketOpen, setBasketOpen] = useState(false);
  /** What was taken out, for the cart's Undo. */
  const taken = useRef(new Map<string, Line>());
  const view = order ? "order" : step === "checkout" && lines.length > 0 ? "checkout" : "dishes";
  const { titleRef, focusTitle } = useNewView(view);
  useWhenIdle(loadParts);

  if (view === "order") {
    return (
      <OrderKept
        key={order}
        code={order}
        titleRef={titleRef}
        focusTitle={focusTitle}
        onAgain={() => setPlace({ order: "" })}
      />
    );
  }
  if (view === "checkout") {
    return (
      <OrderCheckout
        lines={lines}
        titleRef={titleRef}
        onBack={() => setPlace({ step: "dishes" })}
        onDone={(code) => {
          setPlace({ step: "dishes", order: code });
          empty();
        }}
      />
    );
  }

  const put = (dish: Dish, choices: Line["choices"], quantity: number) => {
    add(dish.id, choices, quantity);
    setSaid(words.added(dish.name));
  };
  const count = lines.reduce((sum, { quantity }) => sum + quantity, 0);
  const basket = (layout: "page" | "panel") => (
    <Cart
      layout={layout}
      density="compact"
      items={known ? lines.map(itemOf) : null}
      status={known ? "ready" : "loading"}
      onQuantityChange={setQuantity}
      onRemove={(id) => {
        const line = lines.find((each) => each.id === id);
        if (line) taken.current.set(id, line);
        setQuantity(id, 0);
      }}
      onRestore={({ id, quantity }) => {
        const line = taken.current.get(id);
        if (line) add(line.dish, line.choices, quantity);
      }}
      labels={{ title: words.basket, empty: words.empty, emptyHint: words.emptyHint }}
      actions={
        <Button
          size="lg"
          className="w-full"
          // The last dish was taken out, and can still be put back.
          disabled={count === 0}
          onClick={() => {
            setBasketOpen(false);
            setPlace({ step: "checkout" });
          }}
        >
          {words.toCheckout}
        </Button>
      }
    />
  );

  return (
    <>
      <PageHead title={pages.order.title} text={words.text} titleRef={titleRef} />
      <div className="mx-auto grid max-w-6xl gap-x-16 px-4 pb-20 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-6">
        <div>
          {courses.map(({ id, name, dishes }) => (
            <section key={id} aria-labelledby={`${id}-name`} className="not-first:mt-16">
              <h2 id={`${id}-name`} className="text-4xl">
                {name}
              </h2>
              <ul className="mt-4">
                {dishes.map((dish) => (
                  <li
                    key={dish.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-5 border-border border-t py-6"
                  >
                    <div>
                      <DishLine dish={dish} before={dish.home?.some(needsSize) && words.from}>
                        <AllergenLine dish={dish} />
                      </DishLine>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-0.5 noscript:hidden"
                      aria-label={words.addNamed(dish.name)}
                      aria-haspopup={dish.home?.length ? "dialog" : undefined}
                      onClick={() => (dish.home?.length ? setOpen(dish) : put(dish, {}, 1))}
                    >
                      {words.add}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <WithoutScripts />
        <aside aria-label={words.basket} className="hidden lg:block noscript:hidden">
          <div className="sticky top-6">
            <div className="rounded-2xl border border-border bg-card p-5">{basket("page")}</div>
            {isPretend && (
              <p className="mt-4 text-pretty px-1 text-muted-foreground text-xs/5">
                {words.sample}
              </p>
            )}
          </div>
        </aside>
      </div>
      <div role="status" className="sr-only">
        {said}
      </div>

      {open !== undefined && <OrderDish dish={open} onClose={() => setOpen(null)} onAdd={put} />}

      {count > 0 && (
        <StickyBar edge="bottom" variant="surface" className="px-4 py-3 lg:hidden">
          <Drawer side="bottom" open={isBasketOpen} onOpenChange={setBasketOpen}>
            <DrawerTrigger render={<Button size="lg" className="w-full justify-between" />}>
              <span className="flex items-center gap-2">
                <ShoppingBasket aria-hidden="true" />
                {words.basket}, {count}
              </span>
              <span>{sumOf(sumsOf(lines, "fetch", 0).total)}</span>
            </DrawerTrigger>
            <DrawerContent scroll="body" aria-label={words.basket}>
              {basket("panel")}
            </DrawerContent>
          </Drawer>
        </StickyBar>
      )}
      {isPretend && (
        <InlineMessage className="mx-4 mb-10 lg:hidden" tone="info">
          {words.sample}
        </InlineMessage>
      )}
    </>
  );
}

/** Whether the price depends on what is chosen, so that the one on the card is only where it begins. */
const needsSize = ({
  least = 0,
  options,
}: {
  least?: number;
  options: readonly { price?: number }[];
}) => least > 0 && options.some(({ price = 0 }) => price > 0);
