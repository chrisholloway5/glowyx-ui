// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NameRow } from "./find-pieces";
import { ListFilter } from "./list-filter";
import { PieceFinder } from "./piece-finder";
import { SEARCH_EVENT } from "./search/open";

// More than there are, because the page has to stand a thousand.
const rows: NameRow[] = Array.from({ length: 1200 }, (_, i) => [
  `piece-${i}`,
  `Piece ${i}`,
  i % 2 ? "odd one" : "even one",
  i < 200 ? "Charts" : "Feedback",
  i % 100 === 0 ? "n" : "",
]);
const sections = [
  { id: "charts", title: "Charts", kind: "chart", count: 200 },
  { id: "feedback", title: "Feedback", kind: "component", count: 1000 },
] as const;

const fetched = vi.fn();
let answers = true;
beforeEach(() => {
  vi.resetModules();
  answers = true;
  fetched.mockReset();
  vi.stubGlobal("fetch", async (address: string) => {
    fetched(address);
    return answers
      ? { ok: true, json: async () => rows }
      : { ok: false, status: 503, json: async () => [] };
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("scrollTo", () => {});
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const field = () => screen.getByRole("searchbox");
const status = () => screen.getByRole("status").textContent;
const tiles = () => [...document.querySelectorAll(".piece-grid a")].map((a) => a.textContent);
/** The names come a moment later. */
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 20))));
async function type(words: string) {
  fireEvent.focus(field());
  fireEvent.change(field(), { target: { value: words } });
  await settle();
}

async function finder(address = "/docs/components/") {
  history.replaceState(null, "", address);
  render(
    <PieceFinder sections={sections} total={rows.length} fresh={12}>
      <p>The page's own sections</p>
    </PieceFinder>,
  );
  await settle();
}
const own = () => screen.getByText("The page's own sections").parentElement as HTMLElement;

describe("PieceFinder", () => {
  it("fetches no names until somebody is about to type", async () => {
    await finder();
    expect(own().hidden).toBe(false);
    expect(status()).toBe("");
    expect(fetched).not.toHaveBeenCalled();
    fireEvent.focus(field());
    await settle();
    expect(own().hidden).toBe(false);
  });

  it("shows what fits from all pieces, as many as a screen or two holds, and then more", async () => {
    await finder();
    await type("odd");
    expect(own().hidden).toBe(true);
    expect(status()).toBe("600 of 1200 components");
    expect(tiles()).toHaveLength(48);
    fireEvent.click(screen.getByRole("button", { name: "Show 48 more of 600" }));
    expect(tiles()).toHaveLength(96);
    // The first of the new ones, so that the keyboard goes on where it was.
    expect(document.activeElement?.textContent).toBe(tiles()[48]);
  });

  it("reads the category, the kind and what is new from the address", async () => {
    await finder("/docs/components/?category=charts&new=1");
    expect(tiles()).toEqual(["Piece 0", "Piece 100"]);
    cleanup();
    await finder("/docs/components/?kind=chart");
    expect(status()).toBe("200 of 1200 components");
    cleanup();
    await finder("/docs/components/?category=of-old");
    expect(own().hidden).toBe(false);
  });

  it("takes all of it away again", async () => {
    await finder("/docs/components/?category=charts&q=odd");
    expect(status()).toBe("100 of 1200 components");
    fireEvent.click(screen.getByRole("button", { name: "Show all again" }));
    await settle();
    expect(own().hidden).toBe(false);
    expect(status()).toBe("");
  });

  it("says when nothing fits, and leads to the search with the same words", async () => {
    await finder();
    const opened = vi.fn();
    document.addEventListener(SEARCH_EVENT, (event) => opened((event as CustomEvent).detail));
    await type("zzz");
    expect(document.body.textContent).toContain("Nothing here fits “zzz”.");
    fireEvent.click(screen.getByRole("button", { name: "Search the whole site" }));
    expect(opened).toHaveBeenCalledWith({ query: "zzz" });
  });
});

describe("ListFilter", () => {
  const list = () => (
    <ListFilter folder="components" tag="Charts" total={200} noun="charts">
      <ul>
        {rows.slice(0, 200).map(([id, title]) => (
          <li key={id} data-piece={id}>
            {title}
          </li>
        ))}
      </ul>
    </ListFilter>
  );
  const seen = () =>
    [...document.querySelectorAll<HTMLElement>("[data-piece]")].filter(({ hidden }) => !hidden);

  it("hides what doesn't fit, and leaves the rest in its order", async () => {
    history.replaceState(null, "", "/docs/categories/charts/");
    render(list());
    expect(seen()).toHaveLength(200);
    await type("piece 19");
    expect(seen().map(({ textContent }) => textContent)).toEqual([
      "Piece 19",
      ...Array.from({ length: 10 }, (_, i) => `Piece ${190 + i}`),
    ]);
    expect(status()).toBe("11 of 200");
    await type("");
    expect(seen()).toHaveLength(200);
  });
});
