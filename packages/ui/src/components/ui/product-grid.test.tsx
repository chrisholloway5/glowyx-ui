import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import { ProductCard, ProductCardBody, ProductCardTitle } from "./product-card.js";
import {
  ProductGrid,
  ProductGridCount,
  ProductGridEmpty,
  ProductGridItem,
  ProductGridMore,
  type ProductGridMoreProps,
  type ProductGridProps,
  ProductGridWide,
} from "./product-grid.js";

const namesOf = (count: number, from = 1) =>
  Array.from({ length: count }, (_, index) => `Chair ${index + from}`);

const drawn = vi.fn();
function Card({ name }: { name: string }) {
  drawn(name);
  return (
    <ProductCard>
      <ProductCardBody>
        <ProductCardTitle href={`#${name}`}>{name}</ProductCardTitle>
      </ProductCardBody>
    </ProductCard>
  );
}

const itemsOf = (names: readonly string[]) =>
  names.map((name) => (
    <ProductGridItem key={name}>
      <Card name={name} />
    </ProductGridItem>
  ));

const grid = (count = 3, props: Omit<ProductGridProps, "children"> = {}) => (
  <ProductGrid aria-label="Chairs" {...props}>
    {itemsOf(namesOf(count))}
  </ProductGrid>
);

/** A shop that brings `step` more with each answer. */
function Shop({
  total = 6,
  step = 2,
  answer = async () => {},
  hasEnd = true,
  ...props
}: Partial<ProductGridMoreProps> & {
  step?: number;
  answer?: () => Promise<void>;
  /** Whether the page leaves the button there when all are loaded. */
  hasEnd?: boolean;
}) {
  const [loaded, setLoaded] = useState(2);
  const hasMore = loaded < Number(total);
  return (
    <>
      <ProductGridCount data-testid="count" loaded={loaded} total={total} />
      <ProductGrid
        aria-label="Chairs"
        more={
          (hasMore || hasEnd) && (
            <ProductGridMore
              hasMore={hasMore}
              loaded={loaded}
              total={total}
              onLoadMore={async () => {
                await answer();
                setLoaded((last) => Math.min(last + step, Number(total)));
              }}
              {...props}
            />
          )
        }
      >
        {itemsOf(namesOf(loaded))}
      </ProductGrid>
    </>
  );
}

/** Things kept for later, which can be taken away. */
function Saved({ start = 3 }: { start?: number }) {
  const [names, setNames] = useState(namesOf(start));
  return (
    <ProductGrid
      aria-label="Saved"
      empty={
        <ProductGridEmpty>
          <Button onClick={() => setNames(namesOf(start))}>Bring them back</Button>
        </ProductGridEmpty>
      }
    >
      {names.map((name) => (
        <ProductGridItem key={name}>
          <Button onClick={() => setNames((last) => last.filter((each) => each !== name))}>
            {`Remove ${name}`}
          </Button>
        </ProductGridItem>
      ))}
    </ProductGrid>
  );
}

/** Nothing at first, and three products half a second after the button. */
function Filtered() {
  const [names, setNames] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const all = () => {
    setBusy(true);
    setTimeout(() => {
      setNames(namesOf(3));
      setBusy(false);
    }, 500);
  };
  return (
    <ProductGrid busy={busy} empty={<Button onClick={all}>All</Button>}>
      {itemsOf(names)}
    </ProductGrid>
  );
}

const list = () => screen.getByRole("list");
const items = () => within(list()).queryAllByRole("listitem");
const button = (name?: string) => screen.getByRole("button", name ? { name } : {});
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
const tracks = () => list().style.getPropertyValue("--glowyx-product-grid-columns");
const said = () =>
  [...document.querySelectorAll("[data-slot=announcer]")]
    .map((region) => region.textContent)
    .filter(Boolean);
/** In small steps: what React draws on the way has timers of its own. */
const wait = async (ms = 0) => {
  for (let passed = 0; passed <= ms; passed += 100) {
    await act(() => vi.advanceTimersByTimeAsync(passed === 0 ? 0 : 100));
  }
};

