import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import {
  Cart,
  CartEmpty,
  CartFooter,
  CartGroup,
  CartHeader,
  type CartItem,
  CartList,
  type CartListLine,
  type CartProps,
  CartSaved,
  CartStatus,
  CartTitle,
} from "./cart.js";
import { CartLine, CartLinePrice, CartLineQuantity, CartLineRemove } from "./cart-line.js";

const shirt: CartItem = {
  id: "shirt-m",
  name: "Linen shirt",
  quantity: 2,
  price: "49.00",
  options: { Colour: "Moss", Size: "M" },
  href: "#shirt",
};
const mug: CartItem = { id: "mug", name: "Mug", quantity: 1, price: "12.50" };
const bowl: CartItem = { id: "bowl", name: "Oat bowl", quantity: 4, price: 8 };
const goods = [shirt, mug, bowl];

const cart = () => screen.getByRole("region");
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);
const slots = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const line = (name: string) => {
  const found = slots("cart-line").find((each) => each.textContent?.includes(name));
  if (!found) throw new Error(`There is no line with ${name}.`);
  return found;
};
const quantityOf = (name: string) =>
  within(line(name)).getByRole<HTMLInputElement>("textbox").value;
const total = () => slot("cart-total")?.textContent?.replace("Total", "").trim();
/** What the whole cart says to screen readers. */
const said = () =>
  document.querySelector("[data-slot=cart-body] > [data-slot=announcer]")?.textContent;
const plus = (name: string) => fireEvent.click(button(`Increase quantity of ${name}`));
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
/** Longer than the pause after which the cart says what has changed. */
const PAUSE = 900;

type Answer = { value: number } | undefined;

