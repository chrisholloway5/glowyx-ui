import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { CalendarEvent } from "../../lib/event-layout.js";
import { isResourceFree } from "../../lib/resource-schedule.js";
import {
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  type EventCalendarProps,
  EventCalendarTitle,
} from "./event-calendar.js";
import { ResourceScheduler, type ResourceSchedulerProps } from "./resource-scheduler.js";

const people = [
  { id: "ana", label: "Ana" },
  { id: "bo", label: "Bo" },
  { id: "chen", label: "Chen" },
];
const grouped = [
  { id: "kitchen", label: "Kitchen", children: people.slice(0, 2) },
  { id: "office", label: "Office", children: people.slice(2) },
];
const at = (id: string, resourceId: string, start: string, end: string): CalendarEvent => ({
  ...{ id: id.toLowerCase(), title: id, resourceId, start, end },
});
const early = at("Early", "ana", "2026-12-15T06:00", "2026-12-15T14:00");
const leave = at("Leave", "bo", "2026-12-16", "2026-12-18");

type FrameProps = Partial<EventCalendarProps> & { plan?: Partial<ResourceSchedulerProps> };

function Frame({ plan, ...props }: FrameProps) {
  return (
    <EventCalendar
      events={[early, leave]}
      defaultDate="2026-12-16"
      timeZone="Europe/Berlin"
      locale="en-GB"
      now="2026-12-17T09:00:00Z"
      views={["resources"]}
      {...props}
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <ResourceScheduler resources={people} {...plan} />
      </EventCalendarContent>
    </EventCalendar>
  );
}

/** Keeps what was moved, as an app does. */
function Kept(props: FrameProps) {
  const [events, setEvents] = useState([early, leave]);
  return (
    <Frame
      events={events}
      onEventChange={({ id }, change) =>
        setEvents((all) => all.map((own) => (own.id === id ? { ...own, ...change } : own)))
      }
      {...props}
    />
  );
}

const grid = () => screen.getByRole("grid");
/** Some engines write a comma behind the weekday. */
const loose = (name: string) =>
  name
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day /g, "$1day,? ");
/** A cell with events in it is named by them too. */
const cell = (name: string) =>
  screen.getByRole("gridcell", { name: new RegExp(`^${loose(name)}(?= |$)`) });
const cells = (row: string) =>
  within(screen.getByRole("rowheader", { name: row }).closest("[role=row]") as HTMLElement)
    .getAllByRole("gridcell")
    .map((one) => one.querySelector("[data-slot=resource-scheduler-cell-name]")?.textContent);
const bar = (id: string) =>
  grid().querySelector<HTMLElement>(`[data-event-id="${id}"]`) as HTMLElement;
const frame = (id: string) =>
  bar(id).closest<HTMLElement>("[data-slot=resource-scheduler-bar]") as HTMLElement;
const rowOf = (id: string) =>
  within(bar(id).closest("[role=row]") as HTMLElement).getByRole("rowheader").textContent;
const place = (id: string) => {
  const { insetInlineStart, width } = frame(id).style;
  return [insetInlineStart, width].map((text) => Math.round(Number.parseFloat(text) * 10) / 10);
};
const said = () =>
  screen
    .getAllByRole("status")
    .map(({ textContent }) => textContent)
    .join(" ");
const names = () => screen.getAllByRole("rowheader").map(({ textContent }) => textContent);

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-17T09:00:00Z"), toFake: ["Date"] });
  // jsdom has no layout. The grid asks what is under a pointer that goes along.
  Object.assign(document, { elementFromPoint: () => null });
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(document, "elementFromPoint");
});

