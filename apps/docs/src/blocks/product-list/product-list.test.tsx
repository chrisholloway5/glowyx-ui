// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { sampleProducts } from "glowyx-ui";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { ProductList } from "./product-list";
import * as data from "./product-list-data";
import { countWith, find, fitting, groupsFrom, stopsUpTo, strictest } from "./product-list-filter";

afterEach(cleanup);
let page = 0;
beforeEach(() => {
  // An address is written a moment later, so each test has a page of its own.
  page += 1;
  history.replaceState(null, "", `/list-${page}`);
});

const words = data.labels;

testSectionContract(ProductList, {
  looks: [{ look: "boards" }, { filters: "drawer" }],
  optional: { description: null, trail: null },
  data,
  later: [
    // A list shows a product's name and maker, and its own page the rest.
    ...textsIn(data.products.map(({ name, maker, ...rest }) => rest)),
    // What comes with the next presses.
    ...textsIn(data.products.slice(data.step).map(({ name, maker }) => [name, maker])),
  ],
});

const clothes = sampleProducts.filter(({ category }) => category === "clothes");
const both = groupsFrom(clothes, ["Size", "Colour"]);
const ids = (found: readonly { product: { id: string } }[]) => found.map((one) => one.product.id);

describe("the filters", () => {
  it("make their groups from the products, each value once", () => {
    expect(both.map(({ name, option }) => [name, option])).toEqual([
      ["size", "Size"],
      ["colour", "Colour"],
    ]);
    const colours = both[1]?.values.map(({ value }) => value) ?? [];
    expect(new Set(colours).size).toBe(colours.length);
    expect(groupsFrom(clothes, ["Frame"])).toEqual([]);
  });

  it("add up within a group, and narrow between groups", () => {
    const moss = countWith(clothes, {}, both, "colour", "moss");
    const clay = countWith(clothes, {}, both, "colour", "clay");
    const either = find(clothes, { colour: ["moss", "clay"] }, both, "suggested");
    expect(either.length).toBeGreaterThan(Math.max(moss, clay));
    expect(either.length).toBeLessThanOrEqual(moss + clay);
    const inM = find(clothes, { colour: ["moss", "clay"], size: ["M"] }, both, "suggested");
    expect(inM.length).toBeLessThan(either.length);
    expect(inM.length).toBeGreaterThan(0);
  });

  it("want one variant that is all of it at once", () => {
    const [shirt] = clothes.filter(({ id }) => id === "corduroy-shirt");
    if (!shirt) throw new Error("No shirt");
    const missing = both[1]?.values
      .map(({ value }) => value)
      .filter((colour) => shirt.variants.some(({ options }) => options.Colour === colour))
      .flatMap((colour) => ["S", "M", "L", "XL"].map((size) => ({ colour, size })))
      .find(
        ({ colour, size }) =>
          !shirt.variants.some(({ options }) => options.Colour === colour && options.Size === size),
      );
    // Made in that colour, and made in that size, but never in both.
    if (!missing) throw new Error("Each is made in each size");
    expect(fitting(shirt, { colour: [missing.colour] }, both).length).toBeGreaterThan(0);
    expect(fitting(shirt, { size: [missing.size] }, both).length).toBeGreaterThan(0);
    expect(fitting(shirt, { colour: [missing.colour], size: [missing.size] }, both)).toEqual([]);
  });

  it("take the price, the stars and the stock of the same variant", () => {
    const cheap = find(sampleProducts, { price: [null, 5] }, [], "price-up");
    expect(ids(cheap)).toEqual(["plums", "cooking-apples"]);
    // Both ends belong to it.
    expect(ids(find(sampleProducts, { price: [3.8, 4.6] }, [], "price-down"))).toEqual([
      "cooking-apples",
      "plums",
    ]);
    const rated = find(sampleProducts, { rating: ["4.5"] }, [], "suggested");
    expect(rated.every(({ product }) => (product.rating ?? 0) >= 4.5)).toBe(true);
    // One that nobody has rated yet is not among them.
    expect(ids(find(clothes, { rating: ["4"] }, [], "suggested"))).not.toContain("quilted-jacket");
    expect(ids(find(sampleProducts, { stock: ["yes"] }, [], "suggested"))).not.toContain(
      "harvest-bowl",
    );
  });

  it("name the group that shuts out most", () => {
    const filters = { colour: ["moss"], price: [600, null] as const };
    expect(find(sampleProducts, filters, both, "suggested")).toEqual([]);
    const without = (name: "colour" | "price") =>
      find(sampleProducts, { ...filters, [name]: undefined }, both, "suggested").length;
    const [name, count] = (
      [
        ["colour", without("colour")],
        ["price", without("price")],
      ] as const
    ).reduce((most, one) => (one[1] > most[1] ? one : most));
    expect(strictest(sampleProducts, filters, both)).toEqual({ name, count });
    expect(strictest([], filters, both)).toBeUndefined();
  });

  it("sort by price, day and stars, and leave the shop's order alone", () => {
    const prices = find(clothes, {}, both, "price-up").map(({ variants }) =>
      Math.min(...variants.map(({ price }) => Number(price))),
    );
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(ids(find(clothes, {}, both, "newest"))[0]).toBe("quilted-jacket");
    expect(ids(find(clothes, {}, both, "suggested"))).toEqual(clothes.map(({ id }) => id));
  });

  it("set the stops of the slider where prices are", () => {
    expect(stopsUpTo(690)).toEqual([0, 5, 10, 20, 50, 100, 200, 500, 1000]);
    expect(stopsUpTo(18)).toEqual([0, 5, 10, 20]);
    expect(stopsUpTo(0)).toEqual([0]);
  });
});

