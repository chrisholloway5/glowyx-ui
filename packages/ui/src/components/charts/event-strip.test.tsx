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

describe("EventStrip", () => {
  it("says row, count and stretch, and moves along a row and between rows", () => {
    render(strip());
    fireEvent.focus(slider());
    expect(says()).toBe("Server 1, 3 events between 10:00 and 10:05");
    key("ArrowRight");
    expect(says()).toBe("Server 1, 1 event between 10:40 and 10:45");
    key("ArrowRight");
    expect(says()).toBe("Server 1, 1 event between 10:40 and 10:45");
    key("ArrowDown");
    expect(says()).toBe("Server 2, 1 event between 10:55 and 11:00");
    key("Home");
    expect(says()).toBe("Server 2, 1 event between 10:00 and 10:05");
    key("ArrowDown");
    expect(says()).toBe("Server 3, no events");
    key("ArrowUp");
    expect(says()).toContain("Server 2");
  });

  it("takes events in any order and counts them by stretch in the table", () => {
    render(strip());
    const table = screen.getByRole("table");
    expect(table).toHaveTextContent("TimeServer 1Server 2Server 3");
    expect(table).toHaveTextContent("10:00310");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("6 events in 3 rows.");
  });

  it("lines rows up on a shared event and says which lack it", () => {
    render(strip({ from: undefined, to: undefined, alignOn: { a: at("10:01"), b: at("10:03") } }));
    expect(screen.getByRole("figure")).toHaveTextContent("* Server 3, nothing to line it up on");
    fireEvent.focus(slider());
    expect(says()).toMatch(
      /^Server 1, \d events? between 0 min and \+1 min|^Server 1, 3 events between 0 min/,
    );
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
    expect(screen.getByRole("figure")).toHaveTextContent("Deploy: 10:30");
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
    [30_000, /^00:00:00$/],
    [3_600_000, /^00:00$/],
    [3 * DAY, /Jan 1/],
  ])("writes times as finely as a line of %i ms needs", (span, first) => {
    render(one([0, span]));
    expect(ticks()[0]).toMatch(first);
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
    expect(says()).toBe("Server 1, 1 event between 10:40 and 10:45");
    key("ArrowLeft");
    expect(says()).toBe("Server 1, 3 events between 10:00 and 10:05");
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
    expect(document.querySelector("[data-slot*=tooltip]")).toHaveTextContent(
      "Server 210:001 event",
    );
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

  it("has no axe violations", async () => {
    render(strip({ onValueChange: () => {} }));
    await expectNoA11yViolations(document.body);
  });
});
