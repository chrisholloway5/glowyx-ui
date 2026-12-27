// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SearchResultsPage } from "./search-results-page";
import * as data from "./search-results-page-data";
import { searchIndex, wordsOf } from "./search-results-page-index";

// A change is written into the address some time later, and must not reach the page of the next test.
let at = 0;
beforeEach(() => history.replaceState(null, "", `/search-${at++}`));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const { labels, popular, ask } = data;

testSectionContract(SearchResultsPage, {
  level: 1,
  looks: [
    { startWith: "" },
    { startWith: "b" },
    { startWith: "bims", first: searchIndex("bims", null, 1) },
    { startWith: "nothing at all", search: () => new Promise(() => {}), first: null },
  ],
  optional: { ask: null, popular: [] },
  data: { ...data, first: searchIndex("bins", null, 1) },
  // What a search that finds nothing shows.
  later: [...popular.map(({ label }) => label), ask.text, ...ask.links.map(({ label }) => label)],
});

const field = () => screen.getByRole<HTMLInputElement>("searchbox", { name: labels.field });
const type = (words: string) => fireEvent.change(field(), { target: { value: words } });
/** Types and presses Enter, which waits for nothing. */
const lookFor = (words: string) => {
  type(words);
  fireEvent.keyDown(field(), { key: "Enter" });
};
const heading = () => screen.getByRole("heading", { level: 2 }).textContent;
const answerWith = (title: string, more?: Partial<data.Answer>): data.Answer => ({
  results: [{ title, href: `/${title}`, kind: "page", text: `All about ${title}.` }],
  counts: { page: 1 },
  ...more,
});

it("shows the sample: 34 results, ten on a page, and the answer that was set", () => {
  render(<SearchResultsPage />);
  expect(field().value).toBe("bins");
  expect(heading()).toBe("34 results for “bins”");
  expect(screen.getAllByRole("article")).toHaveLength(10);
  expect(screen.getByText(labels.best)).toBeTruthy();
  const pages = screen.getByRole("navigation", { name: labels.pages });
  expect(within(pages).getAllByRole("link", { name: /^Page/ })).toHaveLength(4);
  expect(screen.getByRole("radio", { name: /News.*6/ })).toBeTruthy();
});

it("has the words of the address in the server's HTML", () => {
  const html = renderToString(<SearchResultsPage address="?q=library" />);
  const page = document.createElement("div");
  page.innerHTML = html;
  expect(page.querySelector("h2")?.textContent).toBe("1 result for “library”");
  expect(page.querySelector("input")?.getAttribute("value")).toBe("library");
  expect(Array.from(page.querySelectorAll("mark"), (one) => one.textContent)).toContain("library");
});

it("puts the words into the address and into the title of the tab", async () => {
  document.title = "Search";
  render(<SearchResultsPage />);
  expect(document.title).toBe("Search");
  lookFor("library card");
  await waitFor(() => expect(heading()).toBe("1 result for “library card”"));
  expect(document.title).toBe("library card – Search – Brindlemoor Council");
  await waitFor(() => expect(location.search).toBe("?q=library+card"));
});

it("throws a late answer away, and tells the search that nobody waits for it", async () => {
  const waiting = new Map<string, { answer: (one: data.Answer) => void; signal: AbortSignal }>();
  const search: data.Search = (query, { signal }) =>
    new Promise((answer) => waiting.set(query, { answer, signal }));
  render(<SearchResultsPage startWith="" search={search} />);
  lookFor("slow");
  lookFor("quick");
  expect(waiting.get("slow")?.signal.aborted).toBe(true);
  await act(async () => waiting.get("quick")?.answer(answerWith("quick")));
  expect(heading()).toBe("1 result for “quick”");
  await act(async () => waiting.get("slow")?.answer(answerWith("slow")));
  expect(heading()).toBe("1 result for “quick”");
  expect(screen.queryByRole("link", { name: "slow" })).toBeNull();
});

it("leaves markup in a result a text", () => {
  const evil = '<img src=x onerror="alert(1)"> <b>bins</b>';
  const { container } = render(
    <SearchResultsPage
      first={{
        results: [{ title: evil, href: "/x", kind: "page", text: evil }],
        counts: { page: 1 },
      }}
    />,
  );
  expect(container.querySelector("article img, article b")).toBeNull();
  expect(screen.getByRole("link", { name: evil })).toBeTruthy();
  expect(container.querySelector("article mark")?.textContent).toBe("bins");
});

it("offers three ways on where nothing is found", async () => {
  render(<SearchResultsPage startWith="" />);
  lookFor("recyling lorry banana");
  await waitFor(() => expect(heading()).toBe("Nothing found for “recyling lorry banana”"));
  expect(screen.getByText(labels.near)).toBeTruthy();
  for (const { label } of [...popular, ...ask.links]) {
    expect(screen.getByRole("link", { name: label })).toBeTruthy();
  }
  // There is nothing to choose from.
  expect(screen.queryByRole("radiogroup")).toBeNull();

  lookFor("bims");
  const near = await screen.findByRole("link", { name: "bins" });
  expect(near.getAttribute("href")).toBe("?q=bins");
  fireEvent.click(near);
  await waitFor(() => expect(heading()).toBe("34 results for “bins”"));
  expect(field().value).toBe("bins");
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2 })),
  );
});

