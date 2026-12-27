import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactElement, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  TimeGrid,
  TimeGridAllDay,
  TimeGridColumn,
  type TimeGridColumnData,
  TimeGridHeader,
  type TimeGridItem,
  TimeGridNow,
  type TimeGridProps,
} from "./time-grid.js";

/** Thursday 24 December 2026, 14:20 in Berlin. */
const now = "2026-12-24T13:20:00Z";
const week: TimeGridColumnData[] = [21, 22, 23, 24, 25, 26, 27].map((day) => ({
  id: `2026-12-${day}`,
  date: `2026-12-${day}`,
}));

interface Box extends TimeGridItem {
  id: string;
  title: string;
}
type Props = Partial<TimeGridProps> & { items?: Record<string, Box[]>; allDay?: boolean };

function Week({ items = {}, allDay = false, columns = week, ...props }: Props) {
  return (
    <TimeGrid
      aria-label="Week"
      locale="en-GB"
      timeZone="Europe/Berlin"
      now={now}
      startHour={8}
      endHour={18}
      columns={columns}
      {...props}
    >
      <TimeGridHeader>
        {allDay ? (
          <TimeGridAllDay lanes={[[{ id: "fair", column: 1, span: 3 }]]}>
            {() => <button type="button">Book fair</button>}
          </TimeGridAllDay>
        ) : null}
      </TimeGridHeader>
      {columns.map(({ id }) => (
        <TimeGridColumn key={id} columnId={id} items={items[id]}>
          {({ title }, { outside }) => (
            <button type="button" data-side={outside}>
              {title}
            </button>
          )}
        </TimeGridColumn>
      ))}
      <TimeGridNow />
    </TimeGrid>
  );
}

const slot = (name: string | RegExp) => screen.getByRole("gridcell", { name });
const all = (name: string) => [...document.querySelectorAll(`[data-slot=time-grid-${name}]`)];
const item = (id: string, top: number, height: number, title = id): Box => ({
  id,
  top,
  height,
  title,
});

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse(now), toFake: ["Date", "setTimeout", "clearTimeout"] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("the ground", () => {
  it("is a grid with a head for each day and a cell for each slot", () => {
    render(<Week />);
    const grid = screen.getByRole("grid", { name: "Week" });
    expect(within(grid).getAllByRole("columnheader")).toHaveLength(7);
    expect(within(grid).getAllByRole("gridcell")).toHaveLength(7 * 20);
    expect(slot("Monday 21 December, 08:00")).toHaveAttribute("aria-colindex", "1");
    expect(slot("Thursday 24 December, today, 14:30")).toHaveAttribute("aria-colindex", "4");
    const today = within(grid).getByRole("columnheader", { name: "Thursday 24 December, today" });
    expect(today).toHaveAttribute("aria-current", "date");
  });

  it("joins slots that would be lower than 24 px", () => {
    const { rerender } = render(<Week hourHeight="compact" />);
    expect(all("slot")).toHaveLength(7 * 10);
    rerender(<Week hourHeight="roomy" slotMinutes={15} endHour={9} />);
    expect(all("slot")).toHaveLength(7 * 2);
  });

  it("writes hours as the language does, or as you like", () => {
    const { rerender } = render(<Week locale="en-US" />);
    expect(all("hour").map(({ textContent }) => textContent)).toEqual(
      ["8", "9", "10", "11", "12", "1", "2", "3", "4", "5"].map(
        (hour, i) => `${hour}\u00a0${i < 4 ? "AM" : "PM"}`,
      ),
    );
    rerender(<Week locale="en-US" hourCycle={24} endHour={10} />);
    expect(all("hour").map(({ textContent }) => textContent)).toEqual(["08:00", "09:00"]);
    rerender(<Week endHour={10} renderHour={(minutes) => `${minutes} min`} />);
    expect(all("hour")[0]).toHaveTextContent("480 min");
  });

  it("shades what lies outside the hours of the grid or of a column", () => {
    const nine = [{ start: "09:00", end: "17:00" }];
    const columns = [
      { id: "a", label: "Room A", date: "2026-12-24" },
      { id: "b", label: "Room B", date: "2026-12-24", businessHours: [] },
    ];
    render(<Week columns={columns} businessHours={nine} />);
    const [first, second] = all("column");
    expect(first?.querySelectorAll("[data-slot=time-grid-closed]")).toHaveLength(2);
    expect(second?.querySelectorAll("[data-slot=time-grid-closed]")).toHaveLength(1);
    expect(screen.getByRole("columnheader", { name: "Room B, Thursday 24 December, today" }));
  });

  it("does without dates, for the days of any week", () => {
    render(<Week columns={[{ id: "1", label: "Monday" }]} />);
    expect(slot("Monday, 08:00")).toBeInTheDocument();
    expect(all("now")).toHaveLength(0);
  });

  it("draws the hours alone without columns", () => {
    render(<Week columns={[]} />);
    expect(all("hour")).toHaveLength(10);
  });
});