describe("ResourceScheduler", () => {
  it("has a row for each, and a cell for each day that says what is in it", () => {
    render(<Frame />);
    expect(screen.getByRole("heading", { name: "14–20 December 2026" })).toBeVisible();
    expect(names()).toEqual(["Ana", "Bo", "Chen"]);
    expect(grid()).toHaveAttribute("aria-rowcount", "4");
    expect(grid()).toHaveAttribute("aria-colcount", "8");
    expect(screen.getAllByRole("columnheader")).toHaveLength(8);
    expect(cells("Bo").map((name) => name?.replace(/^(Bo, \w+),/, "$1"))).toEqual([
      "Bo, Monday 14 December, no events",
      "Bo, Tuesday 15 December, no events",
      "Bo, Wednesday 16 December, 1 event",
      "Bo, Thursday 17 December, today, 1 event",
      "Bo, Friday 18 December, 1 event",
      "Bo, Saturday 19 December, no events",
      "Bo, Sunday 20 December, no events",
    ]);
    expect(rowOf("leave")).toBe("Bo");
    expect(place("leave")).toEqual([28.6, 42.9]);
    expect(place("early")).toEqual([14.3, 14.3]);
    expect(bar("leave")).toHaveAccessibleName(/^Leave, Wednesday.*18 December, Bo$/);
  });

  it("stacks those at the same time, and the row grows", () => {
    const events = [
      early,
      at("Course", "ana", "2026-12-15", "2026-12-16"),
      at("Late", "ana", "2026-12-15T12:00", "2026-12-15T20:00"),
      at("Next", "ana", "2026-12-16", "2026-12-16"),
    ];
    render(<Frame events={events} />);
    const top = (id: string) => Number(/calc\((\d) \*/.exec(frame(id).style.top)?.[1]);
    expect(["course", "early", "late", "next"].map(top)).toEqual([0, 1, 2, 1]);
    const line = frame("late").closest<HTMLElement>("[data-slot=resource-scheduler-line]");
    expect(line?.style.minHeight).toContain("calc(3 *");
  });

  it("leaves out an event of nobody, and one of somebody who isn't there", () => {
    render(<Frame events={[at("Open", "zoe", "2026-12-15", "2026-12-15"), early]} />);
    expect(bar("open")).toBeNull();
    expect(bar("early")).toBeVisible();
  });

  it("draws only the rows and the days near the view", () => {
    const resources = Array.from({ length: 1000 }, (_, i) => ({ id: `${i}`, label: `Row ${i}` }));
    render(<Frame events={[]} plan={{ resources, span: { unit: "year" } }} />);
    expect(screen.getByRole("heading", { name: "2026" })).toBeVisible();
    expect(grid()).toHaveAttribute("aria-rowcount", "1001");
    expect(grid()).toHaveAttribute("aria-colcount", "366");
    expect(screen.getAllByRole("row").length).toBeLessThan(40);
    // Those at the start, and the one that the Tab key comes to.
    expect(cells("Row 1")).toHaveLength(31);
    expect(cells("Row 0")).toHaveLength(32);
  });

  it("shows the days that are asked for", () => {
    const { rerender } = render(<Frame plan={{ span: { unit: "month" } }} />);
    expect(screen.getByRole("heading", { name: "December 2026" })).toBeVisible();
    expect(cells("Ana")).toHaveLength(31);
    rerender(<Frame plan={{ span: { unit: "day", count: 3 } }} />);
    expect(cells("Ana")).toHaveLength(3);
    rerender(<Frame plan={{ scale: "week" }} />);
    expect(cells("Ana")).toHaveLength(12);
    expect(cells("Ana")[0]).toBe("Ana, 14–20 December 2026, 1 event");
    rerender(<Frame plan={{ scale: "hour" }} />);
    expect(cells("Ana")).toHaveLength(1);
  });

  it("gives an event its place among the hours", () => {
    const events = [at("Tour", "ana", "2026-12-16T09:00", "2026-12-16T14:00")];
    render(<Frame events={events} plan={{ scale: "hour", startHour: 8, endHour: 18 }} />);
    expect(place("tour")).toEqual([10, 50]);
    const hours = [...grid().querySelectorAll("[data-slot=resource-scheduler-hour]")];
    expect(hours.map(({ textContent }) => textContent).slice(0, 2)).toEqual(["08:00", "09:00"]);
    expect(hours).toHaveLength(10);
  });

  it("lets one guest arrive on the day another leaves", () => {
    const events = [
      at("Okafor", "ana", "2026-12-14", "2026-12-16"),
      at("Sato", "ana", "2026-12-16", "2026-12-17"),
    ];
    render(<Frame events={events} plan={{ nights: true }} />);
    expect(place("okafor")).toEqual([7.1, 28.6]);
    expect(place("sato")).toEqual([35.7, 14.3]);
    const lines = grid().querySelectorAll<HTMLElement>("[data-slot=resource-scheduler-line]");
    expect([...lines].some(({ style }) => style.minHeight.includes("calc(2 *"))).toBe(false);
    expect(cells("Ana")[2]).toMatch(/2 events$/);
  });

  it("draws the times of a roomy bar", () => {
    const late = at("Late", "bo", "2026-12-14T12:30", "2026-12-14T20:00");
    const { rerender } = render(
      <Frame events={[early, late, leave]} plan={{ rowHeight: "roomy" }} />,
    );
    const times = (id: string) =>
      bar(id)
        .querySelector("[data-slot=resource-scheduler-bar-times]")
        ?.textContent?.replace(/\s/g, " ");
    expect(["early", "late", "leave"].map(times)).toEqual([
      "06:00–14:00",
      "12:30–20:00",
      undefined,
    ]);
    rerender(<Frame events={[early, late, leave]} locale="en-US" plan={{ rowHeight: "roomy" }} />);
    expect(["early", "late"].map(times)).toEqual(["6 AM–2 PM", "12:30–8 PM"]);
  });

  it("says what lies behind the days, for all and for one", () => {
    const background = [
      { start: "2026-12-18", end: "2026-12-18", label: "Works outing" },
      { start: "2026-12-14", end: "2026-12-15", label: "Ill", resourceId: "chen" },
      { start: "2026-12-19", end: "2026-12-20" },
    ];
    render(<Frame plan={{ background }} />);
    expect(cells("Ana")[4]).toMatch(/18 December, Works outing, no events$/);
    expect(cells("Chen")[0]).toMatch(/14 December, Ill, no events$/);
    expect(cells("Ana")[0]).not.toContain("Ill");
    const list = screen.getByRole("list", { name: "Special days" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map(({ textContent }) => textContent),
    ).toEqual(["18 Dec Works outing"]);
  });

  it("gives the total what is shown", () => {
    const events = [
      early,
      at("Long", "ana", "2026-12-13T20:00", "2026-12-14T04:00"),
      at("Before", "ana", "2026-12-08T06:00", "2026-12-08T14:00"),
      leave,
    ];
    render(
      <Frame events={events} plan={{ renderTotal: (_, { minutes }) => `${minutes / 60} h` }} />,
    );
    expect(names()).toEqual(["Ana12 h", "Bo0 h", "Chen0 h"]);
  });

  it("draws a row's name as the app wants it", () => {
    render(<Frame plan={{ renderResource: ({ label }) => <em>{label}!</em> }} />);
    expect(names()).toEqual(["Ana!", "Bo!", "Chen!"]);
  });

  it("says that there is nothing, and waits while it loads", () => {
    const { rerender } = render(<Frame plan={{ resources: [] }} />);
    expect(screen.getByText("There is nobody and nothing to plan for yet")).toBeVisible();
    rerender(<Frame plan={{ resources: [], empty: <a href="/add">Add somebody</a> }} />);
    expect(screen.getByRole("link", { name: "Add somebody" })).toBeVisible();
    rerender(<Frame loading plan={{ resources: [] }} />);
    expect(screen.queryByText(/nobody/)).toBeNull();
    expect(grid().querySelectorAll("[data-slot=resource-scheduler-skeleton]")).toHaveLength(4);
  });
});

describe("the groups of a ResourceScheduler", () => {
  it("fold and open", async () => {
    const onFoldedChange = vi.fn();
    render(<Frame plan={{ resources: grouped, onFoldedChange }} />);
    expect(names()).toEqual(["Kitchen2", "Ana", "Bo", "Office1", "Chen"]);
    const button = screen.getByRole("button", { name: /^Kitchen/ });
    expect(button).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(button);
    expect(names()).toEqual(["Kitchen2", "Office1", "Chen"]);
    expect(onFoldedChange).toHaveBeenLastCalledWith(["kitchen"]);
    expect(grid()).toHaveAttribute("aria-rowcount", "4");
    await userEvent.keyboard("{ArrowRight}");
    expect(names()).toHaveLength(5);
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(names()).toHaveLength(3);
    expect(button).toHaveFocus();
  });

  it("can be folded at first, or be held by the app", async () => {
    const { rerender } = render(<Frame plan={{ resources: grouped, defaultFolded: ["office"] }} />);
    expect(names()).toEqual(["Kitchen2", "Ana", "Bo", "Office1"]);
    rerender(<Frame key="own" plan={{ resources: grouped, folded: ["kitchen"] }} />);
    await userEvent.click(screen.getByRole("button", { name: /^Kitchen/ }));
    expect(names()).toEqual(["Kitchen2", "Office1", "Chen"]);
  });
});

describe("the keys of a ResourceScheduler", () => {
  it("go from cell to cell, with one stop for Tab", async () => {
    render(<Frame />);
    const stops = grid().querySelectorAll("[tabindex='0']");
    expect([...stops]).toEqual([cell("Ana, Wednesday 16 December,")]);
    act(() => cell("Ana, Wednesday 16 December,").focus());
    await userEvent.keyboard("{ArrowRight}{ArrowDown}");
    expect(cell("Bo, Thursday 17 December,")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}{Home}");
    expect(cell("Ana, Monday 14 December,")).toHaveFocus();
    await userEvent.keyboard("{Control>}{End}{/Control}");
    expect(cell("Chen, Sunday 20 December,")).toHaveFocus();
    await userEvent.keyboard("{Control>}{Home}{/Control}{End}{PageDown}");
    expect(document.activeElement?.textContent).toMatch(/^(Bo|Chen), Sunday/);
  });

  it("go on into the next week", async () => {
    render(<Frame />);
    act(() => cell("Chen, Sunday 20 December,").focus());
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("heading", { name: "21–27 December 2026" })).toBeVisible();
    expect(cell("Chen, Monday 21 December,")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(cell("Chen, Sunday 20 December,")).toHaveFocus();
  });

  it("go through the groups too, and keep the day", async () => {
    render(<Frame plan={{ resources: grouped }} />);
    act(() => cell("Bo, Friday 18 December,").focus());
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: /^Office/ })).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(cell("Chen, Friday 18 December,")).toHaveFocus();
  });

  it("go into the events of a cell and back", async () => {
    const late = at("Late", "ana", "2026-12-15T12:00", "2026-12-15T20:00");
    render(<Frame events={[early, late, leave]} />);
    act(() => cell("Ana, Tuesday 15 December,").focus());
    await userEvent.keyboard("{Enter}");
    expect(bar("early")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(bar("late")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}{Escape}");
    expect(cell("Ana, Tuesday 15 December,")).toHaveFocus();
    // A long one also from a day in its middle.
    act(() => cell("Bo, Thursday 17 December,").focus());
    await userEvent.keyboard("{Enter}");
    expect(bar("leave")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(cell("Bo, Thursday 17 December,")).toHaveFocus();
  });

  it("move an event to another day and another row", async () => {
    const onEventChange = vi.fn();
    render(<Frame onEventChange={onEventChange} />);
    act(() => bar("leave").focus());
    await userEvent.keyboard(" ");
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    // It is drawn where it would come to be.
    expect(rowOf("leave")).toBe("Chen");
    await waitFor(() => expect(said()).toMatch(/19 December, Chen/));
    await userEvent.keyboard("{Enter}");
    expect(onEventChange).toHaveBeenCalledOnce();
    expect(onEventChange.mock.calls[0]?.slice(0, 2)).toEqual([
      leave,
      { start: "2026-12-17", end: "2026-12-19", resourceId: "chen" },
    ]);
  });

  it("say why somebody can't take it", async () => {
    const onEventChange = vi.fn();
    const events = [early, leave, at("Trip", "chen", "2026-12-18", "2026-12-19")];
    const canDrop = (event: CalendarEvent) =>
      isResourceFree(event, events, { timeZone: "Europe/Berlin" }) || "Away then";
    render(<Frame {...{ events, canDrop, onEventChange }} />);
    act(() => bar("leave").focus());
    await userEvent.keyboard(" ");
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(said()).toMatch(/Away then: .*Chen/));
    await userEvent.keyboard("{Enter}");
    expect(onEventChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(rowOf("leave")).toBe("Bo");
  });

  it("go to the next row among hours too, also when there are several days", async () => {
    const onEventChange = vi.fn();
    const events = [at("Tour", "ana", "2026-12-16T09:00", "2026-12-16T11:00")];
    render(
      <Frame
        {...{ events, onEventChange }}
        plan={{ scale: "hour", span: { unit: "day", count: 3 } }}
      />,
    );
    act(() => bar("tour").focus());
    await userEvent.keyboard(" ");
    await userEvent.keyboard("{ArrowDown}{ArrowRight}{Shift>}{ArrowRight}{/Shift}{Enter}");
    expect(onEventChange.mock.calls[0]?.[1]).toEqual({
      ...{ start: "2026-12-16T09:15", end: "2026-12-16T11:30", resourceId: "bo" },
    });
  });

  it("take one over midnight, and stretch it over the next", async () => {
    const onEventChange = vi.fn();
    const events = [at("Night", "ana", "2026-12-16T20:00", "2026-12-16T23:30")];
    const plan = { scale: "hour", span: { unit: "day", count: 3 }, snapMinutes: 60 } as const;
    render(<Frame {...{ events, onEventChange, plan }} />);
    act(() => bar("night").focus());
    await userEvent.keyboard(" {Shift>}{ArrowRight}{ArrowRight}{/Shift}");
    await userEvent.keyboard("{ArrowRight>4/}{Enter}");
    expect(onEventChange.mock.calls[0]?.[1]).toEqual({
      ...{ start: "2026-12-17T00:00", end: "2026-12-17T05:00", resourceId: "ana" },
    });
  });

  it("take a whole day from day to day among hours too, and to another row", async () => {
    const onEventChange = vi.fn();
    const plan = { scale: "hour", span: { unit: "day", count: 3 } } as const;
    render(<Frame {...{ onEventChange, plan }} />);
    act(() => bar("leave").focus());
    await userEvent.keyboard(" {ArrowRight}{ArrowDown}{Enter}");
    expect(onEventChange.mock.calls[0]?.[1]).toEqual({
      ...{ start: "2026-12-17", end: "2026-12-19", resourceId: "chen" },
    });
  });

  it("go through both of the two equal hours when the clocks go back", async () => {
    const onEventChange = vi.fn();
    const onEventCreate = vi.fn();
    const events = [at("Tour", "ana", "2026-10-25T00:15:00Z", "2026-10-25T00:45:00Z")];
    const plan = { scale: "hour", snapMinutes: 30 } as const;
    const props = { events, onEventChange, onEventCreate, plan, defaultDate: "2026-10-25" };
    render(<Frame {...props} />);
    act(() => bar("tour").focus());
    await userEvent.keyboard(" {ArrowRight}{ArrowRight}{ArrowRight}{Enter}");
    expect(onEventChange.mock.calls[0]?.[1]).toMatchObject({ start: "2026-10-25T01:30:00Z" });
    // Nine is nine on that day too.
    act(() => cell("Bo, Sunday 25 October,").focus());
    await userEvent.keyboard("c{Enter}");
    expect(onEventCreate.mock.calls[0]?.[0]).toMatchObject({ start: "2026-10-25T08:00:00Z" });
  });

  it("leave an event in its new place while it is saved, and take it back when that fails", async () => {
    let revert = () => {};
    const onEventChange: EventCalendarProps["onEventChange"] = (_event, _change, details) => {
      revert = details.revert;
      return new Promise(() => {});
    };
    render(<Frame {...{ onEventChange }} />);
    act(() => bar("leave").focus());
    await userEvent.keyboard(" {ArrowDown}{Enter}");
    expect(rowOf("leave")).toBe("Chen");
    expect(bar("leave")).toHaveAttribute("data-pending");
    act(() => revert());
    expect(rowOf("leave")).toBe("Bo");
  });

  it("make a new event", async () => {
    const onEventCreate = vi.fn();
    render(<Frame onEventCreate={onEventCreate} />);
    act(() => cell("Chen, Friday 18 December,").focus());
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}{Enter}");
    expect(onEventCreate.mock.calls[0]?.[0]).toEqual({
      ...{ start: "2026-12-18", end: "2026-12-19", resourceId: "chen" },
    });
    act(() => cell("Bo, Wednesday 16 December,").focus());
    await userEvent.keyboard("c{Enter}");
    expect(onEventCreate.mock.calls[1]?.[0]).toMatchObject({ resourceId: "bo" });
  });
});