it("asks for nothing without words, or for a single letter", async () => {
  const search = vi.fn<data.Search>(async () => answerWith("one"));
  render(<SearchResultsPage startWith="" search={search} />);
  expect(heading()).toBe(labels.empty);
  lookFor("b");
  expect(screen.getByText(labels.short)).toBeTruthy();
  expect(search).not.toHaveBeenCalled();
  // One sign may be a whole word elsewhere.
  lookFor("水");
  await waitFor(() => expect(heading()).toBe("1 result for “水”"));
});

it("keeps the results while the next ones are on their way, but not once the field was empty", async () => {
  let answer: (one: data.Answer) => void = () => {};
  const search: data.Search = () => new Promise((resolve) => (answer = resolve));
  render(<SearchResultsPage startWith="" search={search} />);
  lookFor("first");
  await act(async () => answer(answerWith("first")));
  lookFor("second");
  expect(heading()).toBe("1 result for “first”");
  await act(async () => answer(answerWith("second")));
  expect(heading()).toBe("1 result for “second”");
  lookFor("");
  expect(heading()).toBe(labels.empty);
  lookFor("third");
  expect(heading()).toBe(labels.searching);
});

it("keeps what belongs to the page before until the next page is there", async () => {
  let answer: (one: data.Answer) => void = () => {};
  const search: data.Search = () => new Promise((resolve) => (answer = resolve));
  render(<SearchResultsPage search={search} first={searchIndex("bins", null, 1)} />);
  fireEvent.click(screen.getByRole("link", { name: "Page 2" }));
  expect(screen.getByText(labels.best)).toBeTruthy();
  // The press is answered at once.
  expect(screen.getByRole("link", { name: "Page 2" }).getAttribute("aria-current")).toBe("page");
  await act(async () => answer(searchIndex("bins", null, 2)));
  expect(screen.queryByText(labels.best)).toBeNull();
  expect(screen.getByText("Bin calendar 2026")).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: /Files/ }));
  expect(heading()).toBe("34 results for “bins”");
  await act(async () => answer(searchIndex("bins", "file", 1)));
  expect(heading()).toBe("5 results for “bins”");
});

it("says that the search has failed, keeps the words, and tries again", async () => {
  const search = vi
    .fn<data.Search>()
    .mockRejectedValueOnce(new Error("503"))
    .mockResolvedValueOnce(answerWith("bridge"));
  render(<SearchResultsPage startWith="" search={search} />);
  lookFor("bridge");
  const retry = await screen.findByRole("button", { name: labels.retry });
  expect(heading()).toBe(labels.failed);
  expect(field().value).toBe("bridge");
  fireEvent.click(retry);
  // It stands, and works, until there is an answer.
  expect(screen.getByRole("button", { name: labels.retry })).toBe(retry);
  await waitFor(() => expect(heading()).toBe("1 result for “bridge”"));
  expect(search).toHaveBeenCalledTimes(2);
  // The button is gone, and the focus isn't lost with it.
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2 })),
  );
});

it("asks anew when people come back to words that have failed", async () => {
  const search = vi.fn<data.Search>(async (query) => {
    if (query === "bridge" && search.mock.calls.length === 1) throw new Error("503");
    return answerWith(query);
  });
  render(<SearchResultsPage startWith="" search={search} />);
  lookFor("bridge");
  await waitFor(() => expect(heading()).toBe(labels.failed));
  lookFor("tax");
  await waitFor(() => expect(heading()).toBe("1 result for “tax”"));
  lookFor("bridge");
  await waitFor(() => expect(heading()).toBe("1 result for “bridge”"));
});

it("takes a search that throws at once for one that has failed", async () => {
  const search: data.Search = () => {
    throw new Error("no index");
  };
  render(<SearchResultsPage startWith="" search={search} />);
  lookFor("bridge");
  await waitFor(() => expect(heading()).toBe(labels.failed));
});

it("shows one kind, and the numbers of the others stay", async () => {
  render(<SearchResultsPage />);
  fireEvent.click(screen.getByRole("radio", { name: /Files/ }));
  await waitFor(() => expect(heading()).toBe("5 results for “bins”"));
  expect(location.search).toBe("?kind=file");
  expect(screen.getAllByText(/^PDF, /)).toHaveLength(3);
  expect(screen.queryByText(labels.best)).toBeNull();
  expect(screen.getByRole("radio", { name: /News.*6/ })).toBeTruthy();
  // The other words keep the kind, and have none of it.
  lookFor("pizza");
  await waitFor(() => expect(heading()).toBe("Nothing for “pizza” in Files"));
  fireEvent.click(screen.getByRole("link", { name: "Show all 1" }));
  await waitFor(() => expect(heading()).toBe("1 result for “pizza”"));
});