beforeEach(() => {
  vi.useFakeTimers();
  drawn.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("ProductGrid", () => {
  it("is a named list with a product in each item", () => {
    render(grid(3));
    expect(screen.getByRole("list", { name: "Chairs" })).toBeVisible();
    expect(items()).toHaveLength(3);
    expect(within(items()[1] as HTMLElement).getByRole("article")).toHaveAccessibleName("Chair 2");
    expect(list()).not.toHaveAttribute("aria-busy");
  });

  it("gives the root what is its own, and the name to the list", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <>
        <h2 id="chairs">All chairs</h2>
        <ProductGrid ref={ref} className="mt-4" id="grid" aria-labelledby="chairs">
          {itemsOf(["Stool"])}
        </ProductGrid>
      </>,
    );
    const root = container.querySelector("#grid");
    expect(ref.current).toBe(root);
    expect(root).toHaveClass("mt-4");
    expect(root).toHaveAttribute("data-slot", "product-grid");
    expect(root).not.toHaveAttribute("aria-labelledby");
    expect(list()).toHaveAccessibleName("All chairs");
  });

  it("has as many columns as fit, at most five, or as many as it is told", () => {
    const { rerender } = render(grid(3));
    expect(tracks()).toContain("auto-fill");
    expect(tracks()).toContain("13.75rem");
    expect(tracks()).toContain("/ 5");
    rerender(grid(3, { minColumn: 160, maxColumns: 3 }));
    expect(tracks()).toContain("10rem");
    expect(tracks()).toContain("/ 3");
    rerender(grid(3, { density: "compact" }));
    expect(tracks()).toContain("max(7rem, min(11.25rem");
    rerender(grid(3, { columns: 4 }));
    expect(tracks()).toBe("repeat(4, minmax(0, 1fr))");
    // What is no count changes nothing.
    rerender(grid(3, { columns: 0, maxColumns: Number.NaN, minColumn: -1 }));
    expect(tracks()).toContain("13.75rem");
    expect(tracks()).toContain("/ 5");
  });

  it("lets a wide item span two columns only where there are more than two", () => {
    const wide = (props: ProductGridProps) => (
      <ProductGrid {...props}>
        <ProductGridItem>One</ProductGridItem>
        <ProductGridWide>Banner</ProductGridWide>
        <ProductGridWide span="row">Row</ProductGridWide>
      </ProductGrid>
    );
    const { rerender } = render(wide({}));
    expect(items().map((item) => item.dataset.span)).toEqual([undefined, "2", "row"]);
    expect(items()[1]).toHaveClass("col-span-full");
    // From the first of the steps on at which there surely are two.
    expect(list().className).toContain("@[30rem]/product-grid:*:data-[span='2']:col-span-2");
    rerender(wide({ density: "compact" }));
    expect(list().className).toContain("@[16rem]/product-grid:*:data-[span='2']:col-span-2");
    rerender(wide({ minColumn: 320 }));
    expect(list().className).toContain("@[42rem]/product-grid:*:data-[span='2']:col-span-2");
    for (const props of [{ columns: 2 }, { maxColumns: 2 }, { view: "list" }] as const) {
      rerender(wide(props));
      expect(list().className).not.toContain("col-span-2");
    }
    rerender(wide({ columns: 3 }));
    expect(list().className).toContain(" *:data-[span='2']:col-span-2");
  });

  it("has placeholders for the first products, which nobody hears", () => {
    const more = <p>More</p>;
    const { rerender } = render(
      <ProductGrid aria-label="Chairs" loading more={more}>
        {[]}
      </ProductGrid>,
    );
    expect(document.querySelectorAll("[data-slot=product-card-skeleton]")).toHaveLength(8);
    expect(items()).toHaveLength(0);
    expect(list()).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading products")).toHaveClass("sr-only");
    expect(screen.queryByText("More")).toBeNull();
    expect(screen.queryByText("No products found")).toBeNull();

    rerender(
      <ProductGrid loading placeholders={3} placeholder={<i data-testid="own" />} view="list" />,
    );
    expect(screen.getAllByTestId("own")).toHaveLength(3);

    rerender(grid(2, { loading: true, more }));
    expect(slot("product-grid-placeholder")).toBeNull();
    expect(items()).toHaveLength(2);
    expect(list()).not.toHaveAttribute("aria-busy");
    expect(screen.getByText("More")).toBeVisible();
  });

  it("keeps the products while others are on their way, and lets nobody use them", async () => {
    const more = <Button>More</Button>;
    const { rerender } = render(grid(3, { more }));
    const before = items();
    const root = slot("product-grid");
    rerender(grid(3, { more, busy: true }));
    expect(items()).toEqual(before);
    expect(list()).toHaveAttribute("aria-busy", "true");
    expect(list().closest("[inert]")).not.toBeNull();
    expect(button("More").closest("[inert]")).not.toBeNull();
    // A quick answer changes nothing that can be seen.
    expect(slot("loading-overlay-veil")).toBeNull();
    await wait(400);
    expect(root).toContainElement(slot("loading-overlay-veil"));
    expect(said()).toEqual(["Updating the products"]);

    rerender(grid(1, { more }));
    await wait(1000);
    expect(items()).toHaveLength(1);
    expect(list()).not.toHaveAttribute("aria-busy");
    expect(list().closest("[inert]")).toBeNull();
    expect(slot("loading-overlay-veil")).toBeNull();
  });

  it("draws no card again when it becomes busy", async () => {
    const cards = itemsOf(namesOf(100));
    const { rerender } = render(<ProductGrid>{cards}</ProductGrid>);
    expect(drawn).toHaveBeenCalledTimes(100);
    rerender(<ProductGrid busy>{cards}</ProductGrid>);
    await wait(400);
    rerender(<ProductGrid view="list">{cards}</ProductGrid>);
    await wait(400);
    expect(drawn).toHaveBeenCalledTimes(100);
  });

  it("says what to do without a product, but not when the page opens so", async () => {
    const { unmount } = render(<ProductGrid more="More">{[]}</ProductGrid>);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByRole("heading", { level: 3, name: "No products found" })).toBeVisible();
    expect(screen.queryByText("More")).toBeNull();
    await wait(1000);
    expect(said()).toEqual([]);
    unmount();

    render(grid(2)).rerender(<ProductGrid aria-label="Chairs">{null}</ProductGrid>);
    await wait(1000);
    expect(said()).toEqual(["No products found. Take a filter away, or look for something else."]);
  });

  it("takes an empty part of the page's own, or none", () => {
    const { rerender } = render(<ProductGrid empty={<p>Nothing on sale today</p>} />);
    expect(screen.getByText("Nothing on sale today")).toBeVisible();
    rerender(<ProductGrid empty={null} />);
    expect(slot("loading-overlay-content")).toBeEmptyDOMElement();
  });

  it("goes on with the product in the place of one that was taken away", async () => {
    render(<Saved />);
    const press = async (name: string) => {
      const target = button(name);
      act(() => target.focus());
      fireEvent.click(target);
      await wait();
    };
    await press("Remove Chair 2");
    expect(items()[1]).toHaveFocus();
    expect(items()[1]).toHaveTextContent("Remove Chair 3");
    await press("Remove Chair 3");
    expect(items()[0]).toHaveFocus();
    await press("Remove Chair 1");
    expect(slot("product-grid")).toHaveFocus();
    await press("Bring them back");
    expect(items()[0]).toHaveFocus();
    // Nothing that Tab doesn't reach keeps a place in its order.
    act(() => button("Remove Chair 1").focus());
    expect(items()[0]).not.toHaveAttribute("tabindex");
  });

  it("goes on with the first product when a button without any brings some", async () => {
    render(<Filtered />);
    act(() => button("All").focus());
    fireEvent.click(button("All"));
    await wait(100);
    expect(slot("product-grid")).toHaveFocus();
    await wait(500);
    expect(items()).toHaveLength(3);
    expect(items()[0]).toHaveFocus();
  });

  it("is the same on a server", async () => {
    const page = (
      <StrictMode>
        <Shop />
      </StrictMode>
    );
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(page);
    expect(container.querySelectorAll("li")).toHaveLength(2);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    let root: ReturnType<typeof hydrateRoot> | undefined;
    act(() => {
      root = hydrateRoot(container, page, { onRecoverableError });
    });
    await wait(1000);
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
    act(() => root?.unmount());
    container.remove();
  });

  it("has no accessibility violations", async () => {
    vi.useRealTimers();
    const { container, rerender } = render(<Shop />);
    await expectNoA11yViolations(container);
    rerender(<ProductGrid aria-label="Chairs" loading />);
    await expectNoA11yViolations(container);
    rerender(<ProductGrid aria-label="Chairs" />);
    await expectNoA11yViolations(container);
  });
});

