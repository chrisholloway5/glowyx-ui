// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { LogSearch, type LogSearchProps } from "./log-search";
import * as data from "./log-search-data";
import { fitsLogQuery, logTerm, parseLogQuery, withTerm } from "./log-search-query";
import {
  countSample,
  type LogSearchEntry,
  type LogSearchRequest,
  type LogSearchResult,
  searchSample,
} from "./log-search-sample";

beforeEach(() => history.replaceState(null, "", "/logs"));
afterEach(cleanup);

testSectionContract(LogSearch, {
  looks: [{ subscribe: () => () => {} }],
  optional: { saved: [], description: null, fields: [] },
  data,
  // Only the browser searches, and the time window comes after the page.
  changing:
    "[data-slot=log-search-results], [data-slot=log-search-bars], [data-slot=log-search-time], [data-slot=log-search-tools]",
  // Searches that people keep are queries, not words.
  later: ['level:"error" service:"checkout"', '"slow request"'],
});

describe("parseLogQuery", () => {
  it.each<[string, string[], [string, string, boolean][]]>([
    ["", [], []],
    ["timeout", ["timeout"], []],
    ["-timeout refused", ["-timeout", "refused"], []],
    ['"slow request"', ["slow request"], []],
    ['-"slow request"', ["-slow request"], []],
    ["level:error", [], [["level", "error", false]]],
    ['-service:"old api"', [], [["service", "old api", true]]],
    ['path:"a \\"b\\": c" x', ["x"], [["path", 'a "b": c', false]]],
    ["url:http://a.example", [], [["url", "http://a.example", false]]],
    ["level:", ["level:"], []],
    ['name:""', [], [["name", "", false]]],
    ['"open', ["open"], []],
  ])("reads %j", (query, words, fields) => {
    expect(parseLogQuery(query)).toEqual({
      words,
      fields: fields.map(([field, value, not]) => ({ field, value, not })),
    });
  });

  it("writes a value with quotes and colons so that it comes back", () => {
    for (const value of ['say "hi": now', "a\\b", "", "http://x:1"]) {
      expect(parseLogQuery(logTerm("msg", value, true)).fields).toEqual([
        { field: "msg", value, not: true },
      ]);
    }
  });

  it("puts a condition in, in place of the opposite one", () => {
    expect(withTerm("a level:error", "level", "error", true)).toBe("a -level:error");
    expect(withTerm('s:"x y" s:z', "s", "x y", false)).toBe('s:z s:"x y"');
  });

  it("fits words and fields: any value of a field, and no forbidden one", () => {
    const fits = (query: string) =>
      fitsLogQuery(parseLogQuery(query), "Payment refused", { level: "error", service: "shop" });
    expect(fits("payment -mail")).toBe(true);
    expect(fits("-refused")).toBe(false);
    expect(fits("-")).toBe(false);
    expect(fits("level:ERROR")).toBe(true);
    expect(fits("level:warn level:error")).toBe(true);
    expect(fits("level:warn")).toBe(false);
    expect(fits("-level:error")).toBe(false);
    expect(fits("level:error -service:shop")).toBe(false);
    expect(fits("-nothing:x")).toBe(true);
  });
});

describe("the sample", () => {
  const window = { from: 0, to: 600_000 };
  const signal = new AbortController().signal;

  it("searches, pages and counts", async () => {
    const first = await searchSample({ query: "", window: { from: 0, to: 30 * 60_000 }, signal });
    expect(first.entries).toHaveLength(25);
    expect(first.more).toBe(true);
    expect(first.total).toBe(60);
    const rest = await searchSample({
      query: "",
      window: { from: 0, to: 30 * 60_000 },
      cursor: "50",
      signal,
    });
    expect(rest).toMatchObject({ more: false, cursor: undefined });
    const counts = await countSample({ query: "level:error", window, signal });
    expect(counts).toHaveLength(30);
    expect(counts.reduce((all, one) => all + one.count, 0)).toBe(
      counts.reduce((all, one) => all + one.errors, 0),
    );
  });
});