describe("the list", () => {
  const names = () =>
    within(screen.getByRole("list", { name: words.goods }))
      .getAllByRole("heading")
      .map((one) => one.textContent);
  const side = () => within(screen.getByRole("group", { name: words.filter }));

  it("shows a step of them, then the rest, and counts all", async () => {
    const user = userEvent.setup();
    render(<ProductList products={clothes} />);
    expect(names()).toHaveLength(12);
    expect(screen.getByText("14 products", { selector: "p" })).toBeDefined();
    await user.click(await screen.findByRole("button", { name: words.more.load }));
    expect(names()).toHaveLength(14);
  });

  it("filters at once at the side, and the chip takes it off again", async () => {
    const user = userEvent.setup();
    render(<ProductList products={clothes} options={["Size", "Colour"]} />);
    await user.click(side().getByRole("checkbox", { name: /^Plum/ }));
    expect(names()).toEqual(["Small shoulder bag"]);
    // Its link and its picture are those of the colour.
    expect(screen.getByRole("link", { name: "Small shoulder bag" }).getAttribute("href")).toBe(
      "/goods/shoulder-bag?colour=plum",
    );
    await user.click(screen.getByRole("button", { name: "Remove filter: Plum" }));
    expect(names()).toHaveLength(12);
  });

  it("begins with what the server read in the address", () => {
    render(<ProductList products={clothes} search={{ price: "-60", sort: "price-down" }} />);
    // The address of the window has the last word, and says nothing here.
    expect(names()).toHaveLength(12);
  });

  it("says which filter to leave out when nothing is left", async () => {
    const user = userEvent.setup();
    history.replaceState(null, "", `/list-${page}?colour=plum&price=100-`);
    render(<ProductList products={clothes} />);
    expect(await screen.findByText(words.none)).toBeDefined();
    expect(screen.queryByRole("list", { name: words.goods })).toBeNull();
    const way = screen.getByRole("button", { name: /^Leave out/ });
    expect(way.textContent).toMatch(/Colour.*: \d products/);
    await user.click(way);
    expect(names().length).toBeGreaterThan(0);
    expect(document.activeElement).not.toBe(document.body);
  });

  it("puts beside each filter what there will be with it, once two others are set", async () => {
    const user = userEvent.setup();
    const { container } = render(<ProductList options={["Size", "Colour"]} />);
    await user.click(side().getByRole("checkbox", { name: /^In stock/ }));
    await user.click(side().getByRole("radio", { name: /^4 stars/ }));
    const total = () => Number.parseInt(container.querySelector("p.grow")?.textContent ?? "", 10);
    const among = total();
    const seen = new Set<string>();
    for (const role of ["checkbox", "radio"] as const) {
      const named = new Map<Element, string>();
      const all = side().getAllByRole(role, { name: (name, box) => !!named.set(box, name) });
      for (const box of all) {
        const name = named.get(box) ?? "";
        const isOff = box.getAttribute("aria-checked") === "false";
        const count = Number(/(\d+)(?: products?)?$/.exec(name)?.[1]);
        // Without a product it can't be put on.
        if (!isOff || count === 0) continue;
        await user.click(box);
        expect(total(), name).toBe(count);
        seen.add(name);
        const again = role === "radio" ? side().getByRole("radio", { name: /^4 stars/ }) : box;
        await user.click(again);
        expect(total()).toBe(among);
      }
    }
    // Departments, sizes, colours, and the other stars.
    expect(seen.size).toBeGreaterThan(20);
  }, 60_000);

  it("takes one number of stars after the other, and all of them again", async () => {
    const user = userEvent.setup();
    render(<ProductList />);
    const all = names().length;
    await user.click(side().getByRole("radio", { name: /^4.5 stars/ }));
    await user.click(side().getByRole("radio", { name: /^4 stars/ }));
    const chips = () => screen.queryAllByRole("button", { name: /^Remove filter/ });
    expect(chips().map((chip) => chip.textContent)).toEqual(["4 stars and more"]);
    await user.click(side().getByRole("radio", { name: /^Any rating/ }));
    expect(chips()).toHaveLength(0);
    expect(names()).toHaveLength(all);
  });

  it("counts on its button what is on, each as its chip", async () => {
    const user = userEvent.setup();
    render(<ProductList filters="drawer" />);
    await user.click(screen.getByRole("button", { name: "Filter" }));
    const panel = within(screen.getByRole("dialog"));
    await user.click(panel.getByRole("checkbox", { name: /^Moss/ }));
    await user.click(panel.getByRole("checkbox", { name: /^Clay/ }));
    await user.click(panel.getByRole("button", { name: /^Show \d+ products/ }));
    expect(await screen.findByRole("button", { name: "Filter (2)" })).toBeDefined();
    expect(screen.getAllByRole("button", { name: /^Remove filter/ })).toHaveLength(2);
  });

  it("leads without a script to the next page of the same address", () => {
    const html = renderToString(<ProductList search={{ q: "wool", stock: "yes", page: "2" }} />);
    const page = new DOMParser().parseFromString(html, "text/html");
    expect(page.querySelector("a[rel=next]")?.getAttribute("href")).toBe(
      "?q=wool&stock=yes&page=3",
    );
  });

  it("forgets what was chosen in the panel when Back changes the list below it", async () => {
    const user = userEvent.setup();
    render(<ProductList products={clothes} filters="drawer" />);
    await user.click(screen.getByRole("button", { name: "Filter" }));
    await user.click(screen.getByRole("checkbox", { name: /^Plum/ }));
    await user.click(screen.getByRole("button", { name: "Show 1 product" }));
    await user.click(await screen.findByRole("button", { name: "Filter (1)" }));
    await user.click(screen.getByRole("checkbox", { name: /^Moss/ }));
    expect(screen.queryByRole("button", { name: "Show 1 product" })).toBeNull();
    // First Back shuts the panel, and the list stays as it was.
    history.back();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(names()).toEqual(["Small shoulder bag"]);
    await user.click(screen.getByRole("button", { name: "Filter (1)" }));
    expect(screen.getByRole("button", { name: "Show 1 product" })).toBeDefined();
  });

  it("says that a department is empty, without a filter to blame", () => {
    render(<ProductList products={[]} />);
    expect(screen.getByText(words.noneAtAll)).toBeDefined();
    expect(screen.queryByRole("button", { name: /^Leave out/ })).toBeNull();
  });
});