/** An answer that the test gives when it wants to. */
function later() {
  let resolve: (answer?: Answer) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<Answer>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

/** A shop that is still at work. */
const never = () => new Promise<void>(() => {});

type Handlers = Pick<CartProps, "onQuantityChange" | "onRemove" | "onRestore">;

/** A page that keeps the cart itself, as most do. What a handler returns is waited for first. */
function Page({
  start = goods,
  before = {},
  ...props
}: Partial<Omit<CartProps, "ref">> & { start?: readonly CartItem[]; before?: Handlers }) {
  const [items, setItems] = useState(start);
  const change = (id: string, quantity: number) =>
    setItems((last) => last.map((item) => (item.id === id ? { ...item, quantity } : item)));
  /** Runs at once when there is nothing to wait for. */
  const after = <T,>(answer: T, run: () => void): T => {
    if (!(answer instanceof Promise)) {
      run();
      return answer;
    }
    return answer.then((late) => {
      run();
      return late;
    }) as T;
  };
  return (
    <>
      <Cart
        currency="EUR"
        locale="en-IE"
        items={items}
        onQuantityChange={(id, quantity) =>
          after(before.onQuantityChange?.(id, quantity), () => change(id, quantity))
        }
        onRemove={(id) =>
          after(before.onRemove?.(id), () =>
            setItems((last) => last.filter((item) => item.id !== id)),
          )
        }
        // At the end, as many shops do.
        onRestore={(item) =>
          after(before.onRestore?.(item), () => setItems((last) => [...last, item]))
        }
        {...props}
      />
      <button type="button" onClick={() => change("mug", 5)}>
        Another tab
      </button>
      <button type="button" onClick={() => setItems((last) => last.slice(1))}>
        Another tab takes the first out
      </button>
    </>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("what it shows", () => {
  it("draws the usual cart from its items", () => {
    render(<Page actions={<Button>Check out</Button>} />);
    expect(cart()).toHaveAccessibleName("Cart, 7 items");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Cart 7 items");
    expect(slots("cart-line")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Linen shirt" })).toHaveAttribute("href", "#shirt");
    expect(line("Linen shirt")).toHaveTextContent("Moss");
    expect(line("Linen shirt")).toHaveTextContent("€98.00");
    expect(line("Linen shirt")).toHaveTextContent("€49.00 each");
    expect(total()).toBe("€142.50");
    expect(button("Check out")).toBeVisible();
  });

  it("counts pieces, in words that fit one of them too", () => {
    render(<Page start={[mug]} />);
    expect(cart()).toHaveAccessibleName("Cart, 1 item");
  });

  it("adds up without a rounding error", () => {
    render(
      <Page
        start={[
          { id: "a", name: "A", quantity: 1, price: 0.1 },
          { id: "b", name: "B", quantity: 1, price: 0.2 },
        ]}
      />,
    );
    expect(total()).toBe("€0.30");
  });

  it("takes the total of the shop, and shows what was before beside a lower price", () => {
    render(<Page start={[{ ...shirt, was: "60.00" }]} total="90.00" />);
    expect(total()).toBe("€90.00");
    expect(line("Linen shirt")).toHaveTextContent("€120.00");
  });

  it("tells apart two of the same name", () => {
    render(<Page start={[shirt, { ...shirt, id: "shirt-l", options: { Size: "L" } }]} />);
    expect(button("Remove Linen shirt, Moss, M")).toBeVisible();
    expect(button("Remove Linen shirt, L")).toBeVisible();
    expect(screen.getAllByRole("link", { name: "Linen shirt" })).toHaveLength(2);
  });

  it("neither counts nor changes what can't be bought any more", () => {
    render(<Page start={[mug, { ...bowl, unavailable: true, note: "Sold out" }]} />);
    expect(cart()).toHaveAccessibleName("Cart, 1 item");
    expect(total()).toBe("€12.50");
    expect(line("Oat bowl")).toHaveTextContent("Sold out");
    expect(within(line("Oat bowl")).queryByRole("textbox")).toBeNull();
    expect(button("Remove Oat bowl")).toBeVisible();
  });

  it("offers only what the page can do", () => {
    render(<Cart currency="EUR" locale="en-IE" items={goods} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(line("Linen shirt")).toHaveTextContent("Qty 2");
  });

  it("goes on when a price is missing", () => {
    render(<Page start={[mug, { ...bowl, price: "" }]} />);
    expect(slots("cart-line")).toHaveLength(2);
    expect(slot("cart-total")).toBeNull();
  });

  it("passes on its ref, its class and its other props", () => {
    const ref = createRef<HTMLElement>();
    render(<Cart ref={ref} items={goods} currency="EUR" locale="en" className="mt-4" id="cart" />);
    expect(ref.current).toBe(cart());
    expect(cart()).toHaveClass("mt-4");
    expect(cart()).toHaveAttribute("id", "cart");
  });
});

describe("a new quantity", () => {
  it("shows at once, in the line, the count and the total, and is sent once at a time", async () => {
    const answers = [later(), later()];
    let asked = 0;
    const save = vi.fn<NonNullable<Handlers["onQuantityChange"]>>(() => answers[asked++]?.promise);
    render(<Page before={{ onQuantityChange: save }} />);
    for (let press = 0; press < 5; press++) plus("Mug");
    expect(quantityOf("Mug")).toBe("6");
    expect(line("Mug")).toHaveTextContent("€75.00");
    expect(line("Mug")).toHaveAttribute("data-status", "pending");
    expect(cart()).toHaveAccessibleName("Cart, 12 items");
    expect(total()).toBe("€205.00");
    expect(save.mock.calls).toEqual([["mug", 2]]);
    answers[0]?.resolve();
    await wait(0);
    expect(save.mock.calls).toEqual([
      ["mug", 2],
      ["mug", 6],
    ]);
    answers[1]?.resolve();
    await wait(0);
    expect(line("Mug")).toHaveAttribute("data-status", "default");
    expect(total()).toBe("€205.00");
  });

  it("waits for further presses with saveDelay, and sends the last", async () => {
    const save = vi.fn();
    render(<Page saveDelay={300} before={{ onQuantityChange: save }} />);
    for (let press = 0; press < 10; press++) plus("Mug");
    expect(quantityOf("Mug")).toBe("11");
    expect(save).not.toHaveBeenCalled();
    await wait(300);
    expect(save.mock.calls).toEqual([["mug", 11]]);
  });

  it("takes what the shop has made of it", async () => {
    const { promise, resolve } = later();
    render(
      <Cart
        currency="EUR"
        locale="en-IE"
        items={goods}
        onQuantityChange={() => promise}
        onRemove={() => {}}
      />,
    );
    plus("Mug");
    plus("Mug");
    expect(quantityOf("Mug")).toBe("3");
    // Two are in stock, and that is the answer to both presses.
    resolve({ value: 2 });
    await wait(0);
    expect(quantityOf("Mug")).toBe("2");
    expect(total()).toBe("€155.00");
  });

  it("goes back in that line alone when it isn't saved, and says so", async () => {
    const [first, second] = [later(), later()];
    render(
      <Page
        before={{ onQuantityChange: (id) => (id === "mug" ? first.promise : second.promise) }}
      />,
    );
    plus("Mug");
    plus("Oat bowl");
    first.reject(new Error("offline"));
    await wait(0);
    await wait(PAUSE);
    expect(quantityOf("Mug")).toBe("1");
    expect(line("Mug")).toHaveTextContent("That wasn't saved. It's as it was before.");
    expect(quantityOf("Oat bowl")).toBe("5");
    expect(line("Oat bowl")).not.toHaveTextContent("wasn't saved");
    expect(total()).toBe("€150.50");
    expect(said()).toContain("The change to Mug wasn't saved.");
    // The next change takes the message away.
    plus("Mug");
    expect(line("Mug")).not.toHaveTextContent("wasn't saved");
    second.resolve();
    await wait(0);
  });

  it("is said once for five quick presses, with the new total", async () => {
    render(<Page />);
    const heard: string[] = [];
    const ears = new MutationObserver(() => {
      for (const region of slots("announcer")) {
        const text = region.textContent ?? "";
        if (text && heard.at(-1) !== text) heard.push(text);
      }
    });
    ears.observe(document.body, { subtree: true, childList: true, characterData: true });
    for (let press = 0; press < 5; press++) {
      plus("Mug");
      await wait(150);
    }
    await wait(PAUSE);
    expect(heard).toEqual(["Mug, 6. Total €205.00"]);
    ears.disconnect();
  });

  it("names all lines that were changed in one breath", async () => {
    render(<Page />);
    plus("Mug");
    plus("Oat bowl");
    plus("Oat bowl");
    await wait(PAUSE);
    expect(said()).toBe("Mug, 2. Oat bowl, 6. Total €171.00");
  });

  it("takes the line out when it is typed as 0, or one less than 1", async () => {
    const remove = vi.fn();
    render(<Page before={{ onRemove: remove }} />);
    const field = within(line("Oat bowl")).getByRole("textbox");
    act(() => field.focus());
    fireEvent.change(field, { target: { value: "0" } });
    // Undo has the focus by now. What a browser does with Enter would press it.
    expect(fireEvent.keyDown(field, { key: "Enter" })).toBe(false);
    expect(slot("cart-line-gone")).toHaveTextContent("Oat bowl removed");
    expect(button("Undo removing Oat bowl")).toHaveFocus();
    fireEvent.click(button("Undo removing Oat bowl"));
    expect(quantityOf("Oat bowl")).toBe("4");
    fireEvent.click(button("Decrease quantity of Mug"));
    expect(line("Mug")).toHaveTextContent("Mug removed");
    expect(remove.mock.calls).toEqual([["bowl"], ["mug"]]);
  });

  it("stops at 1 while the minus is held", async () => {
    render(<Page />);
    const minus = button("Decrease quantity of Oat bowl");
    fireEvent.pointerDown(minus, { button: 0 });
    for (let tick = 0; tick < 20; tick++) await wait(100);
    fireEvent.pointerUp(minus);
    fireEvent.click(minus, { detail: 1 });
    expect(quantityOf("Oat bowl")).toBe("1");
    expect(button("Remove Oat bowl")).toBeVisible();
  });

  it("keeps to the least that can be had of a thing", () => {
    render(<Page start={[{ ...bowl, min: 4 }]} />);
    fireEvent.click(button("Decrease quantity of Oat bowl"));
    expect(quantityOf("Oat bowl")).toBe("4");
    expect(line("Oat bowl")).toHaveTextContent("At least 4");
  });
});

describe("removing", () => {
  it("leaves a line with Undo in its place, and nothing of it in the total", async () => {
    render(<Page />);
    button("Remove Mug").focus();
    fireEvent.click(button("Remove Mug"));
    expect(slots("cart-line").map((each) => each.dataset.status)).toEqual([
      "default",
      "removed",
      "default",
    ]);
    expect(line("Mug")).toHaveTextContent("Mug removed");
    expect(button("Undo removing Mug")).toHaveFocus();
    expect(cart()).toHaveAccessibleName("Cart, 6 items");
    expect(total()).toBe("€130.00");
    await wait(PAUSE);
    expect(said()).toBe("Total €130.00");
  });

  it("gives the whole item back, in its old place", () => {
    const restore = vi.fn();
    render(<Page before={{ onRestore: restore }} />);
    plus("Linen shirt");
    fireEvent.click(button("Remove Linen shirt"));
    fireEvent.click(button("Undo removing Linen shirt"));
    expect(restore.mock.calls).toEqual([[{ ...shirt, quantity: 3 }]]);
    expect(slots("cart-line-title").map((each) => each.textContent)).toEqual([
      "Linen shirt",
      "Mug",
      "Oat bowl",
    ]);
    expect(quantityOf("Linen shirt")).toBe("3");
    expect(total()).toBe("€191.50");
  });

  it("gives back a quantity that wasn't saved yet", async () => {
    const [change, gone] = [later(), later()];
    const restore = vi.fn();
    render(
      <Page
        before={{
          onQuantityChange: () => change.promise,
          onRemove: () => gone.promise,
          onRestore: restore,
        }}
      />,
    );
    plus("Mug");
    plus("Mug");
    fireEvent.click(button("Remove Mug"));
    fireEvent.click(button("Undo removing Mug"));
    expect(quantityOf("Mug")).toBe("3");
    change.resolve();
    gone.resolve();
    await wait(0);
    // It has never left the shop's cart, so nothing has to be put back.
    expect(restore).not.toHaveBeenCalled();
    expect(quantityOf("Mug")).toBe("3");
  });

  it("leaves the shop's sum of a line with the quantity that it was for", async () => {
    const restore = vi.fn();
    // Three at the price of two.
    const three = { ...mug, quantity: 3, total: "25.00" };
    render(<Page start={[three]} before={{ onRestore: restore }} saveDelay={300} />);
    expect(total()).toBe("€25.00");
    fireEvent.click(button("Decrease quantity of Mug"));
    fireEvent.click(button("Decrease quantity of Mug"));
    fireEvent.click(button("Remove Mug"));
    await wait(300);
    fireEvent.click(button("Undo removing Mug"));
    expect(total()).toBe("€12.50");
    await wait(300);
    expect(restore.mock.calls).toEqual([[{ ...mug, quantity: 1 }]]);
    expect(total()).toBe("€12.50");
  });

  it("keeps the room for pictures when the only line with one is taken out", () => {
    render(<Page start={[{ ...shirt, image: "/shirt.jpg" }, mug]} />);
    const room = line("Mug").querySelector("[data-slot=cart-line-image]");
    expect(room).not.toBeNull();
    fireEvent.click(button("Remove Linen shirt"));
    expect(line("Mug").querySelector("[data-slot=cart-line-image]")).toBe(room);
  });

  it("takes a picture of your own in place of an address", () => {
    const drawn = <svg data-testid="drawn" aria-hidden="true" />;
    render(<Page start={[{ ...shirt, image: drawn }, mug]} />);
    expect(line("Linen shirt").querySelector("[data-slot=cart-line-image] svg")).toBe(
      screen.getByTestId("drawn"),
    );
    // The other one has the room, and the drawing for goods without a picture.
    expect(line("Mug").querySelector("[data-slot=cart-line-image]")).not.toBeNull();
  });

  it("puts the line back when it can't be removed", async () => {
    render(<Page before={{ onRemove: () => Promise.reject(new Error("offline")) }} />);
    fireEvent.click(button("Remove Mug"));
    expect(total()).toBe("€130.00");
    await wait(PAUSE);
    expect(quantityOf("Mug")).toBe("1");
    expect(line("Mug")).toHaveTextContent("That wasn't saved.");
    expect(total()).toBe("€142.50");
  });

  it("stays removed, and says so, when it can't be put back", async () => {
    render(<Page before={{ onRestore: () => Promise.reject(new Error("offline")) }} />);
    fireEvent.click(button("Remove Mug"));
    fireEvent.click(button("Undo removing Mug"));
    expect(total()).toBe("€142.50");
    await wait(PAUSE);
    expect(line("Mug")).toHaveTextContent("Mug couldn't be put back");
    expect(total()).toBe("€130.00");
    expect(button("Undo removing Mug")).toBeVisible();
  });

  it("offers no Undo that the page can't do", () => {
    render(<Page onRestore={undefined} />);
    fireEvent.click(button("Remove Mug"));
    expect(line("Mug")).toHaveTextContent("Mug removed");
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
  });

  it("puts the heading of an empty cart one below its title", () => {
    render(<Page start={[]} headingLevel={1} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Cart");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Your cart is empty");
  });

  it("shows the empty state only when no line with Undo is left", () => {
    const { unmount } = render(<Page start={[mug]} actions={<Button>Check out</Button>} />);
    fireEvent.click(button("Remove Mug"));
    expect(cart()).toHaveAccessibleName("Cart, 0 items");
    expect(slot("empty-state")).toBeNull();
    expect(button("Undo removing Mug")).toBeVisible();
    // The next time it is opened.
    unmount();
    render(<Page start={[]} actions={<Button>Check out</Button>} empty={<Button>Go on</Button>} />);
    expect(slot("empty-state")).toHaveTextContent("Your cart is empty");
    expect(button("Go on")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Check out" })).toBeNull();
  });
});

describe("a change from elsewhere", () => {
  const animate = vi.fn<(this: Element, ...args: unknown[]) => void>();
  beforeEach(() => {
    animate.mockReset();
    Element.prototype.animate = animate as never;
  });
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, "animate");
  });
  const marked = () =>
    animate.mock.contexts.map(
      (element) => (element as Element).querySelector("[data-slot=cart-line-title]")?.textContent,
    );

  it("is marked and said, and leaves the focus alone", async () => {
    render(<Page />);
    button("Remove Linen shirt").focus();
    fireEvent.click(button("Another tab"));
    expect(quantityOf("Mug")).toBe("5");
    expect(marked()).toEqual(["Mug"]);
    expect(button("Remove Linen shirt")).toHaveFocus();
    await wait(PAUSE);
    expect(said()).toBe("Your cart has changed: 11 items, total €192.50");
  });

  it("marks what is new, and nothing at the start or after a press here", () => {
    const { rerender } = render(<Cart currency="EUR" locale="en-IE" items={[shirt]} />);
    expect(marked()).toEqual([]);
    rerender(<Cart currency="EUR" locale="en-IE" items={[mug, shirt]} />);
    expect(marked()).toEqual(["Mug"]);
    rerender(<Cart currency="EUR" locale="en-IE" items={[mug, { ...shirt, price: "39.00" }]} />);
    expect(marked()).toEqual(["Mug", "Linen shirt"]);
    animate.mockClear();
    render(<Page start={[bowl]} />);
    plus("Oat bowl");
    expect(marked()).toEqual([]);
  });

  it("marks what was just put in when the cart opens with it", () => {
    render(<Cart currency="EUR" locale="en-IE" items={goods} added="mug" />);
    expect(marked()).toEqual(["Mug"]);
  });

  it("leaves no line behind for what is taken out there", () => {
    render(<Page />);
    fireEvent.click(button("Another tab takes the first out"));
    expect(slots("cart-line")).toHaveLength(2);
    expect(screen.queryByText("Linen shirt removed")).toBeNull();
  });

  it("goes when it is taken out there after an undo here", () => {
    render(<Page start={[mug, bowl]} />);
    fireEvent.click(button("Remove Oat bowl"));
    fireEvent.click(button("Undo removing Oat bowl"));
    fireEvent.click(button("Another tab takes the first out"));
    fireEvent.click(button("Another tab takes the first out"));
    expect(slots("cart-line")).toHaveLength(0);
    expect(slot("empty-state")).not.toBeNull();
  });

  it("hands the focus on when the line that has it goes", () => {
    render(<Page />);
    button("Remove Linen shirt").focus();
    fireEvent.click(button("Another tab takes the first out"));
    expect(line("Mug")).toContainElement(document.activeElement as HTMLElement);
  });
});

describe("where it stands", () => {
  it("draws three lines at the first load, and says what came of it", async () => {
    const { rerender } = render(
      <Cart currency="EUR" locale="en-IE" items={undefined} status="loading" />,
    );
    expect(slots("cart-placeholder-line")).toHaveLength(3);
    expect(cart()).toHaveAttribute("aria-busy", "true");
    expect(cart()).toHaveAccessibleName("Cart");
    expect(cart()).toHaveTextContent("Loading your cart");
    expect(slot("empty-state")).toBeNull();
    rerender(<Cart currency="EUR" locale="en-IE" items={goods} />);
    expect(slots("cart-placeholder-line")).toHaveLength(0);
    expect(slots("cart-line")).toHaveLength(3);
    await wait(PAUSE);
    expect(said()).toBe("Cart, 7 items");
  });

  it("keeps what it has while it is loaded again", () => {
    render(<Page status="loading" />);
    expect(slots("cart-line")).toHaveLength(3);
    expect(slots("cart-placeholder-line")).toHaveLength(0);
    expect(slot("cart-footer")).toHaveAttribute("aria-busy", "true");
  });

  it("takes items that nobody knows yet for a cart that loads", () => {
    render(<Cart currency="EUR" locale="en-IE" items={undefined} />);
    expect(slots("cart-placeholder-line")).toHaveLength(3);
  });

  it("offers another try when it couldn't be loaded, and shows what it has", () => {
    const retry = vi.fn();
    const { rerender } = render(
      <Cart currency="EUR" locale="en-IE" items={undefined} status="error" onRetry={retry} />,
    );
    expect(slot("cart-status")).toHaveTextContent("Your cart couldn't be loaded.");
    expect(slot("empty-state")).toBeNull();
    fireEvent.click(button("Try again"));
    expect(retry).toHaveBeenCalledTimes(1);
    rerender(<Cart currency="EUR" locale="en-IE" items={goods} status="error" />);
    expect(slots("cart-line")).toHaveLength(3);
    expect(slot("cart-status")).toHaveTextContent("couldn't be loaded");
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });
});

const drawLine = (item: CartItem, own: CartListLine) => (
  <CartLine {...own.lineProps}>
    <em>{item.name}</em>
    <CartLineQuantity {...own.quantityProps} />
    <CartLineRemove {...own.removeProps} />
    <CartLinePrice {...own.priceProps} />
    <span data-slot="own">
      {own.quantity} {own.failed ? own.message : ""}
    </span>
  </CartLine>
);

describe("its parts", () => {
  it("lets the page draw a line, with all that the cart does", async () => {
    render(
      <Page before={{ onQuantityChange: () => Promise.reject(new Error("offline")) }}>
        <CartList>{drawLine}</CartList>
      </Page>,
    );
    expect(slots("own").map((each) => each.textContent?.trim())).toEqual(["2", "1", "4"]);
    plus("Mug");
    expect(slots("own")[1]).toHaveTextContent("2");
    await wait(0);
    expect(slots("own")[1]).toHaveTextContent("1 That wasn't saved.");
    fireEvent.click(button("Remove Mug"));
    expect(button("Undo removing Mug")).toBeVisible();
  });

  it("draws the usual line where the page's function returns undefined", () => {
    render(
      <Page>
        <CartList>
          {(item, own) =>
            item.id === "mug" ? <CartLine {...own.lineProps}>A gift</CartLine> : undefined
          }
        </CartList>
      </Page>,
    );
    expect(slots("cart-line").map((each) => each.textContent)).toEqual([
      expect.stringContaining("€98.00"),
      "A gift",
      expect.stringContaining("€32.00"),
    ]);
  });

  it("keeps its lines, what isn't saved yet and the focus when a part before them comes or goes", () => {
    const page = (news: boolean) => (
      <Page onQuantityChange={never}>
        {news && <CartStatus>One price has changed.</CartStatus>}
        <CartHeader />
        <CartList />
        <CartFooter />
      </Page>
    );
    const { rerender } = render(page(false));
    plus("Mug");
    button("Increase quantity of Mug").focus();
    const before = line("Mug");
    for (const news of [true, false]) {
      rerender(page(news));
      expect(line("Mug")).toBe(before);
      expect(quantityOf("Mug")).toBe("2");
      expect(button("Increase quantity of Mug")).toHaveFocus();
    }
  });

  it("groups what belongs together, and leaves out a group without lines", () => {
    render(
      <Page>
        <CartGroup
          label="Fennmark"
          description="Arrives Friday"
          filter={(item) => item.id !== "mug"}
        />
        <CartGroup label="Pellwick" filter={(item) => item.id === "mug"}>
          <CartList />
          <p>From Bristol</p>
        </CartGroup>
        <CartGroup label="Nobody" filter={() => false} />
      </Page>,
    );
    const group = screen.getByRole("group", { name: "Fennmark" });
    expect(within(group).getByRole("heading", { level: 3 })).toHaveTextContent("Fennmark");
    expect(group).toHaveTextContent("Arrives Friday");
    expect(within(group).getAllByRole("listitem")).toHaveLength(2);
    const other = screen.getByRole("group", { name: "Pellwick" });
    expect(within(other).getAllByRole("listitem")).toHaveLength(1);
    expect(other).toHaveTextContent("From Bristol");
    expect(screen.queryByText("Nobody")).toBeNull();
    fireEvent.click(button("Remove Mug"));
    expect(other).toHaveTextContent("Mug removed");
  });

  it("keeps what is saved for later out of the total", async () => {
    const [move, remove] = [vi.fn(() => Promise.resolve()), vi.fn()];
    render(
      <Page start={[mug]} itemActions={(item) => <button type="button">Save {item.name}</button>}>
        <CartHeader />
        <CartList />
        <CartFooter />
        <CartSaved items={[bowl, shirt]} onMoveToCart={move} onRemove={remove} />
      </Page>,
    );
    expect(total()).toBe("€12.50");
    expect(screen.getByRole("button", { name: "Save Mug" })).toBeVisible();
    const saved = screen.getByRole("group", { name: "Saved for later" });
    expect(within(saved).getAllByRole("listitem")).toHaveLength(2);
    expect(within(saved).queryByRole("textbox")).toBeNull();
    fireEvent.click(within(saved).getByRole("button", { name: "Move to cart, Oat bowl" }));
    expect(move.mock.calls).toEqual([["bowl"]]);
    fireEvent.click(within(saved).getByRole("button", { name: "Remove Linen shirt" }));
    expect(remove.mock.calls).toEqual([["shirt-m"]]);
    expect(saved).toHaveTextContent("Linen shirt removed");
    await wait(0);
  });

  it("hands the footer's figures to the page that draws them itself", () => {
    render(
      <Page total="135.50" before={{ onRemove: () => later().promise }}>
        <CartList />
        <CartFooter>
          {({ count, goods: sum, total: all, busy }) => (
            <p>
              {count} | {sum} | {all} | {String(busy)}
            </p>
          )}
        </CartFooter>
      </Page>,
    );
    expect(slot("cart-footer")).toHaveTextContent("7 | 142.50 | 135.50 | false");
    expect(slot("cart-total")).toBeNull();
    // Until the shop has a new total, the change is taken off the old one.
    fireEvent.click(button("Remove Mug"));
    expect(slot("cart-footer")).toHaveTextContent("6 | 130.00 | 123.00 | true");
  });

  it("says something about the whole cart above its lines", () => {
    render(
      <Page>
        <CartHeader>
          <CartTitle>Your bag</CartTitle>
        </CartHeader>
        <CartStatus tone="warning">One price has changed.</CartStatus>
        <CartList />
        <CartEmpty />
      </Page>,
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Your bag 7 items");
    expect(slot("cart-status")).toHaveTextContent("One price has changed.");
    expect(slot("empty-state")).toBeNull();
  });
});

describe("many lines", () => {
  const many = Array.from({ length: 1000 }, (_, i) => ({
    ...mug,
    id: `mug-${i}`,
    name: `Mug ${i}`,
  }));
  const drawn = vi.fn();
  const count = (item: CartItem, own: CartListLine) => {
    drawn(item.id);
    return (
      <CartLine {...own.lineProps}>
        <button type="button" onClick={() => own.setQuantity(own.quantity + 1)}>
          More {item.name}
        </button>
        <CartLinePrice {...own.priceProps} />
      </CartLine>
    );
  };

  it("draws the one that changes, and not all of them", async () => {
    render(
      <Page start={many}>
        <CartList>{count}</CartList>
        <CartFooter />
      </Page>,
    );
    drawn.mockClear();
    fireEvent.click(screen.getByText("More Mug 500"));
    expect(total()).toBe("€12,512.50");
    expect(new Set(drawn.mock.calls.flat())).toEqual(new Set(["mug-500"]));
  }, 60_000);
});

describe("on a server", () => {
  const page = (
    <Cart currency="EUR" locale="en-IE" items={goods} actions={<Button>Check out</Button>} />
  );

  it("has the lines, the count and the total in its HTML, and wakes without a difference", () => {
    const html = renderToString(page);
    expect(html).toContain("Cart, 7 items");
    expect(html).toContain("€142.50");
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = document.createElement("div");
    root.innerHTML = html;
    document.body.append(root);
    act(() => {
      hydrateRoot(root, <StrictMode>{page}</StrictMode>);
    });
    expect(errors).not.toHaveBeenCalled();
    expect(root.querySelectorAll("[data-slot=cart-line]")).toHaveLength(3);
    root.remove();
  });
});

it.each([
  ["filled", <Page key="a" actions={<Button>Check out</Button>} />],
  ["in a panel", <Page key="b" layout="panel" density="compact" />],
  ["empty", <Page key="c" start={[]} />],
  ["loading", <Cart key="d" currency="EUR" items={undefined} status="loading" />],
  ["failed", <Cart key="e" currency="EUR" items={undefined} status="error" onRetry={() => {}} />],
])("has no accessibility problems: %s", async (_, page) => {
  vi.useRealTimers();
  const { container } = render(page);
  await expectNoA11yViolations(container);
});
