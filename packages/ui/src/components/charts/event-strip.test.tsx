import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { eventPaths, eventPlaces } from "../../lib/event-strip-math.js";
import { EventStrip, type EventStripProps, type EventStripRow } from "./event-strip.js";

const at = (time: string) => `2026-05-04T${time}Z`;
const rows: EventStripRow[] = [
  { id: "a", label: "Server 1", events: [at("10:40"), at("10:01"), at("10:02"), at("10:02")] },
  { id: "b", label: "Server 2", events: [at("10:03"), at("11:00")] },
  { id: "c", label: "Server 3", events: [] },
];
const strip = (props: Partial<EventStripProps> = {}) => (
  <EventStrip
    label="Restarts"
    rows={rows}
    from={at("10:00")}
    to={at("11:00")}
    locale="en-US"
    {...props}
  />
);
const slider = () => screen.getByRole("slider", { name: "Restarts" });
const says = () => slider().getAttribute("aria-valuetext");
const key = (name: string) => fireEvent.keyDown(slider(), { key: name });
const all = (slot: string) => document.querySelectorAll(`[data-slot=event-strip-${slot}]`);
const tooltip = () => document.querySelector("[data-slot=chart-tooltip]");

describe("EventStrip", () => {
  it("says row, count and stretch, and moves along a row and between rows", () => {
    render(strip());
    fireEvent.focus(slider());
    expect(says()).toBe("Server 1, 3 events between 10:00 AM and 10:05 AM");
    key("ArrowRight");
    expect(says()).toBe("Server 1, 1 event between 10:40 AM and 10:45 AM");
    key("ArrowRight");
    expect(says()).toBe("Server 1, 1 event between 10:40 AM and 10:45 AM");
    key("ArrowDown");
    expect(says()).toBe("Server 2, 1 event between 10:55 AM and 11:00 AM");
    key("Home");
    expect(says()).toBe("Server 2, 1 event between 10:00 AM and 10:05 AM");
    key("ArrowDown");
    expect(says()).toBe("Server 3, no events");
    key("ArrowUp");
    expect(says()).toContain("Server 2");
  });

  it("takes events in any order and counts them by stretch in the table", () => {
    render(strip());
    const table = screen.getByRole("table");
    expect(table).toHaveTextContent("TimeServer 1Server 2Server 3");
    expect(table).toHaveTextContent("10:00 AM310");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("6 events in 3 rows.");
  });

  it("lines rows up on a shared event and says which lack it", () => {
    render(strip({ from: undefined, to: undefined, alignOn: { a: at("10:01"), b: at("10:03") } }));
    expect(screen.getByRole("figure")).toHaveTextContent("* Server 3, nothing to line it up on");
    fireEvent.focus(slider());
    expect(says()).toBe("Server 1, 3 events between 0 min and +5 min");
    // Nobody counted its events at these times: no column of zeros.
    expect(screen.getByRole("table")).not.toHaveTextContent("Server 3");
    expect(screen.getByRole("figure")).toHaveTextContent("Shared event: 0 min");
    key("ArrowDown");
    key("ArrowDown");
    expect(tooltip()).toHaveTextContent(/^Server 3, nothing to line it up on$/);
  });

  it("draws 50,000 events as a few paths, and places them quickly", () => {
    const many = [
      { id: "a", label: "Server", events: Array.from({ length: 50_000 }, (_, i) => i * 100) },
    ];
    const times = Array.from({ length: 5 }, () => {
      const start = performance.now();
      eventPaths(eventPlaces(many).rows[0]?.slots ?? new Map());
      return performance.now() - start;
    });
    expect(Math.min(...times)).toBeLessThan(50);
    render(<EventStrip label="Many" rows={many} />);
    expect(all("stroke").length).toBeLessThanOrEqual(3);
    expect(document.querySelectorAll("*").length).toBeLessThan(300);
  });

  it("gives closer events one stroke with a strength", () => {
    render(strip());
    expect(Array.from(all("stroke"), (path) => path.getAttribute("data-strength"))).toEqual([
      "1",
      "2",
      "1",
    ]);
  });

  it("has a line of its own for events that are all at one moment", () => {
    const places = eventPlaces([{ id: "a", events: [1000, 1000, 1000] }]);
    expect(places.to - places.from).toBe(60_000);
    expect([...(places.rows[0]?.slots ?? [])]).toEqual([[300, 3]]);
  });

  it("marks moments, and picks a row with Enter and the button", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(strip({ markers: [{ at: at("10:30"), label: "Deploy" }], onValueChange: change }));
    expect(all("marker")).toHaveLength(1);
    expect(screen.getByRole("figure")).toHaveTextContent("Deploy: 10:30 AM");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(change).toHaveBeenLastCalledWith("a");
    await user.click(screen.getByRole("button", { name: "Deselect Server 1" }));
    expect(change).toHaveBeenLastCalledWith(null);
  });

  it("is empty without events", () => {
    render(strip({ rows: [] }));
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("merges className last, forwards ref, and renders on a server", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(strip({ ref, className: "opacity-50" } as never));
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(renderToString(strip())).toContain("event-strip");
  });

  it("writes for a German reader once the page has hydrated, without a complaint", async () => {
    const container = document.body.appendChild(document.createElement("div"));
    const chart = <EventStrip label="Restarts" rows={rows} alignOn={{ a: at("10:01") }} />;
    container.innerHTML = renderToString(chart);
    const Numbers = Intl.NumberFormat;
    // A call with no locale formats in German, as a visitor's browser would.
    vi.spyOn(Intl, "NumberFormat").mockImplementation(
      class extends Numbers {
        constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
          super(locales ?? "de-DE", options);
        }
      },
    );
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      hydrateRoot(container, chart);
    });
    expect(complaint).not.toHaveBeenCalled();
    expect(container).toHaveTextContent("Min.");
    vi.restoreAllMocks();
    container.remove();
  });

  it("leaves out what is no time or outside the line, and draws many on one place stronger", () => {
    const events = [5000, "soon", 9000, 1000, 2000, 2000, 2000, 2000, 2000];
    const all = eventPlaces([{ id: "a", events }]);
    expect([all.from, all.to]).toEqual([1000, 9000]);
    const cut = eventPlaces([{ id: "a", events }], { from: 2000, to: 5000 });
    expect([...(cut.rows[0]?.slots ?? [])]).toEqual([
      [600, 1],
      [0, 5],
    ]);
    expect(eventPaths(cut.rows[0]?.slots ?? new Map()).map((p) => p.strength)).toEqual([1, 3]);
    const none = eventPlaces([{ id: "a", events: [] }]);
    expect([none.from, none.to]).toEqual([-30_000, 30_000]);
  });

  const one = (events: (number | string)[], props: Partial<EventStripProps> = {}) => (
    <EventStrip
      label="Restarts"
      rows={[{ id: "a", label: "A", events }]}
      locale="en-US"
      {...props}
    />
  );
  const ticks = () => Array.from(all("tick"), (t) => t.textContent);
  const DAY = 86_400_000;

  it.each([
    [30_000, "12:00:00 AMJan 1", "12:00:30 AM"],
    [3_600_000, "12:00 AMJan 1", "1:00 AM"],
    [3 * DAY, "12:00 AMJan 1", "12:00 AMJan 4"],
    [90 * DAY, "Jan 11970", "Apr 1"],
  ])("writes times as finely as a line of %i ms needs, and their day once", (span, first, last) => {
    render(one([0, span]));
    expect([ticks()[0], ticks()[2]]).toEqual([first, last]);
  });

  it.each([
    [60_000, "+60 sec"],
    [3_600_000, "+60 min"],
    [DAY, "+24 hr"],
    [3 * DAY, "+3 days"],
  ])("counts %i ms after the shared event in a unit that fits", (span, last) => {
    render(one([0, span], { alignOn: { a: 0 } }));
    expect(ticks().at(-1)).toBe(last);
    expect(all("marker")).toHaveLength(1);
  });

  it("goes to the ends of a row, and leaves other keys to the slider", () => {
    render(strip());
    fireEvent.focus(slider());
    key("End");
    expect(says()).toContain("10:40 AM and 10:45 AM");
    key("ArrowLeft");
    expect(says()).toContain("10:00 AM and 10:05 AM");
    key("PageUp");
    expect(says()).toContain("Server 1, 1 event");
    key("ArrowUp");
    expect(says()).toContain("Server 1");
  });

  it("marks the row one is on and the picked one, with a tooltip", () => {
    const { rerender } = render(strip());
    expect(document.querySelector("[data-active], [data-picked]")).toBeNull();
    expect(all("action")).toHaveLength(0);
    expect(all("notes")).toHaveLength(0);
    expect(all("marker")).toHaveLength(0);
    fireEvent.focus(slider());
    key("ArrowDown");
    const rowsWith = (name: string) => Array.from(all("row"), (r) => r.hasAttribute(name));
    expect(rowsWith("data-active")).toEqual([false, true, false]);
    expect(tooltip()).toHaveTextContent("Server 210:00 AM – 10:05 AM1 event");
    rerender(strip({ value: "c" }));
    expect(rowsWith("data-picked")).toEqual([false, false, true]);
    expect(Array.from(all("name"), (r) => r.hasAttribute("data-picked"))).toEqual([
      false,
      false,
      true,
    ]);
    expect(screen.getByRole("button", { name: "Select Server 2" })).toBeInTheDocument();
  });

  it("says what to do, and takes marks only inside the line", () => {
    const markers = ["nonsense", at("09:00"), at("12:00")].map((at) => ({ at, label: "Off" }));
    render(strip({ markers, onValueChange: () => {} }));
    expect(all("marker")).toHaveLength(0);
    expect(all("action-text")[0]).toHaveTextContent("Point at a row to select it");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows a row's own colour, and many on one place wider", () => {
    const rows = [{ id: "a", label: "A", tone: "red", events: [1, 1, 1, 1, 1, 9000] }];
    render(<EventStrip label="Restarts" rows={rows} />);
    const strokes = Array.from(all("stroke"));
    expect(strokes.map((s) => s.getAttribute("stroke"))).toEqual(["red", "red"]);
    expect(strokes.map((s) => s.getAttribute("stroke-width"))).toEqual(["1.5", "2"]);
  });

  it("keeps the rows when none of them can be lined up, and names them", () => {
    render(strip({ alignOn: {}, from: undefined, to: undefined }));
    expect(all("row")).toHaveLength(3);
    expect(all("note")).toHaveLength(3);
    expect(document.querySelector("[data-slot=event-strip-name]")).toHaveTextContent("Server 1 *");
    fireEvent.focus(slider());
    expect(says()).toBe("Server 1, nothing to line it up on");
    expect(all("tooltip")).toHaveLength(0);
  });

  it("keeps its place when rows are sorted again, and the focus when all of them go", () => {
    const { rerender } = render(strip({ onValueChange: () => {} }));
    fireEvent.focus(slider());
    key("ArrowDown");
    rerender(strip({ onValueChange: () => {}, rows: [...rows].reverse() }));
    expect(says()).toContain("Server 2");
    screen.getByRole("button", { name: "Select Server 2" }).focus();
    rerender(strip({ onValueChange: () => {}, rows: [] }));
    expect(screen.getByText("No data")).toHaveFocus();
  });

  const first = () => {
    fireEvent.focus(slider());
    return says();
  };

  it("counts by the hours and days of the time zone, also when the clocks change", () => {
    const timeZone = "Asia/Kolkata"; // Half an hour off the hours of UTC.
    const { unmount } = render(
      one(["2026-05-04T00:10", "2026-05-04T23:50"], {
        from: "2026-05-04",
        to: "2026-05-04T23:59",
        timeZone,
      }),
    );
    expect(first()).toBe("A, 1 event between 12:00 AM and 1:00 AM");
    unmount();
    // Berlin: 25 October 2026 has 25 hours, and the hour from two to three twice.
    const berlin = render(
      one(["2026-10-25T00:30Z", "2026-10-25T01:30Z"], {
        from: "2026-10-25",
        to: "2026-10-25T23:59",
        timeZone: "Europe/Berlin",
      }),
    );
    expect(first()).toBe("A, 1 event between 2:00 AM GMT+2 and 2:00 AM GMT+1");
    berlin.unmount();
    render(
      one(["2026-10-25T12:00Z"], {
        from: "2026-10-10",
        to: "2026-11-01",
        timeZone: "Europe/Berlin",
      }),
    );
    expect(first()).toBe("A, 1 event between Oct 25, 2026 and Oct 26, 2026");
  });

  it("speaks of no time beyond the ends of the line, and never of one between two alike", () => {
    const { rerender } = render(one([at("10:02:10"), at("10:58:40")]));
    expect(first()).toBe("A, 1 event between 10:02 AM and 10:05 AM");
    key("End");
    expect(says()).toBe("A, 1 event between 10:55 AM and 10:58 AM");
    rerender(one([at("10:00"), at("10:55:40")]));
    key("End");
    expect(says()).toBe("A, 1 event between 10:55:00 AM and 10:55:40 AM");
    rerender(one([1, 5]));
    key("Home");
    expect(says()).toMatch(/between 12:00:00\.001 AM and 12:00:00\.00[2-5] AM$/);
  });

  it("cuts a long lined up line at whole days from the shared event, not at months", () => {
    const cut = (from: number, to: number, events: number[]) => {
      const places = eventPlaces([{ id: "a", events }], { from, to, alignOn: { a: 0 } });
      const { unit, rows } = places;
      return { unit, borders: rows[0]?.stretches.flatMap((s) => [s.from / DAY, s.to / DAY]) };
    };
    const days = [-20, 1, 130].map((n) => n * DAY);
    expect(cut(-20 * DAY, 140 * DAY, days)).toEqual({
      unit: "day",
      borders: [-20, -10, 0, 10, 130, 140],
    });
    // The first border is a round one: no stretch of no length before it.
    expect(
      eventPlaces([{ id: "a", events: [0] }], { from: 0, to: DAY }).rows[0]?.stretches,
    ).toEqual([{ from: 0, to: 3_600_000, count: 1 }]);
    expect(cut(-DAY / 24, DAY / 24, [0]).unit).toBe("minute");
  });

  it("says the day once where a stretch lies in one, on a line of several", () => {
    const { rerender } = render(one([at("10:00"), "2026-05-06T10:00Z"]));
    expect(first()).toBe("A, 1 event between May 4, 2026, 10:00 AM and 12:00 PM");
    rerender(one([at("10:00"), "2027-05-04"]));
    key("Home");
    expect(says()).toBe("A, 1 event between May 2026 and June 2026");
    expect(ticks()).toEqual(["May 42026", "Nov 2", "May 42027"]);
  });

  it("writes how many there are in the language of the reader", () => {
    const { rerender } = render(one(Array.from({ length: 5000 }, (_, i) => i)));
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("5,000 events in 1 row.");
    rerender(one([1, 1, 1, 9000], { locale: "ar-EG" }));
    expect(screen.getByRole("table")).toHaveTextContent("٣");
  });

  it("tells a line without events from one without data", () => {
    const { rerender } = render(strip({ rows: rows.map((row) => ({ ...row, events: [] })) }));
    expect(all("row")).toHaveLength(3);
    expect(first()).toBe("Server 1, no events");
    expect(tooltip()).toHaveTextContent(/^Server 1, no events$/);
    expect(screen.queryByText("No data")).toBeNull();
    rerender(strip({ rows: rows.map((row) => ({ ...row, events: [] })), to: undefined }));
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("begins at the picked row", () => {
    render(strip({ defaultValue: "b", onValueChange: () => {} }));
    expect(first()).toContain("Server 2");
  });

  it("draws one, a few and many by height and width, all of them in full colour", () => {
    render(one([0, 100, 100, 200, 200, 200, 200, 200]));
    const strokes = Array.from(all("stroke"));
    const tops = strokes.map((s) => Number(/M\d+ ([\d.]+)V1/.exec(s.getAttribute("d") ?? "")?.[1]));
    expect(tops).toEqual([0.4, 0.2, 0]);
    for (const stroke of strokes) expect(stroke).not.toHaveAttribute("stroke-opacity");
  });

  it("picks nothing where nobody asked for it", () => {
    render(strip());
    fireEvent.focus(slider());
    key("Enter");
    expect(document.querySelector("[data-picked]")).toBeNull();
  });

  it("marks and notes only the rows that can't be lined up", () => {
    render(strip({ alignOn: { a: at("10:01"), b: at("10:03") }, from: undefined, to: undefined }));
    const names = Array.from(all("name"), (name) => name.textContent);
    expect(names).toEqual(["Server 1", "Server 2", "Server 3 *"]);
    expect(Array.from(all("note"), (note) => note.textContent)).toEqual([
      expect.not.stringContaining("Server"),
      "* Server 3, nothing to line it up on",
    ]);
  });

  it("draws for the eye from left to right, and leaves the words to the slider and the table", () => {
    render(strip());
    expect(all("body")[0]).toHaveAttribute("dir", "ltr");
    for (const slot of ["names", "rows", "axis"])
      expect(all(slot)[0]).toHaveAttribute("aria-hidden", "true");
    expect(all("tick-major")).toHaveLength(1);
    const colours = Array.from(all("stroke"), (stroke) => stroke.getAttribute("stroke"));
    expect(new Set(colours).size).toBe(2);
    expect(colours).not.toContain(null);
  });

  it("marks the stretch that it speaks of, and says it beside the button", () => {
    render(strip({ onValueChange: () => {} }));
    expect(all("active")).toHaveLength(0);
    fireEvent.focus(slider());
    expect(all("active")).toHaveLength(1);
    expect(all("active")[0]?.parentElement).toBe(all("row")[0]);
    expect(all("action-text")[0]).toHaveTextContent(says() ?? "nothing");
  });

  it("has no axe violations", async () => {
    render(strip({ onValueChange: () => {} }));
    await expectNoA11yViolations(document.body);
  });
});