describe("the clocks", () => {
  it("hatches 02:00 on the day it doesn't exist in the zone, which can't be picked", async () => {
    const onSlotPress = vi.fn();
    const columns = [{ id: "d", date: "2026-03-29" }];
    const { rerender } = render(
      <Week columns={columns} startHour={0} endHour={6} onSlotPress={onSlotPress} />,
    );
    expect(all("missing")).toHaveLength(1);
    // As many rows as on any other day.
    expect(all("slot")).toHaveLength(12);
    const gone = slot(/02:30, doesn’t exist/);
    expect(gone).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(gone);
    expect(onSlotPress).not.toHaveBeenCalled();
    fireEvent.click(slot("Sunday 29 March, 03:00"));
    expect(onSlotPress).toHaveBeenCalledOnce();
    rerender(<Week columns={columns} startHour={0} endHour={6} timeZone="America/New_York" />);
    expect(all("missing")).toHaveLength(0);
  });

  it("says the two offsets of the hour that comes twice", () => {
    render(<Week columns={[{ id: "d", date: "2026-10-25" }]} startHour={0} endHour={6} />);
    expect(all("slot")).toHaveLength(12);
    expect(slot("Sunday 25 October, 02:00, comes twice, in GMT+2 and GMT+1")).toBeInTheDocument();
    expect(all("offsets")[0]).toHaveTextContent("GMT+2, GMT+1");
  });

  it("puts the line of the present time into today's column of the zone, and moves it", () => {
    const { rerender } = render(<Week />);
    const line = () => (all("now-line")[0] as HTMLElement).style.top;
    expect(all("now").map((each) => (each as HTMLElement).style.gridColumn)).toEqual(["5"]);
    const before = line();
    act(() => vi.advanceTimersByTime(60_000));
    expect(line()).not.toBe(before);
    // It is half past five on Friday there.
    rerender(<Week timeZone="Pacific/Kiritimati" startHour={0} />);
    expect(all("now").map((each) => (each as HTMLElement).style.gridColumn)).toEqual(["6"]);
    rerender(<Week startHour={15} />);
    expect(all("now")).toHaveLength(0);
  });
});

describe("items", () => {
  it("are in the slot they begin in, in the order they are given", () => {
    render(<Week items={{ "2026-12-22": [item("Choir", 600, 90), item("Lunch", 725, 60)] }} />);
    expect(slot("Tuesday 22 December, 10:00 Choir")).toContainElement(screen.getByText("Choir"));
    expect(slot("Tuesday 22 December, 12:00 Lunch")).toContainElement(screen.getByText("Lunch"));
  });

  it("are a strip at the edge when they lie outside the hours", () => {
    render(
      <Week
        items={{
          "2026-12-22": [
            item("Swim", 360, 60),
            item("Early train", 450, 60),
            item("Run", 400, 30),
            item("Cinema", 1200, 120),
          ],
        }}
      />,
    );
    const place = (title: string) => screen.getByText(title).parentElement as HTMLElement;
    expect(screen.getByText("Swim")).toHaveAttribute("data-side", "before");
    expect(place("Run").style.width).toBe(place("Swim").style.width);
    expect(place("Run").style.insetInlineStart).not.toBe(place("Swim").style.insetInlineStart);
    expect(screen.getByText("Cinema")).toHaveAttribute("data-side", "after");
    // It goes on until half past eight, so what is left of it has its real height.
    expect(screen.getByText("Early train")).not.toHaveAttribute("data-side");
    expect(place("Early train").style.top).toBe("calc(var(--glowyx-time-grid-hour) * 0)");
    expect(place("Early train").style.height).toBe("calc(var(--glowyx-time-grid-hour) * 0.5)");
  });
});

