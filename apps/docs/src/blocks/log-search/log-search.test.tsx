// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { LogSearch, type LogSearchProps } from "./log-search";
import {
  answerOf,
  countsOf,
  LateError,
  type LogSearchRequest,
  type LogSearchResult,
  resultOf,
  timeOf,
} from "./log-search-answer";
import * as data from "./log-search-data";
import {
  canAsk,
  fitsLogQuery,
  type LogSearchEntry,
  logTerm,
  parseLogQuery,
  valuesOf,
  withoutTerm,
  withTerm,
} from "./log-search-query";
import { countSample, searchSample } from "./log-search-sample";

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
  it.each<[string, string[], string[], [string, string, boolean][]]>([
    ["", [], [], []],
    ["timeout", ["timeout"], [], []],
    ["-timeout refused", ["refused"], ["timeout"], []],
    ['"slow request"', ["slow request"], [], []],
    ['-"slow request"', [], ["slow request"], []],
    ['"-1 day" -', ["-1 day", "-"], [], []],
    ["level:error", [], [], [["level", "error", false]]],
    ['-service:"old api"', [], [], [["service", "old api", true]]],
    ['path:"a \\"b\\": c" x', ["x"], [], [["path", 'a "b": c', false]]],
    ["url:http://a.example", [], [], [["url", "http://a.example", false]]],
    ["http://a.example/x", ["http://a.example/x"], [], []],
    [
      "@timestamp:1 k8s.io/name:a",
      [],
      [],
      [
        ["@timestamp", "1", false],
        ["k8s.io/name", "a", false],
      ],
    ],
    ["level:", ["level:"], [], []],
    ['name:""', [], [], [["name", "", false]]],
    ['"open', ["open"], [], []],
  ])("reads %j", (query, words, without, fields) => {
    expect(parseLogQuery(query)).toEqual({
      words,
      without,
      fields: fields.map(([field, value, not]) => ({ field, value, not })),
    });
  });

  it("writes a value with quotes and colons so that it comes back", () => {
    for (const value of ['say "hi": now', "a\\b", "", "http://x:1", "//x", "-x", "\\"]) {
      expect(parseLogQuery(logTerm("msg", value, true)).fields).toEqual([
        { field: "msg", value, not: true },
      ]);
    }
  });

  it("puts a condition in, in place of the opposite one", () => {
    expect(withTerm("a level:error", "level", "error", true)).toBe("a -level:error");
    expect(withTerm('s:"x y" s:z', "s", "x y", false)).toBe('s:z s:"x y"');
  });

  it("takes one out, wherever its name stands otherwise", () => {
    expect(withoutTerm('level:error "level: x"', "level", "error")).toBe('"level: x"');
    expect(withoutTerm("-level:error a", "level", "error")).toBe("a");
  });

  it("closes a quote that somebody forgot, before it adds to the line", () => {
    for (const line of ['"disk full', '"disk full\\']) {
      expect(parseLogQuery(withTerm(line, "level", "error", false))).toEqual({
        words: ["disk full"],
        without: [],
        fields: [{ field: "level", value: "error", not: false }],
      });
    }
  });

  it("knows which names can stand in a line", () => {
    expect(["level", "@timestamp", "k8s.io/name", "größe"].filter(canAsk)).toHaveLength(4);
    expect(["user name", "", "1st", "a:b", '"a"'].filter(canAsk)).toEqual([]);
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
    // A name that every object has.
    expect(fits("constructor:x")).toBe(false);
    expect(fits("-constructor:x")).toBe(true);
  });

  it("reads level and source of an entry like its other values, and numbers as words", () => {
    const all = valuesOf({
      id: "1",
      text: "",
      level: "warn",
      source: "api",
      values: { status: 500, user: { id: 7 }, none: null },
    });
    expect(all).toEqual({ level: "warn", source: "api", status: "500", user: '{"id":7}' });
  });
});

