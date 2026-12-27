// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { wordFile } from "../../../../scripts/docs/assets/words";
import { hasPage } from "../content/kinds.ts";
import { propsOf, type Words, wordsIn } from "../content/words";
import { pieces } from "../generated/words";
import { items } from "../lists/items";
import { cart } from "../snippets/words-with-numbers";
import { WordList, wordGroups } from "./word-list";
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
    expect(page()).toContain("Donnerstag, 24. Dezember 2026");
    expect(screen.getByLabelText("Mehr")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(page()).toContain("21 to 40 of 312");
    expect(page()).toContain("€1,249.50");
    expect(screen.getByRole("button", { name: "Next" })).toBeTruthy();
    expect(page()).toMatch(/Thursday,? 24 December 2026/);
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
  /** Opens a group. The browser itself then says that it was toggled. */
  const open = (title: string) => {
    const details = screen.getByText(title).closest("details");
    if (!details) throw new Error(`no group ${title}`);
    details.open = true;
  };
  const answer = async () => {
    const files = await wordFile(items);
    return new Response(files.get("words.json") as string);
  };
  afterEach(() => vi.unstubAllGlobals());

  it("counts every piece that has some and a page", () => {
    const paged = new Set(items.filter(hasPage).map(({ id }) => id));
    const counted = wordGroups.reduce((sum, { count }) => sum + count, 0);
    expect(counted).toBe(pieces.filter(({ id }) => paged.has(id)).length);
    expect(counted).toBeGreaterThan(400);
  });

  it("asks for the words once, and shows each with its prop", async () => {
    // The first answer is a fault, after which somebody tries again.
    const asked = vi.fn().mockRejectedValueOnce(new Error("offline")).mockImplementation(answer);
    vi.stubGlobal("fetch", asked);
    render(<WordList />);
    open("Overlays");
    expect((await screen.findByRole("alert")).textContent).toContain("couldn't load");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(document.activeElement?.textContent).toContain("Overlays");
    const dialog = await screen.findByRole("link", { name: "Dialog" });
    expect(dialog.getAttribute("href")).toBe("/docs/components/dialog/");
    expect(dialog.closest("li")?.textContent).toBe("DialogcloseLabelClose");

    open("Navigation");
    const pager = (await screen.findByRole("link", { name: "Pager" })).closest("li");
    expect(pager?.textContent).toContain("labels11 words");
    expect(pager?.textContent).toContain("previousPrevious");
    expect(asked).toHaveBeenCalledTimes(2);

    const group = wordGroups.find(({ id }) => id === "overlays");
    const links = dialog.closest("ul")?.querySelectorAll("li > a");
    expect(links).toHaveLength(group?.count ?? 0);
  });

  it("names each prop once, however many parts have it", () => {
    const words = {
      AProps: { label: "A", labels: { a: "A", item: { b: "B" } } },
      BProps: { label: "B", labels: { c: "C" } },
    };
    const props = propsOf(words);
    expect(props.map(([prop]) => prop)).toEqual(["label", "labels"]);
    expect(props[0]?.[1]).toBe("A");
    expect(
      wordsIn(props[1]?.[1] as Words)
        .map(([name]) => name)
        .sort(),
    ).toEqual(["a", "c", "item.b"]);
  });
});