describe("the keyboard", () => {
  it("has one Tab stop that the arrows move", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    render(<Week columns={week.slice(0, 2)} />);
    await user.tab();
    expect(slot("Monday 21 December, 08:00")).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowRight}");
    expect(slot("Tuesday 22 December, 08:30")).toHaveFocus();
    await user.keyboard("{PageDown}");
    expect(slot("Tuesday 22 December, 11:30")).toHaveFocus();
    await user.keyboard("{Home}{Control>}{End}{/Control}");
    expect(slot("Tuesday 22 December, 17:30")).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it("begins at the time it is scrolled to, today", async () => {
    vi.useRealTimers();
    vi.setSystemTime(now);
    onTestFinished(() => void vi.useRealTimers());
    const user = userEvent.setup();
    render(<Week scrollTo="09:30" />);
    await user.tab();
    expect(slot("Thursday 24 December, today, 09:30")).toHaveFocus();
  });

  it("goes on to an item, and up to the row for whole days", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    render(
      <Week allDay columns={week.slice(0, 2)} items={{ "2026-12-22": [item("Choir", 480, 60)] }} />,
    );
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "Choir" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("button", { name: "Book fair" })).toHaveFocus();
  });

  it("picks a slot with Enter and Space, and several with Shift", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    // Without the details: a failure would print the whole page they hang on.
    const picked: unknown[] = [];
    let element: HTMLElement | undefined;
    render(
      <Week
        columns={week.slice(0, 2)}
        onSlotPress={(id, minutes, details) => {
          picked.push([id, minutes]);
          element = details.element;
        }}
        onSlotRange={(...args) => picked.push(args.slice(0, 3))}
      />,
    );
    await user.tab();
    await user.keyboard("{ArrowDown}{Enter}{ArrowDown} ");
    expect(picked.splice(0)).toEqual([
      ["2026-12-21", 510],
      ["2026-12-21", 540],
    ]);
    expect(element).toBe(slot("Monday 21 December, 09:00"));
    await user.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
    expect(all("mark")[0]).toHaveTextContent("09:00 – 10:30");
    expect(screen.getAllByRole("gridcell", { selected: true })).toHaveLength(3);
    await user.keyboard("{Enter}");
    expect(picked).toEqual([["2026-12-21", 540, 630]]);
    expect(all("mark")).toHaveLength(0);
    // Two days are no length of time.
    await user.keyboard("{Shift>}{ArrowUp}{ArrowRight}{/Shift}");
    expect(all("mark")).toHaveLength(0);
    expect(slot("Tuesday 22 December, 09:30")).toHaveFocus();
  });

  it("picks also where an item has the focus: what is marked with Enter, its slot with Shift", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    const picked: unknown[] = [];
    const onItem = vi.fn();
    render(
      <Week
        columns={week.slice(0, 2)}
        items={{ "2026-12-21": [item("Choir", 540, 60)] }}
        onClick={({ target }) => {
          if (target instanceof HTMLButtonElement) onItem();
        }}
        onSlotPress={(...args) => picked.push(args.slice(0, 2))}
        onSlotRange={(...args) => picked.push(args.slice(0, 3))}
      />,
    );
    await user.tab();
    await user.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
    expect(screen.getByRole("button", { name: "Choir" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(picked.splice(0)).toEqual([["2026-12-21", 480, 570]]);
    expect(all("mark")).toHaveLength(0);
    await user.keyboard("{Shift>}{Enter}{/Shift}");
    expect(picked.splice(0)).toEqual([["2026-12-21", 540]]);
    expect(onItem).not.toHaveBeenCalled();
    // By itself the key is the item's.
    await user.keyboard("{Enter} ");
    expect(picked).toEqual([]);
    expect(onItem).toHaveBeenCalledTimes(2);
  });

  it("marks the whole column somebody is in with Ctrl+A", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    const picked: unknown[] = [];
    render(<Week onSlotRange={(...args) => picked.push(args.slice(0, 3))} />);
    act(() => slot("Wednesday 23 December, 10:00").focus());
    await user.keyboard("{Control>}a{/Control}");
    expect(all("column")[2]).toContainElement(all("mark")[0] as HTMLElement);
    await user.keyboard(" ");
    expect(picked).toEqual([["2026-12-23", 480, 1080]]);
  });

  it("ends what is marked before an hour that doesn't exist", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    const picked: unknown[] = [];
    render(
      <Week
        columns={[{ id: "d", date: "2026-03-29" }]}
        startHour={0}
        endHour={6}
        scrollTo="01:00"
        onSlotRange={(...args) => picked.push(args.slice(0, 3))}
      />,
    );
    await user.tab();
    await user.keyboard("{Shift>}{ArrowDown}{ArrowDown}{ArrowDown}{/Shift}{Enter}");
    expect(picked).toEqual([["d", 60, 120]]);
  });
});

