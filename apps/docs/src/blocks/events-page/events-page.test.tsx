// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../../../packages/ui/test/a11y";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { EventsPage } from "./events-page";
import * as facts from "./events-page-data";
import {
  datesOf,
  daysOf,
  type EventEntry,
  eveningOf,
  todayIn,
  weekendFrom,
} from "./events-page-dates";
import { featured } from "./events-page-featured";

// A page of its own for each test: what one of them has chosen is still on its way into the address.
let page = 0;
beforeEach(() => history.replaceState(null, "", `/${++page}`));
afterEach(cleanup);
const ask = (query: string) => history.replaceState(null, "", `/${page}?${query}`);

const data = { ...facts, featured };
const { labels, events, timeZone: zone } = data;
const now = Date.parse(data.at as string);

testSectionContract(EventsPage, {
  level: 1,
  looks: [
    { featured: null },
    { events: [] },
    { state: "loading" },
    { state: "failed", onRetry: () => {} },
  ],
  optional: { description: null, feed: null, featured: null },
  data,
  addresses: ["#"],
  // What is on later than in the first days.
  later: ["Europe/London", labels.filtersLost, ...events.map(({ title }) => title)],
});

const base = { kind: "music", place: "Hall" } as const;
const days = (list: readonly EventEntry[], first = "2027-03-12", last = "2027-03-31", at = now) =>
  daysOf(datesOf(list, { first, last, zone }), {
    ...{ first, last, now: at },
    today: todayIn(zone, at),
  });
const one = (more: Omit<EventEntry, "id" | "title" | "kind" | "place">): EventEntry => ({
  ...{ ...base, id: "one", title: "One" },
  ...more,
});
const ends = (list: readonly EventEntry[], first?: string) => {
  const { to } = days(list, first)[0]?.events[0] ?? {};
  return to && new Date(to).toISOString();
};