it("goes to another page by a real link, back to the first with other words", async () => {
  render(<SearchResultsPage />);
  const second = screen.getByRole("link", { name: "Page 2" });
  expect(second.getAttribute("href")).toBe("?page=2");
  const before = screen.getAllByRole("article")[0]?.textContent;
  fireEvent.click(second);
  await waitFor(() => expect(screen.getAllByRole("article")[0]?.textContent).not.toBe(before));
  expect(location.search).toBe("?page=2");
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2 })),
  );
  expect(screen.queryByText(labels.best)).toBeNull();
  lookFor("council tax");
  await waitFor(() => expect(heading()).toMatch(/^\d results? for “council tax”$/));
  await waitFor(() => expect(location.search).toBe("?q=council+tax"));
});

it("leaves the focus in the field once somebody types, whatever was pressed before", async () => {
  render(<SearchResultsPage />);
  // The page that is open already: no answer follows that would take the focus.
  fireEvent.click(screen.getByRole("link", { name: "Page 1" }));
  field().focus();
  lookFor("council tax");
  await waitFor(() => expect(heading()).toMatch(/for “council tax”$/));
  expect(document.activeElement).toBe(field());
  // And one that is still on its way.
  lookFor("bins");
  await waitFor(() => expect(heading()).toBe("34 results for “bins”"));
  fireEvent.click(screen.getByRole("link", { name: "Page 2" }));
  lookFor("library card");
  await waitFor(() => expect(heading()).toBe("1 result for “library card”"));
  expect(document.activeElement).toBe(field());
});

it("shows no results from before after a single letter", async () => {
  let answer: (one: data.Answer) => void = () => {};
  const search: data.Search = () => new Promise((resolve) => (answer = resolve));
  render(<SearchResultsPage startWith="" search={search} />);
  lookFor("first");
  await act(async () => answer(answerWith("first")));
  lookFor("s");
  lookFor("second");
  expect(heading()).toBe(labels.searching);
});

it("counts results of a kind that it doesn't know", () => {
  const counts = { page: 1, event: 14 } as data.Answer["counts"];
  render(<SearchResultsPage first={answerWith("bins", { counts })} />);
  expect(heading()).toBe("15 results for “bins”");
  expect(screen.getByRole("link", { name: "Page 2" })).toBeTruthy();
});

it("leads back from a page that is gone, without scripts too", () => {
  const html = renderToString(<SearchResultsPage address="?q=bins&page=9" startWith="" />);
  const page = document.createElement("div");
  page.innerHTML = html;
  const previous = within(page).getByText(labels.previous).closest("a");
  expect(previous?.getAttribute("href")).toBe("?q=bins&page=4");
});

it("leaves a press with a key held to the browser", () => {
  render(<SearchResultsPage />);
  const second = screen.getByRole("link", { name: "Page 2" });
  // `true`: nobody has prevented what the browser does with it.
  const event = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
  second.addEventListener("click", (one) => {
    expect(one.defaultPrevented).toBe(false);
  });
  window.addEventListener("click", (one) => one.preventDefault(), { once: true });
  act(() => void second.dispatchEvent(event));
  expect(heading()).toBe("34 results for “bins”");
  expect(location.search).toBe("");
});

it("takes an old link to a page that is gone to the last one", async () => {
  history.replaceState(null, "", `${location.pathname}?page=9`);
  render(<SearchResultsPage />);
  await waitFor(() => expect(location.search).toBe("?page=4"));
  await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(4));
});

it("has no row of kinds where there is only one", () => {
  render(<SearchResultsPage labels={{ kinds: { page: { all: "Pages", one: "Page" } } }} />);
  expect(screen.queryByRole("radiogroup")).toBeNull();
});

it("takes what stands in quotes as it is", () => {
  expect(wordsOf('missed "new bin" „alte Tonne“ «vieux bac» bins')).toEqual([
    "missed",
    "new bin",
    "alte Tonne",
    "vieux bac",
    "bins",
  ]);
  const all = searchIndex("new bin", null, 1);
  const quoted = searchIndex('"new bin"', null, 1);
  const count = ({ counts }: data.Answer) =>
    Object.values(counts).reduce((sum, one) => sum + one, 0);
  expect(count(quoted)).toBeGreaterThan(0);
  expect(count(quoted)).toBeLessThan(count(all));
});

it("puts no quotes round words that have some", () => {
  render(<SearchResultsPage startWith={'"new bin"'} />);
  expect(heading()).toBe('2 results for "new bin"');
});

it("mends a letter, or takes a word out, and never offers what finds nothing", () => {
  expect(searchIndex("bims", null, 1).near).toEqual(["bins"]);
  expect(searchIndex("libary", null, 1).near).toEqual(["library"]);
  for (const words of ["recyling lorry banana", "bins xylophone", "qqqq"]) {
    for (const other of searchIndex(words, null, 1).near ?? []) {
      expect(searchIndex(other, null, 1).results.length, other).toBeGreaterThan(0);
    }
  }
  expect(searchIndex("bins xylophone", null, 1).near).toEqual(["bins"]);
  expect(searchIndex("qqqq", null, 1).near).toEqual([]);
});
