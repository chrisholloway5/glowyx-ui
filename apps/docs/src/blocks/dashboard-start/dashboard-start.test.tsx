// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { DashboardStart } from "./dashboard-start";
import * as data from "./dashboard-start-data";
import { inOrder, lastOf, movedBy, planOf } from "./dashboard-start-rows";

afterEach(cleanup);

testSectionContract(DashboardStart, {
  // The frame of a dashboard is none: it goes into the page's main.
  landmark: "none",
  level: 1,
  looks: [
    { waiting: [], recent: [], day: null, figures: [], notice: null },
    { status: { waiting: "loading", day: "loading", recent: "loading" } },
    { status: { waiting: "error", day: "error", recent: "error", figures: "error" } },
  ],
  optional: { calendar: null, dashboard: null, notice: null, create: [], figures: [] },
  data,
  later: [
    // In the menu of the button, in the place of nothing, and among the places that aren't pinned.
    ...data.create.map(({ label }) => label),
    ...data.firstSteps.flatMap(({ label, text }) => [label, text]),
    ...data.places.filter(({ id }) => !data.pins.includes(id)).map(({ label }) => label),
    // The names of steps, which are in an attribute.
    ...data.waiting.flatMap(({ action }) => (action ? [action.name] : [])),
  ],
});

const waiting = (id: string, more: Partial<data.Waiting> = {}): data.Waiting => ({
  id,
  title: `Task ${id}`,
  from: "Mira waits for it",
  since: "2026-06-17T08:00:00Z",
  href: `#${id}`,
  action: { label: "Do it", name: `Do it: ${id}` },
  ...more,
});