describe("the days of the events", () => {
  it("puts half past midnight under the evening before", () => {
    expect(eveningOf("2027-03-13T00:30")).toBe("2027-03-12");
    expect(eveningOf("2027-03-13T05:00")).toBe("2027-03-13");
    const [night] = days([{ ...base, id: "a", title: "A", start: "2027-03-13T00:30" }]);
    expect(night?.day).toBe("2027-03-12");
  });

  it("keeps what is left of a night in the list after midnight, under today", () => {
    const night = [
      one({ start: "2027-03-12T22:00", end: "2027-03-13T03:00" }),
      { ...one({ start: "2027-03-13T00:30", end: "2027-03-13T02:10" }), id: "late" },
      { ...one({ start: "2027-03-12T19:30", end: "2027-03-12T21:45" }), id: "over" },
    ];
    const at = (moment: string, first = "2027-03-13") =>
      days(night, first, "2027-03-31", Date.parse(moment)).map(({ day, events }) => [
        day,
        ...events.map(({ event }) => event.id),
      ]);
    expect(at("2027-03-13T00:10Z")).toEqual([["2027-03-13", "late", "one"]]);
    expect(at("2027-03-13T02:30Z")).toEqual([["2027-03-13", "one"]]);
    expect(at("2027-03-13T03:00Z")).toEqual([]);
    // Who looks ahead to Saturday isn't told of Friday's night.
    expect(at("2027-03-12T15:00Z")).toEqual([]);
  });

  it("counts a night until five to the evening before, and no minute more", () => {
    const until = (end: string) =>
      days([one({ start: "2027-03-12T22:00", end: `2027-03-13T${end}` })]).map(({ day }) => day);
    expect(until("05:00")).toEqual(["2027-03-12"]);
    expect(until("05:30")).toEqual(["2027-03-12", "2027-03-13"]);
  });

  it("finds a date that was put off for more than a week, on its new day", () => {
    const talk = one({
      ...{ start: "2027-01-06T19:00", end: "2027-01-06T21:00" },
      rule: { frequency: "weekly", interval: 1, until: "2027-03-08" },
      dates: { "2027-03-03": { start: "2027-03-18T20:30", moved: "Two weeks later" } },
    });
    const found = days([talk]);
    expect(found.map(({ day }) => day)).toEqual(["2027-03-18"]);
    // It begins later in the evening, and takes as long as ever.
    expect(found[0]?.events[0]?.end).toBe("2027-03-18T22:30");
    expect(ends([talk])).toBe("2027-03-18T22:30:00.000Z");
  });

  it("knows the end of what ends with a day, at an hour of its last day, or by mistake before it begins", () => {
    expect(ends([one({ start: "2027-03-19T18:00", end: "2027-03-21" })])).toBe(
      "2027-03-22T00:00:00.000Z",
    );
    expect(ends([one({ start: "2027-03-19", end: "2027-03-21T16:00" })])).toBe(
      "2027-03-21T16:00:00.000Z",
    );
    expect(ends([one({ start: "2027-03-19T22:00", end: "2027-03-19T02:00" })])).toBe(
      "2027-03-20T01:00:00.000Z",
    );
  });

  it("lasts through the night in which the clocks change", () => {
    const night = (start: string, end: string, first: string) => {
      const [{ from = 0, to = 0 } = {}] =
        days([one({ start, end })], first, "2027-12-31", 0)[0]?.events ?? [];
      return (to - from) / 3_600_000;
    };
    // Eight hours on the wall. In March one of them is missing, and in October one comes twice.
    expect(night("2027-03-27T20:00", "2027-03-28T04:00", "2027-03-20")).toBe(7);
    expect(night("2027-10-30T20:00", "2027-10-31T04:00", "2027-10-20")).toBe(9);
    // An hour that no clock shows: half past one becomes half past two.
    expect(ends([one({ start: "2027-03-28T01:30" })], "2027-03-20")).toBe(
      "2027-03-28T04:30:00.000Z",
    );
  });

  it("is full with no place left", () => {
    const [day] = days([one({ start: "2027-03-19T18:00", left: 0 })]);
    expect(day?.events[0]?.event.full).toBe(true);
  });

  it("lists an event of three days once in full, and as a line on the next ones", () => {
    const fair = { ...base, id: "fair", title: "Fair", start: "2027-03-19", end: "2027-03-21" };
    const found = days([fair]);
    expect(found.map(({ day, events, still }) => [day, events.length, still.length])).toEqual([
      ["2027-03-19", 1, 0],
      ["2027-03-20", 0, 1],
      ["2027-03-21", 0, 1],
    ]);
    // On its second day it is the first one in the list, and stands there in full.
    const [second] = days([fair], "2027-03-20", "2027-03-31", Date.parse("2027-03-20T09:00Z"));
    expect(second?.events).toHaveLength(1);
  });

  it("goes by the rule, without its exceptions, and by the clock over the change to summer time", () => {
    const cafe: EventEntry = {
      ...{ ...base, id: "cafe", title: "Café", start: "2027-01-09T10:00", end: "2027-01-09T13:00" },
      rule: { frequency: "weekly", interval: 1 },
      except: ["2027-03-27"],
      dates: { "2027-03-20": { cancelled: true } },
    };
    const found = days([cafe], "2027-03-12", "2027-04-04");
    expect(found.map(({ day }) => day)).toEqual(["2027-03-13", "2027-03-20", "2027-04-03"]);
    expect(found[1]?.events[0]?.event.cancelled).toBe(true);
    expect(new Date(found[0]?.events[0]?.from ?? 0).toISOString()).toBe("2027-03-13T10:00:00.000Z");
    expect(new Date(found[2]?.events[0]?.from ?? 0).toISOString()).toBe("2027-04-03T09:00:00.000Z");
  });

  it("puts what has begun at the end of its day, and leaves out what is over", () => {
    const at = (id: string, start: string, end: string) => ({
      ...{ ...base, id, title: id },
      ...{ start: `2027-03-12T${start}`, end: `2027-03-12T${end}` },
    });
    const [today] = days([
      at("over", "09:00", "11:00"),
      at("begun", "14:00", "17:00"),
      at("later", "19:30", "21:00"),
    ]);
    expect(today?.events.map(({ event }) => event.id)).toEqual(["later", "begun"]);
  });

  it("knows the weekend that is now, and else the next one", () => {
    expect(weekendFrom("2027-03-12", [6, 0])).toEqual({ first: "2027-03-13", last: "2027-03-14" });
    expect(weekendFrom("2027-03-14", [6, 0])).toEqual({ first: "2027-03-14", last: "2027-03-14" });
  });
});

const headings = () =>
  screen
    .getAllByRole("heading", { level: 2 })
    .filter((heading) => heading.dataset.day)
    .map((heading) => heading.dataset.day);

it("opens on the place's today, and doesn't count what is cancelled", () => {
  render(<EventsPage days={6} />);
  expect(headings()[0]).toBe("2027-03-12");
  const cancelled = screen.getByText(labels.cancelled).closest("li");
  expect(cancelled?.dataset.event).toBe("bridge");
  expect(within(cancelled as HTMLElement).queryAllByRole("link")).toHaveLength(1);
  const rows = document.querySelectorAll("li[data-event]").length;
  expect(screen.getByText(/^\d+ events up to/).textContent).toBe(
    labels.count(rows - 1, "Thursday 18 March"),
  );
});

