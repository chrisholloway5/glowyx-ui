import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { createRef, Profiler, StrictMode, useEffect, useRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { type LogEntry, parseLogLine, useLogBuffer } from "../../lib/log-viewer-data.js";
import { LogViewer, type LogViewerProps } from "./log-viewer.js";
import { LogToolbar } from "./log-viewer-toolbar.js";

const entry = (id: number, text: string, level: LogEntry["level"] = "info"): LogEntry => ({
  id: String(id),
  text,
  level,
  time: "2026-12-24T10:00:00.005Z",
});
const three = [
  entry(1, "server started"),
  entry(2, "disk almost full", "warn"),
  entry(3, "disk gone", "error"),
];

const box = () => screen.getByRole("region", { name: "Server" });
const drawn = () =>
  [...document.querySelectorAll("[data-slot=log-viewer-text]")].map((node) => node.textContent);
const said = () =>
  [...document.querySelectorAll("[role=status]")].map((node) => node.textContent).join("");

const paused = () => !document.querySelector("[data-follow]");

/** jsdom lays nothing out, so the box's sizes are given to it. */
function sizes(element: HTMLElement, scrollTop: number) {
  // Without a rectangle the list takes itself for one that isn't shown, and leaves the box alone.
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
  Object.defineProperties(element, {
    scrollHeight: { configurable: true, value: 1000 },
    clientHeight: { configurable: true, value: 200 },
    scrollTop: { configurable: true, writable: true, value: scrollTop },
    scrollTo: { configurable: true, value: vi.fn() },
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("parseLogLine", () => {
  const time = "2026-12-27T10:00:00.123Z";
  it.each<[string, Partial<LogEntry>]>([
    [`${time} ERROR it broke`, { time, level: "error", text: "it broke" }],
    [
      "2026-12-27 10:00:00,123Z WARN [db] slow",
      { time, level: "warn", source: "db", text: "slow" },
    ],
    [`[${time}] [info] ready`, { time, level: "info", text: "ready" }],
    ["ERROR: no disk", { level: "error", text: "no disk" }],
    ["[debug] cache hit", { level: "debug", text: "cache hit" }],
    [
      `time=${time} level=warning msg="almost \\"full\\"" source=disk`,
      { time, level: "warn", source: "disk", text: 'almost "full"' },
    ],
    [
      `{"time":"${time}","level":50,"msg":"boom","name":"api"}`,
      { time, level: "error", source: "api", text: "boom" },
    ],
    ["Dec 27 10:00:00 web app[12]: hello", { source: "app" }],
    [`${time} | DEBUG | tick`, { time, level: "debug", text: "tick" }],
    ["information is what it is", { text: "information is what it is" }],
    ['{"level":40,"msg":"slow"}', { level: "warn" }],
    ['{"level":30,"msg":"ok"}', { level: "info" }],
    ['{"level":20,"msg":"detail"}', { level: "debug" }],
    // After a time a bare word is a level, however it is written. Without one only in capitals.
    [`${time} Warning low`, { time, level: "warn", text: "low" }],
    ["FATAL no memory", { level: "error", text: "no memory" }],
    ["Critical section entered", { text: "Critical section entered" }],
    ["notice the difference", { text: "notice the difference" }],
    // A source is one behind a time or a level, and not any word in brackets.
    [`${time} [api] ready`, { time, source: "api", text: "ready" }],
    ["ERROR [api] refused", { level: "error", source: "api", text: "refused" }],
    ["[draft] a line of somebody", { text: "[draft] a line of somebody" }],
    // Values that only look like a level or a time.
    ['{"level":"constructor","msg":"x"}', { level: undefined }],
    ['{"time":true,"msg":"x"}', { time: undefined, text: "x time=true" }],
    // Quotes with something in them that JSON doesn't know.
    ['msg="a \\x b" user=7', { text: "a \\x b user=7" }],
    // Seconds since 1970, as many programs write them, and milliseconds.
    ['{"ts":1766800000.5,"msg":"x"}', { time: "2025-12-27T01:46:40.500Z", text: "x" }],
    ["ts=1766800000 msg=x", { time: "2025-12-27T01:46:40.000Z", text: "x" }],
    ['{"ts":1766800000500,"msg":"x"}', { time: "2025-12-27T01:46:40.500Z", text: "x" }],
  ])("reads %s", (line, expected) => {
    expect(parseLogLine(line)).toMatchObject(expected);
  });

  it.each<[string, string]>([
    // The fields without a place of their own.
    [
      '{"level":"error","msg":"failed","err":{"code":"E42"},"user":7,"path":"a b","name":""}',
      'failed err={"code":"E42"} user=7 path="a b"',
    ],
    [
      '{"msg":"failed","stack":"Error: no\\n  at a","user":7}',
      "failed user=7\nstack=Error: no\n  at a",
    ],
    ['level=info msg="paid" order=1041 took=3ms', "paid order=1041 took=3ms"],
    ['msg="one\\ntwo"', "one\ntwo"],
    // What can't be read as a time or a level.
    ['{"time":"soon","level":"loud","msg":"x"}', "x time=soon level=loud"],
    ["2026-13-45T10:00:00Z it broke", "2026-13-45T10:00:00Z it broke"],
    // A line that only mentions a field, and words beside the fields.
    ["refused message=hello", "refused message=hello"],
    ["msg=hello world", "msg=hello world"],
    ["user=7 took=3ms", "user=7 took=3ms"],
  ])("loses nothing of %s", (line, text) => {
    expect(parseLogLine(line).text).toBe(text);
  });

  it("keeps the level and the source of a line that mentions a message", () => {
    expect(parseLogLine(`${time} ERROR [api] refused message=hello`)).toMatchObject({
      level: "error",
      source: "api",
      text: "refused message=hello",
    });
  });

  it("reads a line of 100,000 letters at once, whatever is in it", () => {
    const from = performance.now();
    parseLogLine(`a=1 msg=2 ${"x".repeat(100_000)}`);
    expect(performance.now() - from).toBeLessThan(1000);
  });

  it("gives every line an id of its own, and leaves broken JSON as text", () => {
    expect(parseLogLine("a").id).not.toBe(parseLogLine("a").id);
    expect(parseLogLine("{oops").text).toBe("{oops");
    expect(parseLogLine("toString: x").level).toBeUndefined();
  });
});

function PushesOnce() {
  const { lines, push } = useLogBuffer();
  const began = useRef(false);
  useEffect(() => {
    if (began.current) return;
    began.current = true;
    push("history");
  }, [push]);
  return <p>{lines.length} there</p>;
}

describe("useLogBuffer", () => {
  it("draws once for a hundred pushes in one frame", async () => {
    vi.useFakeTimers();
    let draws = 0;
    const { result } = renderHook(() => {
      draws += 1;
      return useLogBuffer();
    });
    const before = draws;
    act(() => {
      for (let n = 0; n < 100; n += 1) result.current.push(`line ${n}`);
    });
    await passTime(50);
    expect(result.current.lines).toHaveLength(100);
    expect(draws - before).toBe(1);
  });

  it("keeps at most its limit and counts what was dropped", async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useLogBuffer({ limit: 10 }));
    act(() => result.current.push(Array.from({ length: 25 }, (_, n) => `line ${n}`)));
    await passTime(50);
    expect(result.current.lines.map((line) => line.text)).toEqual(
      Array.from({ length: 10 }, (_, n) => `line ${n + 15}`),
    );
    expect(result.current.dropped).toBe(15);
    act(() => result.current.clear());
    expect(result.current).toMatchObject({ lines: [], dropped: 0 });
  });

  it("shows the lines of a page that was hidden before its frame came", async () => {
    vi.useFakeTimers();
    vi.spyOn(window, "requestAnimationFrame").mockReturnValue(1);
    const { result } = renderHook(() => useLogBuffer());
    act(() => result.current.push("a"));
    await passTime(200);
    expect(result.current.lines).toHaveLength(1);
  });

  it("shows in strict mode what was pushed once at the start", async () => {
    vi.useFakeTimers();
    render(
      <StrictMode>
        <PushesOnce />
      </StrictMode>,
    );
    await passTime(200);
    expect(screen.getByText("1 there")).toBeInTheDocument();
  });

  it("takes lines that are read already, and forgets those that wait when it is cleared", async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useLogBuffer());
    act(() => result.current.push([three[0] as LogEntry, "ERROR broke"]));
    await passTime(200);
    expect(result.current.lines[0]).toBe(three[0]);
    expect(result.current.lines[1]).toMatchObject({ level: "error", text: "broke" });
    act(() => {
      result.current.push("too late");
      result.current.clear();
    });
    await passTime(200);
    expect(result.current.lines).toEqual([]);
    act(() => result.current.push("next"));
    await passTime(200);
    expect(result.current.lines.map(({ text }) => text)).toEqual(["next"]);
  });

  it("draws nothing more once it is gone", async () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useLogBuffer());
    act(() => result.current.push("a"));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("LogViewer", () => {
  it("writes time, level and text of each line", () => {
    render(<LogViewer label="Server" lines={three} locale="en-US" timeZone="UTC" />);
    const lines = document.querySelectorAll("[data-slot=log-viewer-line]");
    expect(lines[1]).toHaveTextContent("10:00:00.005Warndisk almost full");
    expect(screen.queryByRole("log")).toBeNull();
    expect(box()).toHaveAttribute("tabindex", "0");
  });

  it("shows terminal colours as text and never as elements", () => {
    const esc = String.fromCharCode(27);
    const bad = `${esc}[31m<img src=x onerror=alert(1)>${esc}[0m ${esc}]8;;javascript:alert(1)\u0007here${esc}]8;;\u0007`;
    const { container } = render(<LogViewer label="Server" lines={[bad]} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("a")).toBeNull();
    expect(drawn()).toEqual(["<img src=x onerror=alert(1)> here"]);
    expect(container.querySelector("[class*=oklch]")).not.toBeNull();
  });

  it("keeps log text left to right", () => {
    render(<LogViewer label="Server" lines={three} />);
    for (const text of document.querySelectorAll("[data-slot=log-viewer-text]")) {
      expect(text).toHaveAttribute("dir", "ltr");
    }
  });

  it("filters by level and says how many lines are hidden", () => {
    const onLevelsChange = vi.fn();
    render(
      <LogViewer label="Server" lines={three} onLevelsChange={onLevelsChange}>
        <LogToolbar />
      </LogViewer>,
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Info" }));
    expect(onLevelsChange).toHaveBeenLastCalledWith(["debug", "warn", "error"]);
    expect(drawn()).toEqual(["disk almost full", "disk gone"]);
    expect(screen.getByText("1 line hidden")).toBeInTheDocument();
  });

  it("searches what the filter leaves and steps from hit to hit", () => {
    render(
      <LogViewer label="Server" lines={three} levels={["info", "warn"]}>
        <LogToolbar />
      </LogViewer>,
    );
    const field = screen.getByRole("searchbox", { name: "Search the log" });
    fireEvent.change(field, { target: { value: "S" } });
    const hits = () => document.querySelector("[data-slot=log-viewer-hits]")?.textContent;
    // "server started" and "disk almost full", but not "disk gone".
    expect(document.querySelectorAll("mark")).toHaveLength(4);
    expect(hits()).toBe("0 of 4");
    fireEvent.keyDown(field, { key: "Enter" });
    expect(hits()).toBe("1 of 4");
    fireEvent.keyDown(field, { key: "Enter", shiftKey: true });
    expect(hits()).toBe("4 of 4");
    // The last of the four stands in the second line.
    expect(
      document.querySelector("mark[data-current]")?.closest("[data-slot=log-viewer-line]"),
    ).toHaveTextContent("disk almost full");
    fireEvent.change(field, { target: { value: "nothing like it" } });
    expect(hits()).toBe("No hits");
  });

  it("stops following on scrolling up and End starts it again", () => {
    const onFollowChange = vi.fn();
    render(<LogViewer label="Server" lines={three} onFollowChange={onFollowChange} />);
    sizes(box(), 800);
    fireEvent.scroll(box());
    sizes(box(), 780);
    fireEvent.scroll(box());
    expect(onFollowChange).toHaveBeenLastCalledWith(false);
    fireEvent.keyDown(box(), { key: "End" });
    expect(onFollowChange).toHaveBeenLastCalledWith(true);
  });

  it("counts the lines that wait while paused", () => {
    const { rerender } = render(
      <LogViewer label="Server" lines={three} defaultFollow={false}>
        <LogToolbar />
      </LogViewer>,
    );
    rerender(
      <LogViewer label="Server" lines={[...three, entry(4, "a"), entry(5, "b")]}>
        <LogToolbar />
      </LogViewer>,
    );
    expect(screen.getByText("Paused, 2 lines wait")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "2 new lines" }));
    expect(screen.queryByText(/Paused/)).toBeNull();
    expect(box()).toHaveFocus();
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("folds an error of several lines into one entry", () => {
    const trace = "Error: no\n    at a (x.js:1)\n    at b (x.js:2)";
    render(<LogViewer label="Server" lines={[entry(1, trace, "error")]} />);
    expect(drawn()).toEqual(["Error: no…"]);
    const unfold = screen.getByRole("button", { name: "Show 2 more lines" });
    expect(unfold).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(unfold);
    expect(drawn()).toEqual([trace]);
    expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("cuts a line of 100,000 characters and offers all of it", () => {
    render(<LogViewer label="Server" lines={["x".repeat(100_000)]} locale="en-US" />);
    expect(drawn()[0]).toHaveLength(2001);
    fireEvent.click(screen.getByRole("button", { name: "Show all 100,000 letters" }));
    expect(drawn()[0]).toHaveLength(100_000);
  });

  it("shows a hit that lies behind the cut", () => {
    render(
      <LogViewer label="Server" lines={[`${"x".repeat(3000)}needle`]}>
        {<LogToolbar />}
      </LogViewer>,
    );
    const field = screen.getByRole("searchbox");
    fireEvent.change(field, { target: { value: "needle" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(document.querySelector("mark")).toHaveTextContent("needle");
  });

  it("says only errors when live, at most one in five seconds", async () => {
    vi.useFakeTimers();
    let lines = [entry(1, "old failure", "error")];
    const view = () => <LogViewer label="Server" lines={lines} live />;
    const { rerender } = render(view());
    const add = async (id: number, text: string, level: LogEntry["level"]) => {
      lines = [...lines, entry(id, text, level)];
      rerender(view());
      await passTime(600);
    };
    expect(said()).toBe("");
    await add(2, "fine", "info");
    expect(said()).toBe("");
    await add(3, "first", "error");
    expect(said()).toBe("Error: first");
    await add(4, "second", "error");
    await add(5, "third", "error");
    expect(said()).toBe("Error: first");
    await passTime(5000);
    expect(said()).toBe("2 errors, the last: third");
  });

  it("asks for older lines once and says so", async () => {
    let fail = () => {};
    const onLoadOlder = vi.fn(
      () =>
        new Promise((_, reject) => {
          fail = () => reject(new Error("no"));
        }),
    );
    render(<LogViewer label="Server" lines={three} onLoadOlder={onLoadOlder} />);
    const older = screen.getByRole("button", { name: "Load older lines" });
    fireEvent.click(older);
    fireEvent.click(older);
    expect(onLoadOlder).toHaveBeenCalledTimes(1);
    await act(async () => fail());
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t load older lines");
  });

  it("says what was dropped, and what an empty log is", () => {
    const { rerender } = render(
      <LogViewer label="Server" lines={[]} dropped={1204} locale="en-US" />,
    );
    expect(screen.getByText("1,204 older lines were dropped")).toBeInTheDocument();
    expect(screen.getByText("No lines yet")).toBeInTheDocument();
    rerender(<LogViewer label="Server" lines={[entry(1, "a")]} levels={["error"]} />);
    expect(screen.getByText("The chosen levels hide every line")).toBeInTheDocument();
  });

  it("does not draw thousands of rows for one more line", () => {
    const many = Array.from({ length: 10_000 }, (_, n) => entry(n, `line ${n}`));
    let draws = 0;
    const view = (lines: LogEntry[]) => (
      <Profiler id="log" onRender={() => (draws += 1)}>
        <LogViewer label="Server" lines={lines} />
      </Profiler>
    );
    const { rerender } = render(view(many));
    expect(drawn().length).toBeLessThan(100);
    draws = 0;
    rerender(view([...many, entry(10_000, "one more")]));
    expect(drawn().length).toBeLessThan(100);
    expect(draws).toBeLessThan(6);
  });

  it("opens what renderDetail draws", () => {
    render(<LogViewer label="Server" lines={three} renderDetail={(line) => `of ${line.id}`} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Details" })[1] as HTMLElement);
    expect(screen.getByText("of 2")).toBeInTheDocument();
  });

  it("keeps the focus in the box when the focused line or button goes", () => {
    const detail = () => "more";
    const { rerender } = render(
      <LogViewer label="Server" lines={three} renderDetail={detail} onLoadOlder={() => {}} />,
    );
    const press = screen.getAllByRole("button", { name: "Details" })[0] as HTMLElement;
    act(() => press.focus());
    rerender(<LogViewer label="Server" lines={three.slice(1)} renderDetail={detail} />);
    expect(box()).toHaveFocus();
    // Somewhere else it stays where it is.
    act(() => box().blur());
    rerender(<LogViewer label="Server" lines={three.slice(2)} renderDetail={detail} />);
    expect(document.body).toHaveFocus();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(
      <LogViewer ref={ref} className="opacity-50" label="Server" lines={[]} />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<LogViewer label="Server" lines={three} />)).toContain("server started");
  });

  it("has no axe violations", async () => {
    render(
      <LogViewer label="Server" lines={three} live renderDetail={() => "x"}>
        <LogToolbar />
      </LogViewer>,
    );
    await expectNoA11yViolations(document.body);
  });
});

it("hydrates for a German reader without a difference", async () => {
  const page = <LogViewer label="Server" lines={["one\ntwo\nthree"]} dropped={1204} />;
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  document.body.append(container);
  onTestFinished(() => container.remove());
  // A call with no locale formats in German, as a visitor's browser might.
  for (const name of ["NumberFormat", "DateTimeFormat"] as const) {
    const Original = Intl[name] as unknown as new (l?: Intl.LocalesArgument, o?: object) => object;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: object) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, name).mockImplementation(German as never);
  }
  const onRecoverableError = vi.fn();
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  const root = await act(async () => hydrateRoot(container, page, { onRecoverableError }));
  await act(async () => {});
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(consoleError).not.toHaveBeenCalled();
  expect(container).toHaveTextContent("1.204");
  await act(async () => root.unmount());
  vi.restoreAllMocks();
});

describe("what the reader does", () => {
  const scrolls = (element: HTMLElement) => vi.mocked(element.scrollTo);

  it("tells the reader's scrolling from the box's own", () => {
    const onFollowChange = vi.fn();
    render(<LogViewer label="Server" lines={three} onFollowChange={onFollowChange} />);
    const scroll = (top: number) => {
      box().scrollTop = top;
      fireEvent.scroll(box());
    };
    sizes(box(), 500);
    fireEvent.scroll(box());
    scroll(400);
    expect(onFollowChange).toHaveBeenLastCalledWith(false);
    scroll(800);
    expect(onFollowChange).toHaveBeenLastCalledWith(true);
    fireEvent.wheel(box(), { deltaY: -10 });
    onFollowChange.mockClear();
    // Near the end but on the way up: still not following.
    scroll(797);
    expect(onFollowChange).not.toHaveBeenCalled();
    scroll(799);
    expect(onFollowChange).toHaveBeenLastCalledWith(true);
  });

  it("lets go of the end by wheel and keys, and only then", () => {
    const onFollowChange = vi.fn();
    render(
      <LogViewer
        label="Server"
        lines={three}
        renderDetail={() => "more"}
        onFollowChange={onFollowChange}
      />,
    );
    const press = screen.getAllByRole("button", { name: "Details" })[0] as HTMLElement;
    sizes(box(), 0);
    fireEvent.wheel(box(), { deltaY: -10 });
    fireEvent.keyDown(box(), { key: "ArrowUp" });
    box().scrollTop = 300;
    fireEvent.wheel(box(), { deltaY: 10 });
    fireEvent.wheel(box(), { deltaY: -10, ctrlKey: true });
    fireEvent.keyDown(box(), { key: "PageUp", ctrlKey: true });
    fireEvent.keyDown(box(), { key: "PageUp", altKey: true });
    fireEvent.keyDown(box(), { key: "Home", metaKey: true });
    fireEvent.keyDown(press, { key: "ArrowUp" });
    fireEvent.keyDown(box(), { key: "a" });
    expect(onFollowChange).not.toHaveBeenCalled();
    fireEvent.wheel(box(), { deltaY: -10 });
    expect(onFollowChange).toHaveBeenLastCalledWith(false);
    for (const key of ["ArrowUp", "PageUp", "Home"]) {
      fireEvent.keyDown(box(), { key: "End" });
      onFollowChange.mockClear();
      fireEvent.keyDown(box(), { key });
      expect(onFollowChange).toHaveBeenLastCalledWith(false);
    }
  });

  it("goes to the end when it follows again, and not before", () => {
    const many = Array.from({ length: 100 }, (_, i) => entry(i, `line ${i}`));
    const { rerender } = render(<LogViewer label="Server" lines={many} follow={false} />);
    sizes(box(), 0);
    const to = scrolls(box());
    rerender(<LogViewer label="Server" lines={[...many, entry(100, "new")]} follow={false} />);
    expect(to).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "1 new line" }));
    expect(box()).toHaveFocus();
    rerender(<LogViewer label="Server" lines={[...many, entry(100, "new")]} follow />);
    expect(to).toHaveBeenCalled();
  });

  it("counts anew after each pause, and all lines when the last one seen is gone", () => {
    const view = (lines: LogEntry[], follow: boolean) => (
      <LogViewer label="Server" lines={lines} follow={follow}>
        <LogToolbar />
      </LogViewer>
    );
    const four = [...three, entry(4, "four")];
    const { rerender } = render(view(three, false));
    rerender(view(four, false));
    expect(screen.getByText("Paused, 1 line waits")).toBeInTheDocument();
    rerender(view(four, true));
    rerender(view(four, false));
    rerender(view([...four, entry(5, "five"), entry(6, "six")], false));
    expect(screen.getByText("Paused, 2 lines wait")).toBeInTheDocument();
    rerender(view([entry(7, "seven")], false));
    expect(screen.getByText("Paused, 1 line waits")).toBeInTheDocument();
  });

  it("says the hits once for each search, and nothing for an empty one", async () => {
    vi.useFakeTimers();
    const view = (lines: LogEntry[]) => (
      <LogViewer label="Server" lines={lines}>
        <LogToolbar />
      </LogViewer>
    );
    const { rerender } = render(view(three));
    const field = screen.getByRole("searchbox", { name: "Search the log" });
    fireEvent.change(field, { target: { value: "disk" } });
    await passTime(600);
    expect(said()).toContain("Search the log: 2");
    rerender(view([...three, entry(4, "disk again")]));
    await passTime(600);
    expect(said()).not.toContain("Search the log: 3");
    fireEvent.change(field, { target: { value: "" } });
    await passTime(600);
    expect(said()).not.toContain("No hits");
    fireEvent.change(field, { target: { value: "zebra" } });
    await passTime(600);
    expect(said()).toContain("No hits");
    fireEvent.keyDown(field, { key: "Enter" });
    expect(paused()).toBe(false);
  });

  it("steps by the buttons, and leaves other keys and a word being composed alone", () => {
    const { container } = render(
      <LogViewer label="Server" lines={three}>
        <LogToolbar />
      </LogViewer>,
    );
    const field = screen.getByRole("searchbox", { name: "Search the log" });
    fireEvent.change(field, { target: { value: "disk" } });
    const hits = () => container.querySelector("[data-slot=log-viewer-hits]");
    fireEvent.keyDown(field, { key: "a" });
    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    expect(hits()).toHaveTextContent("0 of 2");
    fireEvent.click(screen.getByRole("button", { name: "Next hit" }));
    expect(hits()).toHaveTextContent("1 of 2");
    fireEvent.click(screen.getByRole("button", { name: "Previous hit" }));
    expect(hits()).toHaveTextContent("2 of 2");
  });

  it("downloads each line with its time, or without, and offers no button for none", async () => {
    let saved: Blob | undefined;
    const url = URL.createObjectURL;
    URL.createObjectURL = (blob) => {
      saved = blob as Blob;
      return "blob:log";
    };
    URL.revokeObjectURL ??= () => {};
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const lines = [...three.slice(0, 1), { id: "b", text: "no time" }];
    const { rerender } = render(
      <LogViewer label="Server" lines={lines}>
        <LogToolbar />
      </LogViewer>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    expect(await saved?.text()).toContain("2026-12-24T10:00:00.005Z INFO server started\nno time");
    URL.createObjectURL = url;
    click.mockRestore();
    rerender(
      <LogViewer label="Server" lines={lines}>
        <LogToolbar fileName={false} />
      </LogViewer>,
    );
    expect(screen.queryByRole("button", { name: "Download" })).toBeNull();
  });

  it("steps back from nowhere to the last hit", () => {
    render(
      <LogViewer label="Server" lines={three}>
        <LogToolbar />
      </LogViewer>,
    );
    const field = screen.getByRole("searchbox", { name: "Search the log" });
    fireEvent.change(field, { target: { value: "disk" } });
    fireEvent.keyDown(field, { key: "Enter", shiftKey: true });
    expect(document.querySelector("[data-slot=log-viewer-hits]")).toHaveTextContent("2 of 2");
  });

  it("wraps by the toolbar, or as the app says", () => {
    const onWrapChange = vi.fn();
    const { unmount } = render(
      <LogViewer label="Server" lines={three} defaultWrap onWrapChange={onWrapChange}>
        <LogToolbar />
      </LogViewer>,
    );
    expect(box()).toHaveAttribute("data-wrap");
    fireEvent.click(screen.getByRole("button", { name: "Wrap lines" }));
    expect(box()).not.toHaveAttribute("data-wrap");
    expect(onWrapChange).toHaveBeenLastCalledWith(false);
    unmount();
    render(
      <LogViewer label="Server" lines={three} wrap={false}>
        <LogToolbar />
      </LogViewer>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Wrap lines" }));
    expect(box()).not.toHaveAttribute("data-wrap");
  });

  it("marks its states on the elements", () => {
    const { container, rerender } = render(
      <LogViewer label="Server" lines={three} size="sm" surface="dark" />,
    );
    const root = container.firstElementChild;
    expect(root).toHaveAttribute("data-size", "sm");
    expect(root).toHaveAttribute("data-surface", "dark");
    expect(root).toHaveAttribute("data-follow");
    rerender(<LogViewer label="Server" lines={three} follow={false} />);
    expect(root).not.toHaveAttribute("data-follow");
  });

  it("draws every line of a short log, and keeps the focused one of a long log", () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => entry(i, `line ${i}`));
    const lines = () => document.querySelectorAll("[data-slot=log-viewer-line]").length;
    const view = render(<LogViewer label="Server" lines={many(500)} defaultFollow={false} />);
    expect(lines()).toBe(500);
    view.unmount();
    render(
      <LogViewer label="Server" lines={many(600)} defaultFollow={false} renderDetail={() => ""} />,
    );
    expect(lines()).toBeLessThan(100);

    // Every row is 24 px high, and lies where the space above it says.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      if (this === box()) return new DOMRect(0, 0, 300, 240);
      let top = Number.parseFloat((this.parentElement as HTMLElement).style.paddingTop || "0");
      for (let each = this.previousElementSibling; each; each = each.previousElementSibling) {
        top += 24 + Number.parseFloat((each as HTMLElement).style.marginTop || "0");
      }
      top += Number.parseFloat((this as HTMLElement).style.marginTop || "0");
      return new DOMRect(0, top - box().scrollTop, 300, 24);
    });
    const press = screen.getAllByRole("button", { name: "Details" })[0] as HTMLElement;
    const goTo = (top: number) => {
      box().scrollTop = top;
      fireEvent.scroll(box());
    };
    sizes(box(), 0);
    Object.defineProperties(box(), {
      clientHeight: { configurable: true, value: 240 },
      offsetHeight: { configurable: true, value: 240 },
      scrollHeight: { configurable: true, value: 14_400 },
    });
    goTo(0);
    act(() => press.focus());
    goTo(9000);
    expect(press).toBeInTheDocument();
    // Another window comes in front: the browser says blur, but the button stays the active element.
    fireEvent.blur(press);
    goTo(9500);
    expect(press).toHaveFocus();
    act(() => box().focus());
    goTo(12_000);
    expect(press).not.toBeInTheDocument();
  });

  it("writes one and several apart", () => {
    const { rerender } = render(<LogViewer label="Server" lines={three} dropped={1} />);
    expect(screen.getByText("1 older line was dropped")).toBeInTheDocument();
    rerender(<LogViewer label="Server" lines={three} dropped={2} />);
    expect(screen.getByText("2 older lines were dropped")).toBeInTheDocument();
  });

  it("keeps silent about new errors unless live", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<LogViewer label="Server" lines={three} />);
    rerender(<LogViewer label="Server" lines={[...three, entry(4, "boom", "error")]} />);
    await passTime(1000);
    expect(said()).not.toContain("boom");
  });

  it("shows where a line came from, and leaves links out with ansi off", () => {
    const link = "\u001B]8;;https://example.com\u0007docs\u001B]8;;\u0007";
    const lines = [{ id: "a", source: "api", text: `see ${link}` }];
    const { rerender } = render(<LogViewer label="Server" lines={lines} />);
    expect(screen.getByText("api")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "docs" })).toBeInTheDocument();
    rerender(<LogViewer label="Server" lines={lines} ansi={false} />);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("refuses a toolbar outside a viewer", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<LogToolbar />)).toThrow("inside a LogViewer");
    vi.restoreAllMocks();
  });
});

