import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { createRef, Profiler } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { type LogEntry, parseLogLine, useLogBuffer } from "../../lib/log-viewer-data.js";
import { LogViewer } from "./log-viewer.js";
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

/** jsdom lays nothing out, so the box's sizes are given to it. */
function sizes(element: HTMLElement, scrollTop: number) {
  Object.defineProperties(element, {
    scrollHeight: { configurable: true, value: 1000 },
    clientHeight: { configurable: true, value: 200 },
    scrollTop: { configurable: true, writable: true, value: scrollTop },
  });
}

afterEach(() => vi.useRealTimers());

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
  ])("reads %s", (line, expected) => {
    expect(parseLogLine(line)).toMatchObject(expected);
  });

  it("gives every line an id of its own, and leaves broken JSON as text", () => {
    expect(parseLogLine("a").id).not.toBe(parseLogLine("a").id);
    expect(parseLogLine("{oops").text).toBe("{oops");
    expect(parseLogLine("toString: x").level).toBeUndefined();
  });
});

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