describe("ProductGridMore", () => {
  it("brings the next ones, and takes a keyboard to the first of them", async () => {
    render(<Shop />);
    expect(screen.getByRole("group", { name: "2 of 6 products" })).toContainElement(
      button("Show more products"),
    );
    act(() => button().focus());
    fireEvent.click(button(), { detail: 0 });
    await wait(1000);
    expect(items()).toHaveLength(4);
    expect(items()[2]).toHaveFocus();
    // Once, though the count above the grid has changed too.
    expect(said()).toEqual(["2 more products, 4 of 6 products"]);
  });

  it("leaves the focus of a pointer where it is, until all are there", async () => {
    render(<Shop />);
    act(() => button().focus());
    fireEvent.click(button(), { detail: 1 });
    await wait(1000);
    expect(button("Show more products")).toHaveFocus();
    fireEvent.click(button(), { detail: 1 });
    await wait(1000);
    expect(items()).toHaveLength(6);
    expect(screen.queryByRole("button")).toBeNull();
    expect(items()[4]).toHaveFocus();
    expect(screen.getByText("That's all of them")).toBeVisible();
    expect(screen.getByRole("group", { name: "6 products" })).toBeVisible();
  });

  it("goes on with the first new one when the page takes the button away", async () => {
    render(<Shop total={4} hasEnd={false} />);
    act(() => button().focus());
    fireEvent.click(button(), { detail: 0 });
    await wait(1000);
    expect(screen.queryByRole("button")).toBeNull();
    expect(items()[2]).toHaveFocus();
  });

  it("keeps what is there after an error, and offers another try", async () => {
    const answer = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
    render(<Shop answer={answer} />);
    fireEvent.click(button());
    await wait(500);
    expect(items()).toHaveLength(2);
    expect(screen.getByRole("alert")).toHaveTextContent("The next products didn't load.");
    fireEvent.click(button("Try again"));
    await wait(500);
    expect(items()).toHaveLength(4);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("draws nothing where all were there from the start", () => {
    const more = (hasMore: boolean, resetKey: string) => (
      <ProductGridMore
        onLoadMore={async () => {}}
        loaded={8}
        total={hasMore ? 20 : 8}
        hasMore={hasMore}
        resetKey={resetKey}
      />
    );
    const { container, rerender } = render(more(false, "sale"));
    expect(container).toBeEmptyDOMElement();
    rerender(more(true, "all"));
    expect(button("Show more products")).toBeVisible();
    // The last page of the same list still says that this is all.
    rerender(more(false, "all"));
    expect(screen.getByText("That's all of them")).toBeVisible();
    rerender(more(false, "stools"));
    expect(container).toBeEmptyDOMElement();
  });

  it("takes words of another language", () => {
    render(
      <ProductGridMore
        onLoadMore={async () => {}}
        hasMore
        loaded={24}
        total={312}
        labels={{ load: "Mehr zeigen", count: (loaded, total) => `${loaded} von ${total}` }}
      />,
    );
    expect(button("Mehr zeigen")).toBeVisible();
    expect(screen.getByRole("group", { name: "24 von 312" })).toBeVisible();
  });
});

describe("ProductGridCount", () => {
  const count = (loaded?: number, total?: number) => (
    <ProductGridCount data-testid="count" loaded={loaded} total={total} />
  );
  const text = () => screen.getByTestId("count").textContent;

  it("counts what is there, and what there is", () => {
    const { rerender } = render(count(24, 312));
    expect(text()).toBe("24 of 312 products");
    for (const [loaded, total, expected] of [
      [1200, 13_000, "1,200 of 13,000 products"],
      [312, 312, "312 products"],
      [1, 1, "1 product"],
      [1, 12, "1 of 12 products"],
      [0, 0, "No products"],
      [24, undefined, "24 products"],
    ] as const) {
      rerender(count(loaded, total));
      expect(text()).toBe(expected);
    }
  });

  it("says a change of filters once, and nothing when the page opens", async () => {
    const { rerender } = render(count(24, 312));
    await wait(1000);
    expect(said()).toEqual([]);
    rerender(count(24, 30));
    await wait(100);
    rerender(count(7, 7));
    await wait(1000);
    expect(said()).toEqual(["7 products"]);
  });

  it("says a filter that fills the first page as well", async () => {
    const { rerender } = render(count(24, 312));
    rerender(count(24, 96));
    await wait(1000);
    expect(said()).toEqual(["24 of 96 products"]);
  });

  it("leaves to others what they say", async () => {
    const { rerender } = render(count(24, 312));
    // Loaded in addition: the button says so.
    rerender(count(48, 312));
    await wait(1000);
    expect(said()).toEqual([]);
    // None: the empty part says so.
    rerender(count(0, 0));
    await wait(1000);
    expect(said()).toEqual([]);
    rerender(count(24, 312));
    await wait(1000);
    expect(said()).toEqual(["24 of 312 products"]);
  });

  it("has a placeholder until it knows, and then says it", async () => {
    const { rerender } = render(count());
    expect(slot("skeleton")).not.toBeNull();
    expect(slot("product-grid-count-loading")).toHaveAttribute("aria-hidden", "true");
    rerender(count(24, 312));
    expect(slot("skeleton")).toBeNull();
    await wait(1000);
    expect(said()).toEqual(["24 of 312 products"]);
  });
});