describe("DashboardStart", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const rows = () =>
    within(screen.getByRole("list", { name: "Waiting for you" })).getAllByRole("listitem");
  const press = async (name: string | RegExp) =>
    act(async () => {
      fireEvent.click(screen.getByRole("button", { name }));
      await vi.advanceTimersByTimeAsync(0);
    });
  const said = async () => {
    await act(async () => vi.advanceTimersByTimeAsync(700));
    return Array.from(document.querySelectorAll("[data-slot=announcer]"), (one) => one.textContent)
      .filter(Boolean)
      .join(" ");
  };

  it("has the day of the person as its heading, in their time zone and language", () => {
    const { rerender } = render(<DashboardStart now="2026-06-18T22:30:00Z" timeZone="UTC" />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Thursday, June 18");
    rerender(<DashboardStart now="2026-06-18T22:30:00Z" timeZone="Asia/Tokyo" locale="de-DE" />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Freitag, 19. Juni");
  });

  it("puts what waits in order by the day it is due and then by age", () => {
    const order = inOrder([
      waiting("none"),
      waiting("friday", { due: "2026-06-19" }),
      waiting("today", { due: "2026-06-18" }),
      waiting("today-older", { due: "2026-06-18", since: "2026-06-11T08:00:00Z" }),
      waiting("none-older", { since: "2026-06-11T08:00:00Z" }),
    ]).map(({ id }) => id);
    expect(order).toEqual(["today-older", "today", "friday", "none-older", "none"]);
  });

  it("names the link of a row with who waits, since when, and until when", () => {
    render(<DashboardStart />);
    expect(
      screen.getByRole("link", {
        name: /Offer for the harp Mira asks for your approval.*yesterday.*Due today/,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Strings for the cello.*Was due Wednesday/ }),
    ).toBeTruthy();
  });

  it("keeps a done row in its place, says how many are left, and goes on to the next", async () => {
    const onDone = vi.fn(async () => {});
    const list = [waiting("a"), waiting("b"), waiting("c")];
    const { rerender } = render(
      <DashboardStart waiting={list} onDone={onDone} onUndo={() => {}} />,
    );
    screen.getByRole("button", { name: "Do it: a" }).focus();
    await press("Do it: a");
    expect(onDone).toHaveBeenCalledExactlyOnceWith("a");
    expect(rows()[0]?.querySelector("s")?.textContent).toBe("Task a");
    expect(document.activeElement).toBe(rows()[1]);
    expect(await said()).toBe("Done. 2 still open.");
    // A newer list has it no more. Nothing moves.
    rerender(<DashboardStart waiting={list.slice(1)} onDone={onDone} onUndo={() => {}} />);
    expect(rows()).toHaveLength(3);
    expect(rows()[0]?.querySelector("s")?.textContent).toBe("Task a");
  });

  it("opens a done row again with Undo", async () => {
    const onUndo = vi.fn(async () => {});
    render(<DashboardStart waiting={[waiting("a")]} onDone={() => {}} onUndo={onUndo} />);
    await press("Do it: a");
    await press("Undo: Task a");
    expect(onUndo).toHaveBeenCalledExactlyOnceWith("a");
    expect(screen.getByRole("button", { name: "Do it: a" })).toBeTruthy();
    expect(screen.getByText("1 open")).toBeTruthy();
  });

  it("leaves a row open whose step failed, and says so in its place", async () => {
    const onDone = vi.fn().mockRejectedValueOnce(new Error("503")).mockResolvedValue(undefined);
    render(<DashboardStart waiting={[waiting("a")]} onDone={onDone} />);
    await press("Do it: a");
    const row = within(rows()[0] as HTMLElement);
    expect(row.getByText(data.labels.notDone)).toBeTruthy();
    await press("Do it: a");
    expect(row.queryByText(data.labels.notDone)).toBeNull();
    // Nothing takes it back, so nothing offers that.
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
  });

  it("takes a no that is returned for one, and says why", async () => {
    const onDone = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, message: "Mira has taken the offer back." })
      .mockResolvedValueOnce({ ok: false, canceled: true });
    render(<DashboardStart waiting={[waiting("a")]} onDone={onDone} />);
    await press("Do it: a");
    expect(rows()[0]?.querySelector("s")).toBeNull();
    expect(
      within(rows()[0] as HTMLElement).getByText("Mira has taken the offer back."),
    ).toBeTruthy();
    expect(await said()).toBe("Mira has taken the offer back.");
    await press("Do it: a");
    expect(rows()[0]?.querySelector("s")).toBeNull();
    expect(screen.queryByText(data.labels.notDone)).toBeNull();
    expect(await said()).not.toBe(data.labels.notDone);
  });

  it("opens a row again though the newer list doesn't have it yet", async () => {
    const page = (list: data.Waiting[]) => (
      <DashboardStart waiting={list} onDone={() => {}} onUndo={() => {}} />
    );
    const { rerender } = render(page([waiting("a"), waiting("b")]));
    await press("Do it: a");
    rerender(page([waiting("b")]));
    await press("Undo: Task a");
    expect(screen.getByRole("button", { name: "Do it: a" })).toBeTruthy();
    expect(screen.getByText("2 open")).toBeTruthy();
    // Back in the list, and then done by somebody else.
    rerender(page([waiting("a"), waiting("b")]));
    rerender(page([waiting("b")]));
    expect(screen.queryByRole("button", { name: "Do it: a" })).toBeNull();
  });

  it("takes the same thing that waits again for a new one", async () => {
    const page = (since: string) => (
      <DashboardStart waiting={[waiting("a", { since })]} onDone={() => {}} />
    );
    const { rerender } = render(page("2026-06-17T08:00:00Z"));
    await press("Do it: a");
    expect(screen.queryByRole("button", { name: "Do it: a" })).toBeNull();
    rerender(page("2026-06-18T08:00:00Z"));
    expect(screen.getByRole("button", { name: "Do it: a" })).toBeTruthy();
    expect(rows()).toHaveLength(1);
  });

  it("goes to the right row and counts right when the list has changed meanwhile", async () => {
    let done = () => {};
    const onDone = () => new Promise<void>((resolve) => (done = resolve));
    const page = (list: data.Waiting[]) => <DashboardStart waiting={list} onDone={onDone} />;
    const { rerender } = render(page([waiting("b"), waiting("c")]));
    screen.getByRole("button", { name: "Do it: b" }).focus();
    await press("Do it: b");
    rerender(page([waiting("a", { due: "2026-06-18" }), waiting("b"), waiting("c")]));
    await act(async () => done());
    expect(document.activeElement).toBe(rows()[2]);
    expect(await said()).toBe("Done. 2 still open.");
  });

  it("leaves the focus with whoever has gone on while something is taken back", async () => {
    let done = () => {};
    const onUndo = () => new Promise<void>((resolve) => (done = resolve));
    render(
      <DashboardStart waiting={[waiting("a"), waiting("b")]} onDone={() => {}} onUndo={onUndo} />,
    );
    await press("Do it: a");
    act(() => screen.getByRole("button", { name: "Undo: Task a" }).focus());
    await press("Undo: Task a");
    act(() => screen.getByRole("button", { name: "Do it: b" }).focus());
    await act(async () => done());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Do it: b" }));
  });

  it("does a step once, however often it is pressed", async () => {
    const onDone = vi.fn(() => new Promise<void>(() => {}));
    render(<DashboardStart waiting={[waiting("a")]} onDone={onDone} />);
    await press("Do it: a");
    await press("Do it: a");
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("offers no step that nothing would do", () => {
    render(<DashboardStart waiting={[waiting("a")]} />);
    expect(screen.queryByRole("button", { name: "Do it: a" })).toBeNull();
    expect(screen.getByRole("link", { name: /Task a/ })).toBeTruthy();
  });

  it("shows five of many, and the others on demand from where they begin", async () => {
    render(<DashboardStart waiting={Array.from({ length: 12 }, (_, at) => waiting(`w${at}`))} />);
    expect(rows()).toHaveLength(5);
    await press("Show 7 more");
    await act(async () => vi.advanceTimersByTimeAsync(50));
    expect(rows()).toHaveLength(12);
    expect(document.activeElement).toBe(rows()[5]);
  });

  it("leaves out what is gone, and lists a thing once", () => {
    const at = (id: string, day: number, more = {}): data.Recent => ({
      id,
      name: `Thing ${id} of ${day}`,
      at: `2026-06-${day}T08:00:00Z`,
      href: `#${id}`,
      ...more,
    });
    const things = [at("a", 10), at("b", 12, { isGone: true }), at("a", 14), at("c", 11)];
    expect(lastOf(things, 4).map(({ name }) => name)).toEqual(["Thing a of 14", "Thing c of 11"]);
    const { container } = render(<DashboardStart recent={things} />);
    expect(container.innerHTML).not.toContain("Thing b");
  });

  it("shows the person's own today, with what is over still in its place", () => {
    const event = (id: string, start: string, end?: string): data.Event => ({
      id,
      title: id,
      start,
      ...(end && { end }),
    });
    const events = [
      event("evening", "2026-06-18T20:00:00Z"),
      event("morning", "2026-06-18T06:00:00Z", "2026-06-18T07:00:00Z"),
      event("holiday", "2026-06-18"),
      event("running", "2026-06-18T08:00:00Z", "2026-06-18T09:00:00Z"),
      event("tomorrow", "2026-06-19T08:00:00Z"),
      event("fair", "2026-06-16", "2026-06-20"),
      event("past fair", "2026-06-16", "2026-06-17"),
    ];
    const now = Date.parse("2026-06-18T08:40:00Z");
    expect(planOf(events, now, "UTC").map(({ event: { id }, phase }) => [id, phase])).toEqual([
      ["holiday", "running"],
      ["fair", "running"],
      ["morning", "over"],
      ["running", "running"],
      ["evening", "ahead"],
    ]);
    // What ended as the day began was yesterday's.
    const late = event("late", "2026-06-17T20:00:00Z", "2026-06-18T00:00:00Z");
    expect(planOf([late], now, "UTC")).toEqual([]);
    // In Tokyo the evening of London is tomorrow.
    expect(planOf(events, now, "Asia/Tokyo").map(({ event: { id } }) => id)).not.toContain(
      "evening",
    );
  });

  it("doesn't claim that nothing is planned where no calendar is linked", () => {
    render(<DashboardStart day={null} waiting={[]} />);
    expect(screen.getByText("Nobody waits for you.")).toBeTruthy();
    expect(screen.getByText(/No calendar is linked/)).toBeTruthy();
  });

  it("leaves the other parts standing when one fails, and loads that one again", async () => {
    const onRetry = vi.fn();
    render(<DashboardStart status={{ day: "error" }} onRetry={onRetry} />);
    expect(rows()).toHaveLength(4);
    expect(screen.queryByText("Wood delivery")).toBeNull();
    await press("Try again");
    expect(onRetry).toHaveBeenCalledExactlyOnceWith("day");
  });

  it("gives a new person places to begin in the place of recent things", () => {
    render(<DashboardStart recent={[]} />);
    expect(screen.getByRole("heading", { name: "Good places to begin" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Link your calendar/ })).toBeTruthy();
  });

  it("pins, takes away and moves places without dragging", async () => {
    const onPinsChange = vi.fn();
    render(<DashboardStart pins={["repairs", "stock", "deleted"]} onPinsChange={onPinsChange} />);
    expect(screen.queryByRole("link", { name: "Customers" })).toBeNull();
    await press("Change");
    await press("Pin Customers");
    expect(onPinsChange).toHaveBeenLastCalledWith(["repairs", "stock", "customers"]);
    await press("Move Customers up");
    expect(onPinsChange).toHaveBeenLastCalledWith(["repairs", "customers", "stock"]);
    expect(await said()).toBe("Customers is 2 of 3.");
    await press("Pin Open repairs");
    await press("Finish");
    expect(onPinsChange).toHaveBeenLastCalledWith(["customers", "stock"]);
    expect(screen.getByRole("link", { name: "Customers" })).toBeTruthy();
    expect(movedBy(["a", "b"], "a", -1)).toEqual(["a", "b"]);
  });

  it("takes in the pins that come later, until somebody changes them", async () => {
    const page = (pins: string[]) => <DashboardStart pins={pins} />;
    const { rerender } = render(page([]));
    rerender(page(["prices"]));
    expect(screen.getByRole("link", { name: "Price list" })).toBeTruthy();
    await press("Change");
    await press("Pin Customers");
    await press("Finish");
    rerender(page(["prices"]));
    expect(screen.getByRole("link", { name: "Customers" })).toBeTruthy();
  });

  it("keeps the focus in the page when the notice is closed and nothing can be pinned", async () => {
    render(<DashboardStart places={[]} />);
    await press("Close");
    expect(document.activeElement?.textContent).toBe("Go on where you were");
  });

  it("closes the notice, says which one, and puts the focus on the heading below it", async () => {
    const onNoticeClose = vi.fn();
    render(<DashboardStart onNoticeClose={onNoticeClose} />);
    expect(screen.getByRole("region", { name: /The workshop is closed/ })).toBeTruthy();
    await press("Close");
    expect(onNoticeClose).toHaveBeenCalledExactlyOnceWith("summer");
    expect(screen.queryByRole("region", { name: /The workshop is closed/ })).toBeNull();
    expect(document.activeElement?.textContent).toBe("Shortcuts");
  });

  it("begins one thing with a link, several with a menu, and none for who may not", () => {
    const { rerender } = render(<DashboardStart create={data.create.slice(0, 1)} />);
    expect(screen.getByRole("link", { name: "New repair" })).toBeTruthy();
    rerender(<DashboardStart />);
    expect(screen.getByRole("button", { name: "New" })).toBeTruthy();
    rerender(<DashboardStart create={[]} />);
    expect(screen.queryByRole("button", { name: "New" })).toBeNull();
  });

  it("never shows the sample while a part loads or after it failed", () => {
    const states = {
      waiting: "loading",
      day: "error",
      recent: "loading",
      figures: "error",
    } as const;
    const { container } = render(<DashboardStart status={states} />);
    for (const word of ["harp", "Wood delivery", "Viola", "2,140"])
      expect(container.textContent).not.toContain(word);
  });
});