/** A search that the test answers itself. */
function server() {
  const searches: {
    request: LogSearchRequest;
    answer: (result: Partial<LogSearchResult>) => Promise<void>;
    fail: () => Promise<void>;
  }[] = [];
  const search = (request: LogSearchRequest) =>
    new Promise<LogSearchResult>((resolve, reject) => {
      searches.push({
        request,
        answer: (result) => act(async () => resolve({ entries: [], more: false, ...result })),
        fail: () => act(async () => reject(new Error("no"))),
      });
    });
  return { searches, search };
}

const entry = (id: string, text: string, more: Partial<LogSearchEntry> = {}): LogSearchEntry => ({
  id,
  text,
  time: 0,
  level: "info",
  source: "mail",
  values: { level: "info", service: "mail" },
  ...more,
});

const at = (i: number) => searches[i] as ReturnType<typeof server>["searches"][number];
let searches: ReturnType<typeof server>["searches"] = [];
function open(props: LogSearchProps = {}) {
  const made = server();
  searches = made.searches;
  return render(
    <LogSearch search={made.search} counts={async () => []} timeZone="UTC" {...props} />,
  );
}
const status = () => document.querySelector("[data-slot=log-search-status]")?.textContent;
const line = () => screen.getByRole<HTMLInputElement>("searchbox", { name: "Search logs" });
const rows = () => [...document.querySelectorAll<HTMLElement>("[data-slot=log-search-entry]")];
const submit = (value: string) => {
  fireEvent.change(line(), { target: { value } });
  fireEvent.submit(line());
};