it("still says after midnight what goes on, with its end", () => {
  render(<EventsPage at="2027-03-13T00:45:00Z" />);
  expect(headings()[0]).toBe("2027-03-13");
  const row = document.querySelector<HTMLElement>("li[data-event=lamp-room]") as HTMLElement;
  expect(within(row).getByText(labels.running("02:10"))).toBeTruthy();
});

it("finds a choice in the address again, and writes it there", () => {
  ask("free=1&when=weekend");
  render(<EventsPage />);
  expect(headings()).toEqual(["2027-03-13"]);
  const quick = screen.getByRole("group", { name: labels.quick });
  const chip = (name: string) => within(quick).getByRole("checkbox", { name });
  expect(chip(labels.free).getAttribute("aria-checked")).toBe("true");
  fireEvent.click(chip(labels.today));
  expect(chip(labels.weekend).getAttribute("aria-checked")).toBe("false");
  expect(chip(labels.today).getAttribute("aria-checked")).toBe("true");
});

it("leads from a day without events to the next one", () => {
  ask("day=2027-03-23&kind=music");
  render(<EventsPage />);
  expect(screen.getByText(labels.nothingOn("Tuesday 23 March", "Friday 26 March"))).toBeTruthy();
  expect(headings()[0]).toBe("2027-03-26");
});

it("puts all dates of an event together on request", () => {
  render(<EventsPage />);
  fireEvent.click(screen.getByRole("radio", { name: labels.byEvent }));
  const all = [...document.querySelectorAll<HTMLElement>("li[data-event]")].map(
    ({ dataset }) => dataset.event,
  );
  expect(new Set(all).size).toBe(all.length);
  expect(all).toHaveLength(events.length);
  const cafe = document.querySelector<HTMLElement>("li[data-event=repair]") as HTMLElement;
  expect(within(cafe).getByText("26 dates")).toBeTruthy();
  expect(screen.queryByText(/^[01] dates?$/)).toBeNull();
  expect(screen.getByText(labels.countOn(events.length - 1))).toBeTruthy();
  // No heading has its day here, so half past midnight has the date of the calendar.
  expect(screen.getByText("Saturday 13 March, 00:30 to 02:10")).toBeTruthy();
  expect(within(cafe).getAllByRole("listitem")).toHaveLength(4);
  fireEvent.click(within(cafe).getByRole("button"));
  expect(within(cafe).getAllByRole("listitem").length).toBeGreaterThan(20);
  expect(document.activeElement).toBe(within(cafe).getAllByRole("listitem")[4]);
});

it("offers a place, a line to wait in, or the day on which places are had", () => {
  render(<EventsPage days={30} />);
  const row = (id: string, at = 0) =>
    within(document.querySelectorAll<HTMLElement>(`li[data-event=${id}]`)[at] as HTMLElement);
  expect(row("brass").getByRole("link", { name: /^Book: Estuary Brass/ })).toBeTruthy();
  expect(row("swimming").getByRole("link", { name: /^Waiting list: / })).toBeTruthy();
  expect(row("swimming", 1).getByRole("link", { name: /^Book: .*22 March/ })).toBeTruthy();
  expect(row("ball").getByText(labels.onSale("Monday 15 March"))).toBeTruthy();
  expect(row("ball").queryByRole("link", { name: /^Book/ })).toBeNull();
  expect(row("warden").getByText(/^18:00 to 19:00, United Kingdom/)).toBeTruthy();
});

it("keeps what is over on a page of its own, without a way to book it", () => {
  render(<EventsPage />);
  fireEvent.click(screen.getByRole("button", { name: labels.past }));
  expect(screen.getByRole("heading", { name: labels.pastTitle })).toBeTruthy();
  const past = headings();
  expect(past[0]).toBe("2027-03-11");
  expect([...past].sort().reverse()).toEqual(past);
  expect(screen.queryByRole("link", { name: /^Book/ })).toBeNull();
});

it.each(["by=event", "past=1", "place=Nowhere", "day=2027-04-06", "need=signed&when=weekend"])(
  "has nothing that axe objects to at ?%s, and the same from a server that knows the address",
  async (query) => {
    ask(query);
    const { container } = render(<EventsPage search={query} />);
    // Before the empty list is read out, which writes its words a second time for a screen reader.
    const client = container.textContent;
    const served = document.createElement("div");
    served.innerHTML = renderToString(<EventsPage search={query} />);
    expect(served.textContent).toBe(client);
    await expectNoA11yViolations(container);
  },
);
