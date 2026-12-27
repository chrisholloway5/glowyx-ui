// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { sampleProducts, useBuyBox } from "glowyx-ui";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { ProductPage } from "./product-page";
import * as data from "./product-page-data";
// Fetched with the first press. Here it is ready, or a busy computer would load it within a test's wait.
import "./product-page-sizes";

afterEach(cleanup);
let page = 0;
beforeEach(() => {
  // An address is written a moment later, so each test has a page of its own.
  page += 1;
  history.replaceState(null, "", `/goods/rain-coat-${page}`);
});

const { product, labels, successor } = data;

testSectionContract(ProductPage, {
  looks: [{ successor: { name: "Feldjacke", href: "/goods/field-jacket" } }],
  optional: { trail: null, note: null, guide: null, delivery: null, promises: [] },
  data,
  level: 1,
  changing: [
    // It comes once the button is out of sight, and here everything is.
    "[data-slot=sticky-buy-bar]",
    // The minutes that are left when the script arrives.
    "[data-slot=delivery-estimate-left]",
    // The thumbnails become tabs, and the number the name of its field.
    "[data-slot=image-gallery], [data-slot=quantity-stepper]",
  ].join(),
  later: [
    // What the drawings and the clock are told, and nobody reads.
    ...product.pictures.flatMap((photo) => ("color" in photo && photo.color) || []),
    data.timeZone,
    // The other colours' pictures, and what Product Details says of it.
    ...textsIn(product.pictures.slice(5)),
    ...textsIn([product.facts, product.care, product.description, data.guide]),
  ],
});

const thing = (id: string) => {
  const found = sampleProducts.find((one) => one.id === id);
  if (!found) throw new Error(`There is no ${id}`);
  return found;
};
const size = (name: string | RegExp) => screen.getByRole("radio", { name });
const group = (name: string) => screen.getByRole("radiogroup", { name: new RegExp(name) });
/** The button on the page, and not the one in the bar, which comes at once where nothing has a place. */
const button = (name: RegExp) => {
  const row = document.querySelector<HTMLElement>("[data-slot=buy-box-action]");
  if (!row) throw new Error("There is no way into the cart");
  return within(row).getByRole("button", { name });
};
const add = () => button(/^(Add to cart|Choose a size)/);
const notify = () => button(/^Tell me when it is back/);