describe("searching", () => {
  it("says that it searches, then what it found", async () => {
    open();
    expect(status()).toBe("Searching…");
    await at(0).answer({ entries: [entry("a", "Sent")], total: 1 });
    expect(status()).toBe("1 entry");
    expect(
      within(screen.getByRole("table", { name: "Log entries" })).getByText("Sent"),
    ).toBeTruthy();
  });

  it("ends the question before, and takes nothing from its late answer", async () => {
    open();
    submit("first");
    submit("second");
    expect(at(1).request.signal.aborted).toBe(true);
    await at(2).answer({ entries: [entry("b", "Second")], total: 1 });
    await at(1).answer({ entries: [entry("a", "First")], total: 1 });
    await at(1).fail();
    expect(rows().map((row) => row.textContent)).toEqual(["mailSecond"]);
    expect(status()).toBe("1 entry");
  });

  it("asks again with the same words, and writes them into the address", async () => {
    open();
    submit("  timeout ");
    expect(location.search).toBe("?log-q=timeout");
    await at(1).answer({});
    fireEvent.submit(line());
    expect(searches).toHaveLength(3);
  });

  it("offers a wider time where there is nothing, and takes the focus along", async () => {
    open();
    await at(0).answer({});
    expect(status()).toBe("Nothing matches in this time.");
    fireEvent.click(screen.getByRole("button", { name: "Search a wider time" }));
    expect(location.search).toBe("?log-last=14400");
    expect(document.activeElement?.getAttribute("data-slot")).toBe("log-search-status");
    const { from, to } = at(1).request.window;
    expect(Math.round((to - from) / 1000)).toBe(14_400);
  });

  it("widens a fixed time to before it", async () => {
    history.replaceState(null, "", "/logs?log-from=4000000&log-to=5000000");
    open();
    await at(0).answer({});
    fireEvent.click(screen.getByRole("button", { name: "Search a wider time" }));
    expect(at(1).request.window).toEqual({ from: 1_000_000, to: 5_000_000 });
    expect(location.search).toContain("log-from=1000000&log-to=5000000");
  });

  it("says a failure, keeps no old hits, and tries again", async () => {
    open();
    await at(0).answer({ entries: [entry("a", "Old")] });
    submit("x");
    expect(rows()).toHaveLength(0);
    await at(1).fail();
    expect(status()).toBe("The search failed.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(searches).toHaveLength(3);
    expect(document.activeElement?.getAttribute("data-slot")).toBe("log-search-status");
  });

  it("says when the bars alone failed", async () => {
    const counts = vi.fn(() => Promise.reject(new Error("no")));
    open({ counts });
    await at(0).answer({ entries: [entry("a", "Here")] });
    expect(screen.getByText("The bars could not be counted.")).toBeTruthy();
    expect(rows()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(counts).toHaveBeenCalledTimes(2);
  });

  it("loads more once, and gives the focus to the first new entry at the end", async () => {
    open();
    await at(0).answer({ entries: [entry("a", "One")], more: true, total: 2, cursor: "1" });
    expect(status()).toBe("1 of 2 shown. Narrow the search.");
    const more = screen.getByRole("button", { name: "Load more" });
    fireEvent.click(more);
    fireEvent.click(more);
    expect(searches).toHaveLength(2);
    expect(at(1).request.cursor).toBe("1");
    await at(1).answer({ entries: [entry("b", "Two")], total: 2 });
    expect(rows()).toHaveLength(2);
    expect(document.activeElement).toBe(rows()[1]);
  });

  it("keeps the button after a failed part, and drops a late one", async () => {
    open();
    await at(0).answer({ entries: [entry("a", "One")], more: true });
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    await at(1).fail();
    expect(screen.getByRole("alert").textContent).toBe("The search failed.");
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    submit("new");
    await at(2).answer({ entries: [entry("b", "Late")] });
    expect(rows()).toHaveLength(0);
  });
});

describe("an entry", () => {
  it("opens with all its values, and narrows the search by one", async () => {
    open();
    await at(0).answer({ entries: [entry("a", 'Said "hi": no', { time: 1000 })] });
    const row = rows()[0] as HTMLElement;
    fireEvent.click(row);
    expect(row.getAttribute("aria-expanded")).toBe("true");
    const values = screen.getByRole("group", { name: "All values" });
    expect(values.textContent).toContain("Jan 1, 1970, 12:00:01 AM");
    fireEvent.click(within(values).getByRole("button", { name: "Without Service: mail" }));
    expect(line().value).toBe("-service:mail");
    expect(location.search).toBe("?log-q=-service:mail");
    await at(1).answer({ entries: [entry("a", "x")] });
    fireEvent.click(rows()[0] as HTMLElement);
    fireEvent.click(screen.getByRole("button", { name: "Only Service: mail" }));
    expect(line().value).toBe("service:mail");
  });

  it("closes again", async () => {
    open();
    await at(0).answer({ entries: [entry("a", "x")] });
    fireEvent.click(rows()[0] as HTMLElement);
    fireEvent.click(rows()[0] as HTMLElement);
    expect(screen.queryByRole("group", { name: "All values" })).toBeNull();
  });

  it("is reached with J and K once they are switched on", async () => {
    open();
    await at(0).answer({ entries: [entry("a", "1"), entry("b", "2")] });
    const [first, second] = rows() as [HTMLElement, HTMLElement];
    act(() => first.focus());
    fireEvent.keyDown(first, { code: "KeyJ" });
    expect(document.activeElement).toBe(first);
    fireEvent.click(screen.getByRole("checkbox", { name: "Move with J and K" }));
    fireEvent.keyDown(first, { code: "KeyJ", ctrlKey: true });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { code: "KeyJ" });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { code: "KeyK" });
    expect(document.activeElement).toBe(first);
  });
});

