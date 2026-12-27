// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { hasPage } from "../content/kinds.ts";
import { pieces } from "../generated/words";
import { items } from "../lists/items";
import { drawnGuide } from "../site/drawn-guide.test-util";
import { cart } from "../snippets/words-with-numbers";
import { propsOf, wordGroups } from "./word-list";
import { WordsPanel } from "./words-panel";

afterEach(cleanup);

describe("The example", () => {
  it("takes its words, dates and prices from the files that the guide shows", () => {
    render(<WordsPanel />);
    const page = () => document.querySelector("[lang]")?.textContent?.replace(/\s/g, " ") ?? "";
    expect(page()).toContain("21 bis 40 von 312");
    expect(page()).toContain("1.249,50 €");
    expect(screen.getByRole("navigation", { name: "Seiten" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Weiter" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /^Datum ändern, Donnerstag, 24\. Dezember 2026/ }),
    ).toBeTruthy();
    expect(screen.getByLabelText("Mehr")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(page()).toContain("21 to 40 of 312");
    expect(page()).toContain("€1,249.50");
    expect(screen.getByRole("button", { name: "Next" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Change date, .*24 December 2026/ })).toBeTruthy();
    expect(screen.getByLabelText("Increase")).toBeTruthy();
  });

  it("has every form of a Polish number", () => {
    expect([1, 3, 5, 12, 22, 1.5].map((count) => cart.count?.(count))).toEqual([
      "1 produkt",
      "3 produkty",
      "5 produktów",
      "12 produktów",
      "22 produkty",
      "1.5 produktu",
    ]);
  });
});

describe("The list of all words", () => {
  it("names every piece that has some and a page, with its props", async () => {
    const paged = new Set(items.filter(hasPage).map(({ id }) => id));
    const listed = wordGroups.flatMap((group) => group.pieces);
    expect(listed).toHaveLength(pieces.filter(({ id }) => paged.has(id)).length);
    expect(listed).toContainEqual({
      href: "/docs/components/dialog/",
      title: "Dialog",
      props: ["closeLabel"],
    });
    const { page } = await drawnGuide("other-languages");
    const links = page.querySelectorAll(".word-list a");
    expect([...links].map(({ textContent }) => textContent)).toEqual(
      listed.map(({ title }) => title),
    );
  });

  it("names each prop once, however many parts have it", () => {
    const words = { AProps: { label: "A" }, BProps: { label: "B", labels: { c: "C" } } };
    expect(propsOf({ id: "a", title: "A", words })).toEqual(["label", "labels"]);
  });
});