describe("the pointer", () => {
  it("presses a slot, but not through an item", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    const picked: unknown[] = [];
    render(
      <Week
        items={{ "2026-12-22": [item("Choir", 600, 90)] }}
        onSlotPress={(...args) => picked.push(args.slice(0, 2))}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Choir" }));
    expect(picked).toEqual([]);
    await user.click(slot("Tuesday 22 December, 10:00 Choir"));
    expect(picked).toEqual([["2026-12-22", 600]]);
    // Let go on another slot.
    await user.pointer([
      { keys: "[MouseLeft>]", target: slot("Tuesday 22 December, 12:00") },
      { target: slot("Friday 25 December, 13:00") },
      { keys: "[/MouseLeft]" },
    ]);
    expect(picked).toHaveLength(1);
  });

  it("ends a drag with Escape: the button that comes up after it picks nothing", () => {
    const picked: unknown[] = [];
    const onKeyDown = vi.fn();
    let under: Element | null = null;
    Object.assign(document, { elementFromPoint: () => under });
    onTestFinished(() => void Reflect.deleteProperty(document, "elementFromPoint"));
    render(
      <Week
        onKeyDown={onKeyDown}
        onSlotPress={(...args) => picked.push(args.slice(0, 2))}
        onSlotRange={(...args) => picked.push(args.slice(0, 3))}
      />,
    );
    const from = slot("Tuesday 22 December, 10:00");
    const to = slot("Tuesday 22 December, 11:30");
    const moveTo = (next: Element) => {
      under = next;
      fireEvent.mouseMove(document, { buttons: 1 });
    };
    fireEvent.mouseDown(from);
    moveTo(to);
    expect(all("mark")[0]).toHaveTextContent("10:00 – 12:00");
    fireEvent.keyDown(from, { key: "Escape" });
    expect(all("mark")).toHaveLength(0);
    // The button is still down.
    moveTo(slot("Tuesday 22 December, 12:30"));
    expect(all("mark")).toHaveLength(0);
    fireEvent.mouseUp(to);
    expect(picked).toEqual([]);
    // The key ended the drag, and not the dialog around it.
    expect(onKeyDown).not.toHaveBeenCalled();

    fireEvent.mouseDown(from);
    moveTo(to);
    fireEvent.mouseUp(to);
    expect(picked).toEqual([["2026-12-22", 600, 720]]);
  });

  it("does nothing in a grid that only shows", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    render(<Week />);
    await user.click(slot("Tuesday 22 December, 10:00"));
    await user.keyboard("{Enter}");
    expect(all("mark")).toHaveLength(0);
    expect(slot("Tuesday 22 December, 10:00")).not.toHaveAttribute("aria-selected");
  });

  it("shows the time you say is picked", () => {
    render(<Week selected={{ columnId: "2026-12-22", from: 600, to: 645 }} />);
    expect(all("column")[1]).toContainElement(screen.getByText("10:00 – 10:45"));
  });

  it("cuts the time you say is picked at the hours of the grid", () => {
    const at = (from: number, to: number) => (
      <Week selected={{ columnId: "2026-12-22", from, to }} />
    );
    const { rerender } = render(at(1050, 1200));
    const { height } = (all("mark")[0] as HTMLElement).style;
    expect(height).toBe("calc(var(--glowyx-time-grid-hour) * 0.5)");
    // Below the last hour it would make the grid longer.
    rerender(at(1100, 1200));
    expect(all("mark")).toHaveLength(0);
    rerender(at(300, 400));
    expect(all("mark")).toHaveLength(0);
  });

  it("presses a day in the row above the hours", () => {
    const onDayPress = vi.fn();
    render(
      <TimeGrid columns={week} aria-label="Week" locale="en-GB" endHour={1}>
        <TimeGridHeader>
          <TimeGridAllDay onDayPress={onDayPress} />
        </TimeGridHeader>
      </TimeGrid>,
    );
    fireEvent.click(slot("Tuesday 22 December, All day"));
    fireEvent.keyDown(slot("Friday 25 December, All day"), { key: "Enter" });
    expect(onDayPress.mock.calls.map(([id]) => id)).toEqual(["2026-12-22", "2026-12-25"]);
  });
});

