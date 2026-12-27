// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { sampleProducts } from "glowyx-ui";
import { afterEach, expect, it } from "vitest";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { ProductShelf } from "./product-shelf";
import * as data from "./product-shelf-data";

afterEach(cleanup);

const those = (...ids: string[]) =>
  ids.flatMap((id) => sampleProducts.filter((product) => product.id === id));

testSectionContract(ProductShelf, {
  looks: [{ look: "board" }],
  optional: { description: null, more: null },
  data,
  // Badges, and prices of other products.
  later: [
    // A list shows a product's name and maker, and its own page the rest.
    ...textsIn(data.products.map(({ name, maker, ...rest }) => rest)),
    data.labels.isNew,
    data.labels.soldOut,
    data.labels.saving("20%"),
    data.labels.now("€20.00"),
    data.labels.was("€25.00"),
  ],
});

it("links each product by its name, one level below the title", () => {
  render(<ProductShelf headingLevel={3} path="/shop/p/" products={those("mug", "soup-book")} />);
  const names = screen.getAllByRole("heading", { level: 4 });
  expect(names.map((name) => name.textContent)).toEqual(["Stoneware mug", "A Pot on the Stove"]);
  expect(screen.getByRole("link", { name: "Stoneware mug" }).getAttribute("href")).toBe(
    "/shop/p/mug",
  );
});

it.each(["cards", "board"] as const)("draws nothing at all without products, as %s", (look) => {
  const { container } = render(<ProductShelf look={look} products={[]} />);
  expect(container.innerHTML).toBe("");
});

it("says what is sold out, reduced or new, and only the first of them that counts", () => {
  render(
    <ProductShelf
      products={those("harvest-bowl", "city-bag", "quilted-jacket", "mug")}
      more={null}
    />,
  );
  const cards = screen.getAllByRole("listitem").map((card) => card.textContent ?? "");
  expect(cards[0]).toContain(data.labels.soldOut);
  expect(cards[1]).toContain("34% less");
  expect(cards[1]).toContain("Now €79.00");
  expect(cards[2]).toContain(data.labels.isNew);
  for (const word of [data.labels.soldOut, "less", data.labels.isNew])
    expect(cards[3]).not.toContain(word);
});

it("calls nothing new when it isn't told since when", () => {
  render(<ProductShelf products={those("quilted-jacket")} newSince={null} />);
  expect(screen.queryByText(data.labels.isNew)).toBeNull();
});

it("says From where another size costs more", () => {
  render(<ProductShelf products={those("everyday-bowl")} />);
  const [card] = screen.getAllByRole("listitem");
  expect(within(card as HTMLElement).queryByText(/^From/)).toBe(
    those("everyday-bowl")[0]?.variants.some(({ price }) => price !== "24.00")
      ? within(card as HTMLElement).getByText(/^From/)
      : null,
  );
});