describe("a press in a ResourceScheduler", () => {
  const spot = (name: string) => cell(name).querySelector("[data-place]") as HTMLElement;

  it("on an empty day makes an event there", async () => {
    const onEventCreate = vi.fn();
    render(<Frame onEventCreate={onEventCreate} />);
    await userEvent.click(spot("Chen, Friday 18 December,"));
    expect(onEventCreate.mock.calls[0]?.[0]).toEqual({
      ...{ start: "2026-12-18", end: "2026-12-18", resourceId: "chen" },
    });
  });

  it("makes one of a night, and one of an hour", async () => {
    const onEventCreate = vi.fn();
    const { rerender } = render(<Frame onEventCreate={onEventCreate} plan={{ nights: true }} />);
    await userEvent.click(spot("Chen, Friday 18 December,"));
    expect(onEventCreate.mock.calls[0]?.[0]).toMatchObject({
      start: "2026-12-18",
      end: "2026-12-19",
    });
    rerender(<Frame onEventCreate={onEventCreate} plan={{ scale: "hour", startHour: 8 }} />);
    await userEvent.click(spot("Chen, Wednesday 16 December,"));
    expect(onEventCreate.mock.calls[1]?.[0]).toEqual({
      ...{ start: "2026-12-16T07:00:00Z", end: "2026-12-16T08:00:00Z", resourceId: "chen" },
    });
  });

  it("does nothing when nobody makes events", async () => {
    render(<Frame />);
    await userEvent.click(spot("Chen, Friday 18 December,"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("the panel of an event", () => {
  it("tells of it, and has no fields when it can't be moved", async () => {
    render(<Frame plan={{ renderDetails: ({ title }) => <p>More about {title}</p> }} />);
    await userEvent.click(bar("leave"));
    const panel = await screen.findByRole("dialog", { name: "Leave" });
    expect(panel).toHaveTextContent(/Bo, Wednesday,? 16 December to Friday,? 18 December/);
    expect(panel).toHaveTextContent("More about Leave");
    expect(within(panel).queryByRole("combobox")).toBeNull();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(bar("leave")).toHaveFocus());
  });

  it("moves it with fields", async () => {
    const onEventChange = vi.fn();
    render(<Frame onEventChange={onEventChange} plan={{ resources: grouped }} />);
    await userEvent.click(bar("early"));
    const panel = await screen.findByRole("dialog", { name: "Early" });
    const row = within(panel).getByRole("combobox", { name: "Row" });
    expect(
      within(row)
        .getAllByRole("group")
        .map((group) => group.getAttribute("label")),
    ).toEqual(["Kitchen", "Office"]);
    await userEvent.selectOptions(row, "Chen");
    await userEvent.click(within(panel).getByRole("button", { name: "Move" }));
    expect(onEventChange.mock.calls[0]?.slice(0, 2)).toEqual([
      early,
      { start: early.start, end: early.end, resourceId: "chen" },
    ]);
    expect(onEventChange.mock.calls[0]?.[2]).toMatchObject({ reason: "move" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("says why it can't be there, and stays open", async () => {
    const onEventChange = vi.fn();
    render(<Frame onEventChange={onEventChange} canDrop={() => "Bo is away"} />);
    await userEvent.click(bar("early"));
    const panel = await screen.findByRole("dialog", { name: "Early" });
    await userEvent.selectOptions(within(panel).getByRole("combobox", { name: "Row" }), "Bo");
    await userEvent.click(within(panel).getByRole("button", { name: "Move" }));
    expect(within(panel).getByRole("alert")).toHaveTextContent("Bo is away");
    expect(onEventChange).not.toHaveBeenCalled();
    await userEvent.click(within(panel).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("waits for the promise, and says when it fails", async () => {
    const uncaught = vi.fn();
    process.on("unhandledRejection", uncaught);
    onTestFinished(() => void process.off("unhandledRejection", uncaught));
    let fail = (_: Error) => {};
    const onEventChange = () =>
      new Promise<void>((_, reject) => {
        fail = reject;
      });
    render(<Frame onEventChange={onEventChange} />);
    await userEvent.click(bar("early"));
    const panel = await screen.findByRole("dialog", { name: "Early" });
    await userEvent.selectOptions(within(panel).getByRole("combobox", { name: "Row" }), "Bo");
    const move = within(panel).getByRole("button", { name: "Move" });
    await userEvent.click(move);
    expect(move).toHaveAttribute("aria-busy", "true");
    fail(new Error("no network"));
    expect(await within(panel).findByRole("alert")).toHaveTextContent(/didn’t work/);
    await waitFor(() => expect(uncaught).toHaveBeenCalledOnce());
  });

  it("keeps up with an event that somebody else moves, but for what was typed", async () => {
    const onEventChange = vi.fn();
    const { rerender } = render(<Frame {...{ onEventChange }} />);
    await userEvent.click(bar("early"));
    const panel = await screen.findByRole("dialog", { name: "Early" });
    await userEvent.selectOptions(within(panel).getByRole("combobox", { name: "Row" }), "Chen");
    const later = { ...early, start: "2026-12-15T10:00", end: "2026-12-15T18:00" };
    rerender(<Frame {...{ onEventChange }} events={[{ ...later, resourceId: "bo" }, leave]} />);
    await userEvent.click(within(panel).getByRole("button", { name: "Move" }));
    expect(onEventChange.mock.calls[0]?.[1]).toEqual({
      ...{ start: later.start, end: later.end, resourceId: "chen" },
    });
  });

  it("asks nothing when nothing was changed, also of times with seconds", async () => {
    const onEventChange = vi.fn();
    const exact = { ...early, start: "2026-12-15T06:00:00", end: "2026-12-15T14:00:00" };
    render(<Frame {...{ onEventChange }} events={[exact]} />);
    await userEvent.click(bar("early"));
    await userEvent.click(await screen.findByRole("button", { name: "Move" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onEventChange).not.toHaveBeenCalled();
  });

  it("takes one to another row whose end reads earlier than its start", async () => {
    // From a quarter to three until a quarter past two: the clocks go back in between.
    const onEventChange = vi.fn();
    const short = at("Short", "ana", "2026-10-25T00:45:00Z", "2026-10-25T01:15:00Z");
    render(<Frame {...{ onEventChange }} events={[short]} defaultDate="2026-10-25" />);
    await userEvent.click(bar("short"));
    const panel = await screen.findByRole("dialog", { name: "Short" });
    expect(panel).not.toHaveTextContent("It ends before it begins");
    await userEvent.selectOptions(within(panel).getByRole("combobox", { name: "Row" }), "Bo");
    await userEvent.click(within(panel).getByRole("button", { name: "Move" }));
    expect(onEventChange.mock.calls[0]?.[1]).toEqual({
      ...{ start: short.start, end: short.end, resourceId: "bo" },
    });
  });

  it("says that it failed also when somebody has closed it by then", async () => {
    const uncaught = vi.fn();
    process.on("unhandledRejection", uncaught);
    onTestFinished(() => void process.off("unhandledRejection", uncaught));
    let fail = (_: Error) => {};
    const onEventChange = () =>
      new Promise<void>((_, reject) => {
        fail = reject;
      });
    render(<Frame {...{ onEventChange }} />);
    await userEvent.click(bar("early"));
    const panel = await screen.findByRole("dialog", { name: "Early" });
    await userEvent.selectOptions(within(panel).getByRole("combobox", { name: "Row" }), "Bo");
    await userEvent.click(within(panel).getByRole("button", { name: "Move" }));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fail(new Error("taken"));
    await waitFor(() => expect(said()).toContain("Early couldn't be saved and was put back"));
    await waitFor(() => expect(uncaught).toHaveBeenCalledOnce());
  });

  it("closes when its event goes, and gives the focus to the cell", async () => {
    const { rerender } = render(<Frame />);
    await userEvent.click(bar("early"));
    await screen.findByRole("dialog", { name: "Early" });
    rerender(<Frame events={[leave]} />);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(cell("Ana, Tuesday 15 December,")).toHaveFocus());
    rerender(<Frame />);
    expect(bar("early")).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("goes along to a day that isn't shown", async () => {
    render(<Kept />);
    await userEvent.click(bar("leave"));
    const panel = await screen.findByRole("dialog", { name: "Leave" });
    const starts = within(panel).getByRole("group", { name: "Starts" });
    await userEvent.click(within(starts).getByRole("spinbutton", { name: /month/i }));
    await userEvent.keyboard("{ArrowUp}");
    await userEvent.click(within(panel).getByRole("button", { name: "Move" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(bar("leave")).toBeVisible();
    await waitFor(() => expect(bar("leave")).toHaveFocus());
  });

  it("gives way to the app's own", async () => {
    const onEventPress = vi.fn();
    render(<Frame onEventPress={onEventPress} />);
    await userEvent.click(bar("early"));
    expect(onEventPress).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("a ResourceScheduler on a page", () => {
  it("is the same from a server, also when nobody tells it the day", async () => {
    const text = renderToString(<Frame />);
    const box = document.createElement("div");
    document.body.append(box);
    onTestFinished(() => box.remove());
    box.innerHTML = text;
    const wrong = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = await act(() => hydrateRoot(box, <Frame />));
    expect(wrong).not.toHaveBeenCalled();
    act(() => page.unmount());
    const none = renderToString(<Frame defaultDate={undefined} now={undefined} />);
    expect(none).toContain('data-slot="resource-scheduler"');
    expect(none).not.toContain('role="grid"');
  });

  it("hands on its ref, its class and its attributes", () => {
    const ref = createRef<HTMLDivElement>();
    const onKeyDownCapture = vi.fn();
    render(
      <Frame plan={{ ...{ ref, className: "mine", id: "rota", onKeyDownCapture } } as never} />,
    );
    expect(ref.current).toHaveAttribute("data-slot", "resource-scheduler");
    expect(ref.current).toHaveClass("mine");
    expect(ref.current).toHaveAttribute("id", "rota");
    fireEvent.keyDown(cell("Ana, Wednesday 16 December,"), { key: "x" });
    expect(onKeyDownCapture).toHaveBeenCalled();
  });

  it("speaks another language", () => {
    const labels = {
      resources: "Équipe",
      today: (day: string) => `${day}, aujourd’hui`,
      events: (count: number) => `${count} services`,
      cell: (who: string, days: string, events: string) => `${who} : ${days} (${events})`,
    };
    render(<Frame locale="fr" plan={{ labels }} />);
    expect(cells("Ana")[3]).toBe("Ana : jeudi 17 décembre, aujourd’hui (0 services)");
    expect(screen.getByRole("columnheader", { name: "Équipe" })).toBeInTheDocument();
  });

  it("has no faults that a machine finds", async () => {
    const background = [{ start: "2026-12-18", end: "2026-12-18", label: "Works outing" }];
    const { container } = render(
      <Frame onEventChange={() => {}} plan={{ resources: grouped, background }} />,
    );
    await expectNoA11yViolations(container);
  });
});