describe("on a server", () => {
  it("draws the grid, and hydrates in another zone and hour without a word", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => errors.mockRestore());
    const page: ReactElement = (
      <StrictMode>
        <Week allDay timeZone={undefined} now={undefined} />
      </StrictMode>
    );
    const box = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => box.remove());
    box.innerHTML = renderToString(page);
    expect(all("slot")).toHaveLength(140);
    expect(all("now")).toHaveLength(0);
    const root = await act(async () => hydrateRoot(box, page));
    onTestFinished(() => act(() => root.unmount()));
    expect(errors).not.toHaveBeenCalled();
    expect(all("now")).toHaveLength(1);
  });

  it("draws the present time when it knows the zone", () => {
    const box = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => box.remove());
    box.innerHTML = renderToString(<Week />);
    expect(all("now")).toHaveLength(1);
    expect(box.querySelector("[aria-current=date]")).not.toBeNull();
  });
});

it("has your own words", () => {
  render(
    <Week
      allDay
      locale="de"
      columns={week.slice(3, 4)}
      labels={{
        allDay: "Ganztägig",
        today: (day) => `Heute, ${day}`,
        slot: (a, b) => `${a} um ${b}`,
      }}
    />,
  );
  expect(slot("Heute, Donnerstag, 24. Dezember um 08:00")).toBeInTheDocument();
  expect(slot("Heute, Donnerstag, 24. Dezember um Ganztägig")).toBeInTheDocument();
});

it("has no accessibility violations", async () => {
  vi.useRealTimers();
  const { container } = render(
    <Week
      allDay
      endHour={10}
      columns={week.slice(0, 3)}
      items={{ "2026-12-22": [item("Choir", 480, 90), item("Swim", 400, 30)] }}
      onSlotPress={() => {}}
    />,
  );
  await expectNoA11yViolations(container);
});

it("passes refs, classes and other props on", () => {
  const root = createRef<HTMLDivElement>();
  const column = createRef<HTMLDivElement>();
  render(
    <TimeGrid ref={root} columns={week} id="own" className="h-96" aria-label="Week">
      <TimeGridColumn ref={column} columnId="2026-12-22" className="bg-muted" />
    </TimeGrid>,
  );
  expect(root.current).toHaveClass("h-96");
  expect(root.current).toHaveAttribute("id", "own");
  expect(column.current).toHaveClass("bg-muted");
  expect(column.current?.style.gridColumn).toBe("3");
});