describe("what to narrow by", () => {
  it("adds a value to the line, and takes it out again", async () => {
    open();
    const error = () => screen.getByRole("button", { name: /^error/ });
    submit("x");
    fireEvent.click(error());
    expect(line().value).toBe("x level:error");
    expect(error().getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(error());
    expect(line().value).toBe("x");
  });

  it("searches for a saved search, and the line follows the Back button", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Slow requests" }));
    expect(line().value).toBe('"slow request"');
    await act(async () => {
      history.replaceState(null, "", "/logs?log-q=older");
      dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(line().value).toBe("older");
  });
});

describe("the bars", () => {
  const counts = async () => [
    { at: 1000, count: 4, errors: 1 },
    { at: 2000, count: 2, errors: 0 },
  ];

  it("have a sum, one stop of Tab, arrows, and narrow to a stretch", async () => {
    open({ counts });
    await act(async () => {});
    expect(screen.getByText("6 entries, 1 of them errors.")).toBeTruthy();
    const list = screen.getByRole("list", { name: "Entries over time" });
    const [first, second] = within(list).getAllByRole("button") as [HTMLElement, HTMLElement];
    expect([first.tabIndex, second.tabIndex]).toEqual([0, -1]);
    act(() => first.focus());
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { key: "ArrowRight" });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { key: "Home" });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: "End" });
    fireEvent.keyDown(second, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(first);
    fireEvent.click(first);
    expect(location.search).toBe("?log-from=1000&log-to=2000");
  });
});

describe("live", () => {
  afterEach(() => vi.useRealTimers());

  async function live() {
    vi.useFakeTimers();
    let send = (_: LogSearchEntry) => {};
    const stop = vi.fn();
    const view = open({
      subscribe: (onEntry) => {
        send = onEntry;
        return stop;
      },
    });
    await at(0).answer({ entries: [entry("a", "first")] });
    fireEvent.click(screen.getByRole("button", { name: "Live" }));
    return { send: (e: LogSearchEntry) => act(() => send(e)), stop, view };
  }
  it("puts new entries on top, counts them aloud at most every ten seconds, and stops", async () => {
    const { send, stop } = await live();
    send(entry("b", "second"));
    expect(rows()[0]?.textContent).toContain("second");
    await act(async () => vi.advanceTimersByTime(700));
    expect(document.body.textContent).toContain("1 new entries");
    send(entry("c", "third"));
    send(entry("d", "fourth"));
    await act(async () => vi.advanceTimersByTime(2000));
    expect(document.body.textContent).not.toContain("2 new entries");
    await act(async () => vi.advanceTimersByTime(9000));
    expect(document.body.textContent).toContain("2 new entries");
    fireEvent.click(screen.getByRole("button", { name: "Live" }));
    expect(stop).toHaveBeenCalledOnce();
  });

  it("holds new ones back while somebody reads, and shows them on a press", async () => {
    const { send } = await live();
    act(() => (rows()[0] as HTMLElement).focus());
    send(entry("b", "second"));
    expect(rows()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "1 new" }));
    expect(rows()).toHaveLength(2);
    expect(document.activeElement).toBe(rows()[0]);
    expect(screen.queryByRole("button", { name: /new$/ })).toBeNull();
  });

  it("leaves out what the search doesn't ask for", async () => {
    const { send } = await live();
    fireEvent.click(screen.getByRole("button", { name: "Live" }));
    submit("level:error");
    await at(1).answer({ entries: [entry("z", "kept", { level: "error" })] });
    fireEvent.click(screen.getByRole("button", { name: "Live" }));
    send(entry("b", "info line"));
    expect(rows()).toHaveLength(1);
  });

  it("goes back to the last hour when a fixed time was shown", async () => {
    history.replaceState(null, "", "/logs?log-from=1000&log-to=2000");
    open({ subscribe: () => () => {} });
    fireEvent.click(screen.getByRole("button", { name: "Live" }));
    expect(location.search).toBe("");
  });
});

it("copies a link with a fixed time", async () => {
  const write = vi.fn(async (_: string) => {});
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: write },
  });
  vi.spyOn(Date, "now").mockReturnValue(10_000_000);
  open();
  submit("a b");
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
  });
  expect(write.mock.calls[0]?.[0]).toMatch(/\/logs\?log-q=a\+b&log-from=6400000&log-to=10000000$/);
  vi.restoreAllMocks();
});
