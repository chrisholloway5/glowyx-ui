// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BlockGallery, matching } from "./block-gallery";
import { countKinds, PAGE, type TemplateRow } from "./block-rows";

const row = (id: string, family: TemplateRow["family"], title = id): TemplateRow => ({
  id,
  title,
  description: "",
  keywords: [],
  ...(family && { family }),
  pictures: [],
});
const rows = [
  row("plans-1", "pricing-plans", "Three plans"),
  row("plans-2", "pricing-plans", "Plans for a gym"),
  ...Array.from({ length: 28 }, (_, at) => row(`growth-${at}`, "dashboards-growth")),
];

const show = (address = "/docs/blocks/") => {
  history.replaceState(null, "", address);
  return render(
    <BlockGallery
      first={rows.slice(0, PAGE)}
      total={rows.length}
      counts={countKinds(rows)}
      trades={["fitness", "retail"]}
    >
      <p>Every template by name</p>
    </BlockGallery>,
  );
};
const cards = () => [...document.querySelectorAll<HTMLElement>("[data-card]")];
const status = () => screen.getByRole("status").textContent;

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(rows))),
  );
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: /min-width/.test(query),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
  for (const name of ["ResizeObserver", "IntersectionObserver"])
    vi.stubGlobal(
      name,
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("shows its first cards without asking for the others", () => {
  show();
  expect(cards()).toHaveLength(PAGE);
  expect(status()).toBe("30 templates");
  expect(fetch).not.toHaveBeenCalled();
});

it("shows what its address asks for, and takes the list by name away", async () => {
  show("/docs/blocks/?kind=pricing");
  await waitFor(() => expect(status()).toBe("2 of 30 templates"));
  expect(cards().map((card) => card.dataset.card)).toEqual(["plans-1", "plans-2"]);
  expect(screen.getByRole("button", { name: /^Pricing 2$/ }).ariaPressed).toBe("true");
  expect(screen.getByText("Every template by name").parentElement?.hidden).toBe(true);
});

it("shows everything for an address with words it doesn't know", () => {
  show("/docs/blocks/?kind=prices&trade=wizards&size=watch");
  expect(status()).toBe("30 templates");
  expect(cards()).toHaveLength(PAGE);
});

it("chooses a kind and lets it go again", async () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: /^Pricing 2$/ }));
  await waitFor(() => expect(cards()).toHaveLength(2));
  await waitFor(() => expect(location.search).toBe("?kind=pricing"));
  fireEvent.click(screen.getByRole("button", { name: "Show all" }));
  await waitFor(() => expect(cards()).toHaveLength(PAGE));
  await waitFor(() => expect(location.search).toBe(""));
});

it("offers the other kinds when only they have the words", async () => {
  show("/docs/blocks/?kind=dashboards&q=gym");
  const others = await screen.findByRole("button", { name: "Show the 1 of other kinds" });
  expect(cards()).toHaveLength(0);
  fireEvent.click(others);
  await waitFor(() => expect(cards().map((card) => card.dataset.card)).toEqual(["plans-2"]));
});

it("shows pictures alone while motion is paused", async () => {
  // Everything counts as near the window.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private readonly tell: (entries: object[]) => void) {}
      observe(target: Element) {
        this.tell([{ target, isIntersecting: true }]);
      }
      unobserve() {}
      disconnect() {}
    },
  );
  show();
  await waitFor(() => expect(document.querySelector("iframe")).toBeTruthy());
  fireEvent.click(screen.getByRole("button", { name: "Pause motion" }));
  await waitFor(() => expect(document.querySelector("iframe")).toBeNull());
  fireEvent.click(screen.getByRole("button", { name: "Play motion" }));
  await waitFor(() => expect(document.querySelector("iframe")).toBeTruthy());
});

it("goes on with the keyboard at the first of the cards that a press adds", async () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Show 6 more of 30" }));
  await waitFor(() => expect(cards()).toHaveLength(30));
  expect(cards()[PAGE]?.contains(document.activeElement)).toBe(true);
  expect(screen.queryByRole("button", { name: /more of/ })).toBeNull();
});

it("says so when the list can't be fetched, and tries again", async () => {
  vi.mocked(fetch).mockResolvedValueOnce(new Response("", { status: 500 }));
  vi.resetModules();
  const fresh = await import("./block-gallery");
  history.replaceState(null, "", "/docs/blocks/?kind=pricing");
  render(
    <fresh.BlockGallery first={[]} total={30} counts={countKinds(rows)} trades={[]}>
      {null}
    </fresh.BlockGallery>,
  );
  const retry = await screen.findByRole("button", { name: /try again/i });
  await act(async () => fireEvent.click(retry));
  await waitFor(() => expect(cards()).toHaveLength(2));
});

it("finds the best title first, and everything without words", () => {
  expect(matching(rows, "plans").map(({ id }) => id)).toEqual(["plans-2", "plans-1"]);
  expect(matching(rows, " ")).toHaveLength(rows.length);
});

it("counts in each kind what a press on it would show", async () => {
  show("/docs/blocks/?q=gym");
  await waitFor(() => expect(status()).toBe("1 of 30 templates"));
  expect(screen.getByRole("button", { name: /^Pricing 1$/ })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /^Dashboards 0$/ }));
  await waitFor(() => expect(status()).toBe("0 of 30 templates"));
  fireEvent.click(screen.getByRole("button", { name: "Show the 1 of other kinds" }));
  await waitFor(() => expect(cards()).toHaveLength(1));
});

it("leads on to a template on the screen that was chosen here", async () => {
  show();
  const hrefs = () => new Set(cards().map((card) => card.querySelector("a")?.search));
  expect(hrefs()).toEqual(new Set([""]));
  fireEvent.click(screen.getByRole("button", { name: "Phone" }));
  await waitFor(() => expect(hrefs()).toEqual(new Set(["?size=phone"])));
});