describe("what people choose", () => {
  it("shows the sizes as a group of buttons, with those that are sold out", () => {
    render(<ProductPage />);
    const sizes = within(group("Size")).getAllByRole("radio");
    expect(sizes).toHaveLength(5);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(size("XS, sold out")).toBeDefined();
  });

  it("changes the pictures, the price and the address with the colour, and keeps the size", async () => {
    const user = userEvent.setup();
    const reduced = {
      ...product,
      variants: product.variants.map((one) =>
        one.options.Colour === "harbour" ? { ...one, price: "99.00", was: "129.00" } : one,
      ),
    };
    render(<ProductPage product={reduced} />);
    await user.click(size("M"));
    expect(screen.getAllByRole("img", { name: /in moss/ }).length).toBeGreaterThan(0);
    await user.click(size("Harbour blue"));
    expect(screen.queryAllByRole("img", { name: /in moss/ })).toHaveLength(0);
    expect(screen.getAllByRole("img", { name: /in harbour blue/ }).length).toBeGreaterThan(0);
    expect(screen.getByText(/Lowest price in the last 30 days: €129\.00/)).toBeDefined();
    await waitFor(() => expect(location.search).toBe("?colour=harbour"));
    expect(size("M").getAttribute("aria-checked")).toBe("true");
    // The one it begins with needs no words in the address.
    await user.click(size("Moss"));
    await waitFor(() => expect(location.search).toBe(""));
  });

  it("begins with the colour of the address, on the server too", () => {
    const html = renderToString(<ProductPage search="?colour=pine&from=letter" />);
    expect(html).toContain("in pine");
    expect(html).not.toContain("in moss");
    expect(renderToString(<ProductPage search="?colour=nonsense" />)).toContain("in moss");
  });

  it("says that a link led to a colour that is gone, until one is chosen", async () => {
    expect(renderToString(<ProductPage search="?colour=clay" />)).toContain("led to isn&#x27;t");
    expect(renderToString(<ProductPage search="?colour=pine" />)).not.toContain("led to isn");
    history.replaceState(null, "", "?colour=clay");
    const user = userEvent.setup();
    render(<ProductPage />);
    expect(screen.getByText(labels.oldLink)).toBeDefined();
    // The one that is chosen already is an answer too.
    await user.click(size("M"));
    expect(screen.queryByText(labels.oldLink)).toBeNull();
  });

  it("says so when there is no picture of what is chosen", async () => {
    const user = userEvent.setup();
    const pictures = product.pictures.filter(({ shows }) => shows?.Colour === "moss");
    render(<ProductPage product={{ ...product, pictures }} />);
    expect(screen.queryByText(labels.otherPhoto)).toBeNull();
    await user.click(size("Harbour blue"));
    expect(screen.getByText(labels.otherPhoto)).toBeDefined();
    await user.click(size("Moss"));
    expect(screen.queryByText(labels.otherPhoto)).toBeNull();
  });

  it("says how few there are in your own words", async () => {
    const user = userEvent.setup();
    const few = product.variants.find(
      ({ options, stock }) => options.Colour === "moss" && stock === 2,
    );
    render(<ProductPage labels={{ options: { few: (count) => `noch ${count} Stück` } }} />);
    await user.click(size(few?.options.Size ?? ""));
    await waitFor(() => expect(document.body.textContent).toContain("noch 2 Stück"));
  });

  it("has all that one needs to know in the server's page, the name before the pictures", () => {
    document.body.innerHTML = renderToString(<ProductPage />);
    const name = screen.getByRole("heading", { level: 1, name: "Rain coat" });
    const [picture] = screen.getAllByRole("img", { name: /in moss/ });
    expect(name.compareDocumentPosition(picture as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(within(group("Size")).getAllByRole("radio")).toHaveLength(5);
    expect(document.body.textContent).toMatch(/€129\.00.*Arrives Thursday/);
    expect(add().textContent).toContain("Choose a size");
    document.body.innerHTML = "";
  });

  it("takes a size from the guide, which marks those that are sold out", async () => {
    const user = userEvent.setup();
    render(<ProductPage />);
    await user.click(screen.getByRole("button", { name: labels.guide }));
    const guide = await screen.findByRole("dialog", { name: "Sizes, Rain coat" });
    expect(within(guide).getAllByText(labels.sizes.soldOut)).toHaveLength(1);
    await user.click(within(guide).getByRole("button", { name: /^S\b/ }));
    expect(size("S").getAttribute("aria-checked")).toBe("true");
    expect(add().textContent).toContain("Add to cart");
  });
});

describe("the way into the cart", () => {
  it("leads to the size that is missing, and then adds what is chosen", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn(async () => {});
    render(<ProductPage onAdd={onAdd} />);
    await user.click(add());
    expect(onAdd).not.toHaveBeenCalled();
    expect(group("Size").contains(document.activeElement)).toBe(true);
    await user.click(size("L"));
    await user.click(screen.getByRole("button", { name: "One more, Rain coat" }));
    await user.click(add());
    expect(onAdd).toHaveBeenCalledWith({
      variant: expect.objectContaining({ id: "rain-coat-moss-l" }),
      quantity: 2,
    });
    expect((await screen.findAllByText(labels.action.added)).length).toBeGreaterThan(0);
  });

  it("says below the button why it wasn't added, and keeps the choice", async () => {
    const user = userEvent.setup();
    const error = "Somebody was faster.";
    render(<ProductPage onAdd={async () => ({ error })} />);
    await user.click(size("M"));
    await user.click(add());
    expect((await screen.findAllByText(error)).length).toBeGreaterThan(0);
    expect(size("M").getAttribute("aria-checked")).toBe("true");
  });

  it("offers to write when what is sold out is back", async () => {
    const user = userEvent.setup();
    const onNotify = vi.fn(async () => {});
    render(<ProductPage onNotify={onNotify} />);
    await user.click(size("XS, sold out"));
    expect(screen.queryByText(/Arrives/)).toBeNull();
    await user.click(notify());
    await user.type(await screen.findByRole("textbox", { name: "Your email" }), "ida@example.com");
    await user.click(notify());
    expect(onNotify).toHaveBeenCalledWith({
      variant: expect.objectContaining({ id: "rain-coat-moss-xs" }),
      email: "ida@example.com",
    });
  });

  it("promises no message while nothing notes the address", async () => {
    const user = userEvent.setup();
    render(<ProductPage />);
    await user.click(size("XS, sold out"));
    await user.click(notify());
    await user.type(await screen.findByRole("textbox", { name: "Your email" }), "ida@example.com");
    await user.click(notify());
    expect((await screen.findAllByText(labels.box.sample)).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain("We will write to");
  });
});

describe("other products", () => {
  it("says what a kilogram costs, where that belongs to the price", () => {
    const food = sampleProducts.find(({ unit }) => unit);
    if (!food?.unit) throw new Error("Nothing is sold by weight");
    render(<ProductPage product={food} />);
    expect(screen.getByRole("region", { name: food.name }).textContent).toContain(
      `${Number(food.unit.price).toFixed(2)}`,
    );
  });

  it("shows no options for a thing of one kind, and buys it at once", async () => {
    const user = userEvent.setup();
    const single = sampleProducts.find(
      ({ options, variants }) => options.length === 0 && variants[0]?.available,
    );
    if (!single) throw new Error("Each has options");
    const onAdd = vi.fn(async () => {});
    render(<ProductPage product={single} onAdd={onAdd} />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    await user.click(add());
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it("leads on from one that isn't sold any more", () => {
    expect(successor).toBeNull();
    render(<ProductPage successor={{ name: "Field jacket", href: "/goods/field-jacket" }} />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryByRole("button", { name: /cart/ })).toBeNull();
    expect(document.body.textContent).not.toContain("€");
    expect(screen.getByRole("link", { name: "See the Field jacket" }).getAttribute("href")).toBe(
      "/goods/field-jacket",
    );
  });

  it("tells what stands below what is chosen", async () => {
    const user = userEvent.setup();
    render(
      <ProductPage product={thing("rain-coat")}>
        <Chosen />
      </ProductPage>,
    );
    await user.click(size("S"));
    expect(screen.getByTestId("chosen").textContent).toBe("Moss, S");
  });
});

function Chosen() {
  return <p data-testid="chosen">{useBuyBox().names.join(", ")}</p>;
}

describe("without a network", () => {
  // Last in this file: from a `doMock` on vitest answers each fetch itself, on a busy computer after seconds.
  it("says so when the guide can't be fetched, and fetches it with the next press", async () => {
    const fetched = () =>
      act(async () => void (await import("./product-page-sizes").catch(() => {})));
    vi.doMock("./product-page-sizes", () => {
      throw new Error("offline");
    });
    // It counts from the first fetch after it.
    await fetched();
    const user = userEvent.setup();
    render(<ProductPage />);
    const guide = screen.getByRole("button", { name: labels.guide });
    await user.click(guide);
    await fetched();
    expect(await screen.findByText(labels.guideLost)).toBeTruthy();
    vi.doUnmock("./product-page-sizes");
    await fetched();
    await user.click(guide);
    await fetched();
    expect(await screen.findByRole("dialog", { name: "Sizes, Rain coat" })).toBeTruthy();
    expect(screen.queryByText(labels.guideLost)).toBeNull();
  });
});