describe("while lines come and go", () => {
  const view = (lines: (LogEntry | string)[], props: Partial<LogViewerProps> = {}) => (
    <LogViewer label="Server" lines={lines} locale="en-US" timeZone="UTC" {...props}>
      <LogToolbar />
    </LogViewer>
  );
  const field = () => screen.getByRole("searchbox");
  const details = (at: number) =>
    screen.getAllByRole("button", { name: "Details" })[at] as HTMLElement;
  /** Everything that is said in the next seconds. */
  const heard = async (seconds: number) => {
    const all = new Set<string>();
    for (let n = 0; n < seconds * 10; n += 1) {
      await passTime(100);
      all.add(said());
    }
    return [...all].join("|");
  };

  it("draws only the line that came, and only the lines that a search changes", () => {
    const draws: string[] = [];
    const labels = { level: (level: string) => `${draws.push(level)}` };
    const many = Array.from({ length: 400 }, (_, n) => entry(n, `line ${n}.`));
    const { rerender } = render(view(many, { labels }));
    draws.length = 0;
    rerender(view([...many, entry(400, "new")], { labels }));
    // The line, and its level once more in the toolbar.
    expect(draws.length).toBeLessThan(10);
    draws.length = 0;
    fireEvent.change(field(), { target: { value: "line 7." } });
    expect(draws.length).toBeLessThan(10);
  });

  it("doesn't take lines for new because the last one seen is filtered away", () => {
    const { rerender } = render(view(three, { follow: false }));
    rerender(view(three, { follow: false, levels: ["debug", "info", "warn"] }));
    expect(screen.queryByRole("button", { name: /new line/ })).toBeNull();
    // And counts only those that would be seen.
    const more = [...three, entry(4, "a"), entry(5, "b", "error")];
    rerender(view(more, { follow: false, levels: ["debug", "info", "warn"] }));
    expect(screen.getByRole("button", { name: "1 new line" })).toBeInTheDocument();
  });

  it("lets go when a line is opened, so that it isn't pushed away", () => {
    render(view(three, { renderDetail: () => "more" }));
    fireEvent.click(details(2));
    expect(paused()).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Follow" }));
    fireEvent.click(details(2));
    expect(paused()).toBe(false);
  });

  it("lets go of the end by a scrollbar that is held, and by keys in a line", async () => {
    vi.useFakeTimers();
    render(view(three, { renderDetail: () => "more" }));
    const scroll = (top: number, height: number) => {
      sizes(box(), top);
      Object.defineProperty(box(), "scrollHeight", { configurable: true, value: height });
      fireEvent.scroll(box());
    };
    scroll(800, 1000);
    fireEvent.pointerDown(box());
    await passTime(2000);
    // In a fast log it goes down even so, only slower than the end does.
    scroll(810, 1100);
    expect(paused()).toBe(true);
    fireEvent.pointerUp(document.body);
    fireEvent.click(screen.getByRole("button", { name: "Follow" }));
    await passTime(2000);
    scroll(790, 1200);
    expect(paused()).toBe(false);
    fireEvent.keyDown(details(0), { key: "PageUp" });
    scroll(700, 1300);
    expect(paused()).toBe(true);
  });

  it("knows a finger's scrolling, and lets go of it when the browser takes over", async () => {
    vi.useFakeTimers();
    render(view(three));
    const scroll = (top: number, height: number) => {
      sizes(box(), top);
      Object.defineProperty(box(), "scrollHeight", { configurable: true, value: height });
      fireEvent.scroll(box());
    };
    scroll(800, 1000);
    // The browser takes the finger for scrolling, and sends no pointerup.
    fireEvent.pointerDown(box());
    fireEvent.pointerCancel(box());
    await passTime(2000);
    scroll(810, 1100);
    expect(paused()).toBe(false);
    fireEvent.touchMove(box());
    scroll(700, 1200);
    expect(paused()).toBe(true);
    // The box goes to the end itself, and the browser doesn't go there as well.
    expect(fireEvent.keyDown(box(), { key: "End" })).toBe(false);
    expect(paused()).toBe(false);
  });

  it("stays at a hit near the end, and doesn't take going there for the reader's scrolling", () => {
    render(view(three, { defaultFollow: false }));
    sizes(box(), 100);
    fireEvent.scroll(box());
    fireEvent.change(field(), { target: { value: "gone" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    box().scrollTop = 800;
    fireEvent.scroll(box());
    expect(paused()).toBe(true);
    // The reader's own scrolling to the end counts again.
    fireEvent.wheel(box(), { deltaY: 10 });
    box().scrollTop = 801;
    fireEvent.scroll(box());
    expect(paused()).toBe(false);
  });

  it("folds a line again though the hit in it is stood on", () => {
    render(view([entry(1, "Error: no\n  at needle"), entry(2, "needle")]));
    fireEvent.change(field(), { target: { value: "needle" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(drawn()[0]).toBe("Error: no\n  at needle");
    // What was opened on the way stays open, or the lines would jump at every step.
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(drawn()[0]).toBe("Error: no\n  at needle");
    fireEvent.keyDown(field(), { key: "Enter" });
    fireEvent.click(screen.getByRole("button", { name: "Show less" }));
    expect(drawn()[0]).toBe("Error: no…");
  });

  it("begins the search with what the reader sees, and goes round", () => {
    const at = (top: number) => new DOMRect(0, top, 300, 24);
    render(view(["hit 0", "hit 1", "no", "hit 3", "hit 4"], { defaultFollow: false }));
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      if (this === box()) return new DOMRect(0, 0, 300, 48);
      // The third and the fourth line are in view.
      const row = [...(box().firstElementChild?.children ?? [])].indexOf(this);
      return at(row < 0 ? 0 : (row - 2) * 24);
    });
    const hits = () => document.querySelector("[data-slot=log-viewer-hits]")?.textContent;
    fireEvent.change(field(), { target: { value: "hit" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(hits()).toBe("3 of 4");
    fireEvent.keyDown(field(), { key: "Enter" });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(hits()).toBe("1 of 4");
    // A new search, backwards.
    fireEvent.change(field(), { target: { value: "hit " } });
    fireEvent.keyDown(field(), { key: "Enter", shiftKey: true });
    expect(hits()).toBe("3 of 4");
    fireEvent.change(field(), { target: { value: "hit 0" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(hits()).toBe("1 of 1");
    fireEvent.change(field(), { target: { value: "hit 4" } });
    fireEvent.keyDown(field(), { key: "Enter", shiftKey: true });
    expect(hits()).toBe("1 of 1");
  });

  it("brings the hit itself into view, and not only its line", async () => {
    vi.useFakeTimers();
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    onTestFinished(() => void Reflect.deleteProperty(Element.prototype, "scrollIntoView"));
    render(view([`${"x".repeat(1500)} needle`]));
    fireEvent.change(field(), { target: { value: "needle" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    await passTime(500);
    expect(scrollIntoView.mock.contexts[0]).toBe(document.querySelector("mark"));
    expect(scrollIntoView).toHaveBeenCalledWith(
      expect.objectContaining({ block: "nearest", inline: "nearest" }),
    );
    // And then leaves the reader alone.
    scrollIntoView.mockClear();
    await passTime(2000);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("says the line round a hit, short", async () => {
    vi.useFakeTimers();
    render(view(["first", `one\n${"x".repeat(300)} needle ${"y".repeat(300)}\nthree`]));
    fireEvent.change(field(), { target: { value: "needle" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    await passTime(600);
    expect(said()).toMatch(/^1 of 1: x+ needle y+$/);
    expect(said().length).toBeLessThan(220);
    fireEvent.change(field(), { target: { value: "first" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    await passTime(600);
    expect(said()).toBe("1 of 1: first");
  });

  it("says an error though a search is said at the same time", async () => {
    vi.useFakeTimers();
    const { rerender } = render(view(three, { live: true }));
    rerender(view([...three, entry(4, "boom", "error")], { live: true }));
    await passTime(100);
    fireEvent.change(field(), { target: { value: "disk" } });
    const all = await heard(2);
    expect(all).toContain("Error: boom");
    expect(all).toContain("Search the log: 2");
  });

  it("says no error any more once it isn't live, nor counts it later", async () => {
    vi.useFakeTimers();
    const lines = [...three, entry(4, "boom", "error")];
    const { rerender } = render(view(three, { live: true }));
    rerender(view(lines, { live: true }));
    await passTime(700);
    const more = [...lines, entry(5, "bang", "error")];
    rerender(view(more, { live: true }));
    rerender(view(more));
    expect(await heard(8)).not.toContain("bang");
    rerender(view(more, { live: true }));
    rerender(view([...more, entry(6, "crash", "error")], { live: true }));
    expect(await heard(2)).toContain("Error: crash");
  });

  it("says how many older lines have come, and only after they were asked for", async () => {
    vi.useFakeTimers();
    const older = [entry(-1, "a"), entry(0, "b")];
    const props = { onLoadOlder: () => {} };
    const { rerender } = render(view(three, props));
    rerender(view([entry(0, "b"), ...three], props));
    expect(await heard(1)).not.toContain("loaded");
    rerender(view(three, props));
    fireEvent.click(screen.getByRole("button", { name: "Load older lines" }));
    // A new line comes first.
    rerender(view([...three, entry(4, "new")], props));
    rerender(view([...older, ...three, entry(4, "new")], props));
    expect(await heard(1)).toContain("2 older lines loaded");
    rerender(view([entry(-2, "z"), ...older, ...three], props));
    expect(await heard(6)).not.toContain("1 older");
  });

  describe("lines as text", () => {
    const props = { renderDetail: (line: LogEntry) => `of ${line.text}` };
    const opened = () =>
      [...document.querySelectorAll("[data-slot=log-viewer-detail]")].map((one) => one.textContent);

    it.each<[string, string[], number]>([
      ["older ones come in front", ["a", "b", "c", "d"], 0],
      ["older ones are dropped, which the app says", ["d", "e"], 1],
      ["older ones are dropped, which it doesn't say", ["d", "e"], 0],
      ["new ones come", ["c", "d", "e"], 0],
    ])("keep what is open when %s", (_, lines, dropped) => {
      const { rerender } = render(view(["c", "d"], props));
      fireEvent.click(details(1));
      expect(opened()).toEqual(["of d"]);
      rerender(view(lines, { ...props, dropped }));
      expect(opened()).toEqual(["of d"]);
    });

    it("open nothing when another log comes", () => {
      const { rerender } = render(view(["c", "d"], props));
      fireEvent.click(details(1));
      rerender(view(["x", "y", "z"], props));
      expect(drawn()).toEqual(["x", "y", "z"]);
      expect(opened()).toEqual([]);
    });

    it("take what the app says for right where lines are the same", () => {
      const same = ["tick", "tick", "tick", "tick"];
      const { rerender } = render(view(["tick", ...same], props));
      fireEvent.click(details(1));
      rerender(view([...same, "tick"], { ...props, dropped: 1 }));
      expect(opened()).toEqual(["of tick"]);
      expect(details(0)).toHaveAttribute("aria-expanded", "true");
    });

    it("are read once", () => {
      const labels = { level: vi.fn((level: string) => level) };
      const lines = Array.from({ length: 300 }, (_, n) => `INFO line ${n}`);
      const { rerender } = render(view(lines, { labels }));
      labels.level.mockClear();
      rerender(view([...lines.slice(5), "INFO new"], { labels, dropped: 5 }));
      expect(labels.level.mock.calls.length).toBeLessThan(10);
    });
  });

  it("takes a line of 100,000 breaks at once", () => {
    const from = performance.now();
    render(view([`${"\n".repeat(100_000)}x`, `y${"\n".repeat(100_000)}`]));
    expect(performance.now() - from).toBeLessThan(2000);
    expect(drawn()[1]).toBe("y");
  });
});

describe("marking and copying", () => {
  const lines: LogEntry[] = [
    { ...entry(1, "one"), source: "web" },
    { id: "2", text: "two" },
    entry(3, "Error: no\n  at a\n  at b", "error"),
    entry(4, "four"),
  ];
  const texts = () => document.querySelectorAll("[data-slot=log-viewer-text]");
  const inside = (row: number) => texts()[row]?.querySelector("span")?.firstChild as Text;
  function mark(from: Node, start: number, to: Node, end: number) {
    const selection = document.getSelection() as Selection;
    act(() => {
      selection.setBaseAndExtent(from, start, to, end);
      document.dispatchEvent(new Event("selectionchange"));
    });
  }
  function copy(): string | undefined {
    let copied: string | undefined;
    const clipboardData = { setData: (_: string, text: string) => (copied = text) };
    const isNative = fireEvent.copy(box(), { clipboardData });
    expect(isNative).toBe(copied === undefined);
    return copied;
  }
  const show = (props: Partial<LogViewerProps> = {}) =>
    render(<LogViewer label="Server" lines={lines} locale="en-US" timeZone="UTC" {...props} />);
  afterEach(() => document.getSelection()?.removeAllRanges());

  it("copies each line as one line, cut where it was marked", () => {
    show();
    mark(inside(0), 1, inside(1), 2);
    expect(copy()).toBe("ne\ntw");
    mark(inside(0), 0, inside(3), 4);
    // Folded, and yet whole: it is marked from end to end.
    expect(copy()).toBe(
      "one\ntwo\n10:00:00.005 ERROR Error: no\n  at a\n  at b\n10:00:00.005 INFO four",
    );
    mark(box().querySelector("time")?.firstChild as Text, 0, inside(0), 3);
    expect(copy()).toBe("10:00:00.005 INFO web one");
  });

  it("copies what is folded away only with the end of the line", () => {
    show();
    const dots = texts()[2]?.lastChild as Text;
    mark(inside(2), 7, dots, 1);
    expect(copy()).toBe("no\n  at a\n  at b");
    mark(inside(2), 7, inside(2), 9);
    expect(copy()).toBe("no");
  });

  it("leaves out the next line when a whole one was marked by three presses", () => {
    show();
    mark(inside(0), 0, texts()[1]?.closest("[data-slot=log-viewer-row]") as Node, 0);
    expect(copy()).toBe("one");
  });

  it("leaves to the browser what isn't lines", () => {
    show({ renderDetail: () => <p>more about it</p> });
    expect(copy()).toBeUndefined();
    mark(inside(0), 1, inside(0), 1);
    expect(copy()).toBeUndefined();
    fireEvent.click(screen.getAllByRole("button", { name: "Details" })[0] as HTMLElement);
    const more = screen.getByText("more about it").firstChild as Text;
    mark(more, 0, more, 4);
    expect(copy()).toBeUndefined();
    // From the page into the log.
    mark(document.body, 0, inside(1), 1);
    expect(copy()).toBeUndefined();
  });

  it("marks the log with Ctrl and A, and copies all of it, drawn or not", () => {
    const many = Array.from({ length: 3000 }, (_, n) => ({ id: `${n}`, text: `line ${n}` }));
    show({ lines: many, renderDetail: () => "more" });
    expect(texts().length).toBeLessThan(100);
    const press = screen.getAllByRole("button", { name: "Details" })[0] as HTMLElement;
    expect(fireEvent.keyDown(press, { key: "a", ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(box(), { key: "a" })).toBe(true);
    expect(fireEvent.keyDown(box(), { key: "b", ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(box(), { key: "a", ctrlKey: true })).toBe(false);
    expect(copy()).toBe(many.map((line) => line.text).join("\n"));
    document.getSelection()?.removeAllRanges();
    expect(fireEvent.keyDown(box(), { key: "A", metaKey: true })).toBe(false);
    expect(copy()?.length).toBeGreaterThan(20_000);
    // The A of a Russian keyboard writes another letter.
    expect(fireEvent.keyDown(box(), { key: "ф", code: "KeyA", ctrlKey: true })).toBe(false);
  });

  it("holds still while text is marked, says so, and goes on by itself", () => {
    const { rerender } = show();
    const add = (count: number) =>
      rerender(
        <LogViewer
          label="Server"
          lines={[...lines, ...Array.from({ length: count }, (_, n) => entry(5 + n, "new"))]}
          locale="en-US"
          timeZone="UTC"
        />,
      );
    // A press alone marks nothing.
    mark(inside(1), 1, inside(1), 1);
    add(1);
    expect(screen.queryByRole("button", { name: /new line/ })).toBeNull();
    mark(inside(0), 0, inside(1), 2);
    add(3);
    expect(screen.getByText("Paused, 2 lines wait")).toBeInTheDocument();
    act(() => {
      document.getSelection()?.removeAllRanges();
      document.dispatchEvent(new Event("selectionchange"));
    });
    expect(screen.queryByText(/Paused/)).toBeNull();
    mark(inside(0), 0, inside(1), 2);
    add(5);
    fireEvent.click(screen.getByRole("button", { name: "2 new lines" }));
    expect(String(document.getSelection())).toBe("");
  });
});