describe("what a server answers", () => {
  const { signal } = new AbortController();

  it("makes a refusal of one that throws, says nothing, or says something else", async () => {
    const boom = () => {
      throw new Error("boom");
    };
    await expect(answerOf(boom, resultOf, signal)).rejects.toThrow("boom");
    await expect(answerOf(() => undefined, resultOf, signal)).rejects.toThrow();
    await expect(answerOf(() => ({ error: "no" }), resultOf, signal)).rejects.toThrow();
    await expect(answerOf(() => null, countsOf, signal)).rejects.toThrow();
  });

  it("gives up after half a minute, and tells the server", async () => {
    vi.useFakeTimers();
    let heard: AbortSignal | undefined;
    const answer = answerOf(
      (own) => {
        heard = own;
        return new Promise(() => {});
      },
      resultOf,
      signal,
    ).catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(29_000);
    expect(heard?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await answer).toBeInstanceOf(LateError);
    expect(heard?.aborted).toBe(true);
    vi.useRealTimers();
  });

  it("takes each entry once, and none without an id", () => {
    const list = [entry("a", "1"), entry("a", "2"), null, { text: "x" }, { id: 7 }];
    const { entries, more, total } = resultOf({ entries: list, total: Number.NaN });
    expect(entries.map(({ id, text }) => [id, text])).toEqual([
      ["a", "1"],
      ["7", ""],
    ]);
    expect([more, total]).toEqual([false, undefined]);
  });

  it("puts the bars in order, and leaves out what is no number", () => {
    expect(
      countsOf([
        { at: 2000, count: 1, errors: 3 },
        { at: Number.NaN, count: 1, errors: 0 },
        { at: 1000, count: -4, errors: Number.NaN },
      ]),
    ).toEqual([
      { at: 1000, count: 0, errors: 0 },
      { at: 2000, count: 3, errors: 3 },
    ]);
  });

  it("reads a time only where a date can be made of it", () => {
    expect(timeOf("2026-12-27T00:00:00Z")).toBe(Date.UTC(2026, 11, 27));
    expect(timeOf(new Date(5))).toBe(5);
    expect([timeOf("soon"), timeOf(undefined), timeOf(9e15), timeOf(Number.NaN)]).toEqual(
      Array(4).fill(undefined),
    );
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
    <LogSearch
      search={made.search}
      counts={async () => []}
      fields={data.fields}
      saved={data.saved}
      timeZone="UTC"
      {...props}
    />,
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
    fireEvent.click(within(values).getByRole("button", { name: "Without this: Service mail" }));
    expect(line().value).toBe("-service:mail");
    expect(location.search).toBe("?log-q=-service:mail");
    await at(1).answer({ entries: [entry("a", "x")] });
    fireEvent.click(rows()[0] as HTMLElement);
    fireEvent.click(screen.getByRole("button", { name: "Only this: Service mail" }));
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
    expect(screen.getByText("6 entries, 1 error")).toBeTruthy();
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
  const pass = (ms: number) => act(async () => vi.advanceTimersByTimeAsync(ms));
  const toggle = () => screen.getByRole("button", { name: "Live" });
  const said = () =>
    [...document.querySelectorAll("[data-slot=announcer]")].map((one) => one.textContent).join();

  /** Live, with "first" found. `send` waits until it is drawn. */
  async function live(props: LogSearchProps = {}) {
    vi.useFakeTimers();
    let onEntry = (_: LogSearchEntry) => {};
    const stop = vi.fn();
    const subscribe = vi.fn((listener: typeof onEntry) => {
      onEntry = listener;
      return stop;
    });
    const view = open({ subscribe, ...props });
    await at(0).answer({ entries: [entry("a", "first")] });
    fireEvent.click(toggle());
    await at(1).answer({ entries: [entry("a", "first")] });
    const send = async (...list: LogSearchEntry[]) => {
      act(() => {
        for (const one of list) onEntry(one);
      });
      await pass(250);
    };
    return { send, stop, subscribe, view };
  }

  it("puts new entries on top, counts them aloud at most every ten seconds, and stops", async () => {
    const { send, stop } = await live();
    await send(entry("b", "second"));
    expect(rows()[0]?.textContent).toContain("second");
    await pass(700);
    expect(said()).toContain("1 new entry");
    await send(entry("c", "third"), entry("d", "fourth"));
    expect(rows().map((row) => row.textContent)).toEqual([
      "mailfourth",
      "mailthird",
      "mailsecond",
      "mailfirst",
    ]);
    await pass(2000);
    expect(said()).not.toContain("2 new entries");
    await pass(8000);
    expect(said()).toContain("2 new entries");
    fireEvent.click(toggle());
    expect(stop).toHaveBeenCalledOnce();
  });

  it("holds new ones back while somebody reads, and shows them on a press", async () => {
    const { send } = await live();
    act(() => (rows()[0] as HTMLElement).focus());
    await send(entry("b", "second"));
    expect(rows()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "1 new" }));
    expect(rows()).toHaveLength(2);
    expect(document.activeElement).toBe(rows()[0]);
    expect(screen.queryByRole("button", { name: /new$/ })).toBeNull();
  });

  it("counts all that wait, and says when only the newest are left", async () => {
    const { send } = await live();
    act(() => (rows()[0] as HTMLElement).focus());
    await send(...Array.from({ length: 350 }, (_, i) => entry(`n${i}`, `line ${i}`)));
    fireEvent.click(screen.getByRole("button", { name: "350 new" }));
    expect(rows()).toHaveLength(200);
    expect(rows()[0]?.textContent).toContain("line 349");
    expect(status()).toBe("Only the newest 200 are shown.");
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Search again" }));
    await at(2).answer({ entries: [entry("n349", "line 349")], more: true, total: 351 });
    expect(rows()).toHaveLength(1);
    expect(status()).toBe("1 of 351 shown. Narrow the search.");
  });

  it("doesn't hold them for ever once the rows with the focus have gone", async () => {
    const { send } = await live();
    act(() => (rows()[0] as HTMLElement).focus());
    submit("x");
    await at(2).answer({ entries: [entry("x1", "x")] });
    act(() => line().focus());
    await send(entry("x2", "x too"));
    expect(rows()).toHaveLength(2);
  });

  it("counts with the total what has come since", async () => {
    const { send } = await live();
    fireEvent.submit(line());
    await at(2).answer({ entries: [entry("a", "first")], total: 1 });
    await send(entry("b", "second"));
    expect(status()).toBe("2 entries");
    // Said by the count of new ones, and not at each of them.
    expect(document.querySelector("[data-slot=log-search-status]")?.getAttribute("aria-live")).toBe(
      "off",
    );
  });

  it("loses nothing between the search and the stream, and shows none twice", async () => {
    vi.useFakeTimers();
    let onEntry = (_: LogSearchEntry) => {};
    open({
      subscribe: (listener) => {
        onEntry = listener;
        return () => {};
      },
    });
    await at(0).answer({ entries: [entry("a", "first")] });
    fireEvent.click(toggle());
    // Asked once more, and what was there stays meanwhile.
    expect(searches).toHaveLength(2);
    expect(rows()).toHaveLength(1);
    act(() => {
      onEntry(entry("b", "second"));
      onEntry(entry("c", "third"));
    });
    await pass(250);
    await at(1).answer({ entries: [entry("b", "second"), entry("a", "first")] });
    expect(rows().map((row) => row.textContent)).toEqual(["mailthird", "mailsecond", "mailfirst"]);
  });

  it("keeps the order when it is searched again with the same words", async () => {
    const { send } = await live();
    await send(entry("b", "2"), entry("c", "3"), entry("d", "4"));
    fireEvent.submit(line());
    await send(entry("e", "5"));
    await at(2).answer({ entries: [entry("d", "4"), entry("c", "3")], more: true, total: 4 });
    expect(rows().map((row) => row.textContent)).toEqual(["mail5", "mail4", "mail3"]);
  });

  it("keeps listening when the page gives a new function, and hears nothing after the end", async () => {
    const { send, stop, subscribe, view } = await live();
    const made = server();
    view.rerender(
      <LogSearch search={made.search} counts={async () => []} subscribe={() => () => {}} />,
    );
    expect(subscribe).toHaveBeenCalledOnce();
    expect(stop).not.toHaveBeenCalled();
    fireEvent.click(toggle());
    await send(entry("z", "late"));
    expect(document.body.textContent).not.toContain("late");
  });

  it("keeps those that wait when it is switched off", async () => {
    const { send } = await live();
    act(() => (rows()[0] as HTMLElement).focus());
    await send(entry("b", "second"));
    fireEvent.click(toggle());
    expect(screen.getByRole("button", { name: "1 new" })).toBeTruthy();
  });

  it("leaves out what the search doesn't ask for, and takes a level for one", async () => {
    const { send } = await live();
    submit("level:error");
    await at(2).answer({ entries: [entry("z", "kept", { level: "error" })] });
    await send(entry("b", "info line"), {
      id: "c",
      text: "without values",
      level: "error",
    });
    expect(rows().map((row) => row.textContent)).toEqual(["without values", "mailkept"]);
  });

  it("counts the bars again, and copies a link until now", async () => {
    const counts = vi.fn(async () => [{ at: 1000, count: 1, errors: 0 }]);
    await live({ counts });
    const before = counts.mock.calls.length;
    await pass(30_000);
    expect(counts).toHaveBeenCalledTimes(before + 1);
    // The old ones stay while the new ones are counted.
    expect(screen.getByRole("list", { name: "Entries over time" })).toBeTruthy();
  });

  it("goes back to the last hour when a fixed time was shown, and ends with a bar", async () => {
    history.replaceState(null, "", "/logs?log-from=1000&log-to=2000");
    open({
      subscribe: () => () => {},
      counts: async () => [{ at: 1000, count: 1, errors: 0 }],
    });
    fireEvent.click(toggle());
    expect(location.search).toBe("");
    expect(toggle().getAttribute("aria-pressed")).toBe("true");
    await act(async () => {});
    fireEvent.click(
      within(screen.getByRole("list", { name: "Entries over time" })).getByRole("button"),
    );
    expect(location.search).toContain("log-from=1000");
    expect(toggle().getAttribute("aria-pressed")).toBe("false");
  });

  it("says when the stream doesn't start, and stands one that gives nothing to stop", async () => {
    open({
      subscribe: () => {
        throw new Error("closed");
      },
    });
    fireEvent.click(toggle());
    expect(screen.getByRole("alert").textContent).toBe("Live didn't start.");
    expect(toggle().getAttribute("aria-pressed")).toBe("false");
    cleanup();
    open({ subscribe: (() => undefined) as unknown as () => () => void });
    fireEvent.click(toggle());
    fireEvent.click(toggle());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("calls the time live only while Live is on", async () => {
    vi.useRealTimers();
    open({ subscribe: () => () => {} });
    const time = await screen.findByRole("button", { name: "Last hour" }, { timeout: 10_000 });
    fireEvent.click(toggle());
    expect(time.textContent).toBe("Last hour, live");
  });
});

it("lends nothing of the sample to a page with a search of its own", async () => {
  const { search } = server();
  render(<LogSearch search={search} />);
  await act(async () => {});
  expect(screen.queryByRole("list", { name: "Entries over time" })).toBeNull();
  expect(screen.queryByRole("button", { name: "checkout" })).toBeNull();
  expect(screen.queryByRole("list", { name: "Saved searches" })).toBeNull();
});

describe("a server that doesn't keep its word", () => {
  it("says that a search failed that throws, or answers with nothing", async () => {
    for (const search of [
      () => {
        throw new Error("no");
      },
      (() => undefined) as unknown as LogSearchProps["search"],
      (async () => ({})) as unknown as LogSearchProps["search"],
    ]) {
      cleanup();
      render(<LogSearch search={search} counts={(() => null) as never} />);
      await act(async () => {});
      expect(status()).toBe("The search failed.");
      expect(screen.getByText("The bars could not be counted.")).toBeTruthy();
    }
  });

  it("says after half a minute that there is no answer, and tries again", async () => {
    vi.useFakeTimers();
    open();
    await act(async () => vi.advanceTimersByTimeAsync(30_000));
    expect(status()).toBe("No answer yet. Try again.");
    expect(at(0).request.signal.aborted).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await at(1).answer({ entries: [entry("a", "Here")] });
    expect(status()).toBe("1 entry");
    vi.useRealTimers();
  });

  it("doesn't call 25 of an unknown number all of them", async () => {
    open();
    await at(0).answer({ entries: [entry("a", "One")], more: true });
    expect(status()).toBe("1 shown, and there are more. Narrow the search.");
    // The button stays when a part brings nothing new, and the focus goes to the words when it goes.
    const more = screen.getByRole("button", { name: "Load more" });
    act(() => more.focus());
    fireEvent.click(more);
    await at(1).answer({ entries: [entry("a", "One")], more: false });
    expect(rows()).toHaveLength(1);
    expect(document.activeElement?.getAttribute("data-slot")).toBe("log-search-status");
  });

  it("stands times that are none, and numbers for values", async () => {
    open();
    await at(0).answer({
      entries: [entry("a", "Odd", { time: "soon", values: { status: 500, "user name": "x" } })],
    });
    fireEvent.click(rows()[0] as HTMLElement);
    fireEvent.click(screen.getByRole("button", { name: "Only this: status 500" }));
    expect(line().value).toBe("status:500");
    // Nothing in a search line can ask for a name with a space.
    await at(1).answer({ entries: [entry("a", "Odd", { values: { "user name": "x" } })] });
    fireEvent.click(rows()[0] as HTMLElement);
    expect(screen.getByText("user name")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Only this: user name x" })).toBeNull();
  });

  it("draws the text without the codes of a terminal", async () => {
    open();
    await at(0).answer({ entries: [entry("a", "\u001b[31mRed\u001b[0m text")] });
    expect(rows()[0]?.textContent).toBe("mailRed text");
  });
});

describe("the address", () => {
  it.each([
    "?log-last=0",
    "?log-last=99999999999999",
    "?log-from=9000000000000000&log-to=9007199254740991",
    "?log-from=5&log-to=4",
  ])("shows the last hour for %s", async (search) => {
    history.replaceState(null, "", `/logs${search}`);
    open();
    const { from, to } = at(0).request.window;
    expect(Math.round((to - from) / 1000)).toBe(3600);
    expect(await screen.findByRole("button", { name: "Last hour" })).toBeTruthy();
  });

  it("goes back to 1970 and no further when the time is made wider", async () => {
    history.replaceState(null, "", "/logs?log-from=1000&log-to=2000000");
    open();
    await at(0).answer({});
    fireEvent.click(screen.getByRole("button", { name: "Search a wider time" }));
    expect(at(1).request.window).toEqual({ from: 1, to: 2_000_000 });
  });

  it("belongs to a router where there is one, under names of its own", async () => {
    const navigate = vi.fn();
    history.replaceState(null, "", "/logs?l.q=disk");
    open({ prefix: "l.", address: "l.q=disk", navigate });
    expect(line().value).toBe("disk");
    submit("full");
    expect(navigate).toHaveBeenCalledWith(expect.stringContaining("l.q=full"), "push");
    expect(location.search).toBe("?l.q=disk");
  });

  it("names the day where the time is longer than one", async () => {
    history.replaceState(null, "", `/logs?log-from=1000&log-to=${3 * 86_400_000}`);
    open({ counts: async () => [{ at: 86_400_000, count: 1, errors: 0 }] });
    await at(0).answer({ entries: [entry("a", "x", { time: 86_400_000 })] });
    expect(rows()[0]?.closest("tr")?.textContent).toContain("Jan 2");
    expect(screen.getByRole("button", { name: /^Jan 2, .*: 1 entry, 0 errors$/ })).toBeTruthy();
  });
});

describe("the focus", () => {
  it("goes to what is said when a value or a bar that was pressed goes", async () => {
    open({ counts: async () => [{ at: 1000, count: 1, errors: 0 }] });
    await at(0).answer({ entries: [entry("a", "x")] });
    fireEvent.click(rows()[0] as HTMLElement);
    const only = screen.getByRole("button", { name: "Only this: Service mail" });
    act(() => only.focus());
    fireEvent.click(only);
    expect(document.activeElement?.getAttribute("data-slot")).toBe("log-search-status");
    await act(async () => {});
    const bar = within(screen.getByRole("list", { name: "Entries over time" })).getByRole("button");
    act(() => bar.focus());
    fireEvent.click(bar);
    expect(document.activeElement?.getAttribute("data-slot")).toBe("log-search-status");
  });

  it("isn't taken from what is beside it", async () => {
    open();
    act(() => line().focus());
    act(() => line().blur());
    await at(0).answer({ entries: [entry("a", "x")] });
    expect(document.activeElement).toBe(document.body);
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
