// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../../../packages/ui/test/a11y";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type AlertActions, AlertInbox } from "./alert-inbox";
import * as data from "./alert-inbox-data";
import {
  type Alert,
  type AlertGroup,
  gather,
  hasWoken,
  inPlace,
  isAsleep,
  refusalsIn,
  rowsOf,
} from "./alert-inbox-rules";

beforeEach(() => history.replaceState(null, "", "/alarms"));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const NOW = Date.parse("2026-12-27T09:00:00Z");
const one = (id: string, part: Partial<Alert> = {}): Alert => ({
  id,
  key: id,
  title: id,
  severity: "warning",
  status: "open",
  count: 1,
  firstAt: "2026-12-27T08:00:00Z",
  lastAt: "2026-12-27T08:30:00Z",
  source: "Test",
  events: [],
  ...part,
});

const settle = () => act(async () => {});
const row = (name: string) => screen.getByRole("button", { name }).closest("tr") as HTMLElement;
const view = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const titles = () =>
  [...document.querySelectorAll("tbody tr button[type=button] bdi")].map((b) => b.textContent);
const notice = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent)
    .join("|");
const answer = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

async function open(name: string) {
  press(name);
  await screen.findByRole("button", { name: /^(Reopen|Take)/ }, { timeout: 10_000 });
}

const fakes = (): AlertActions => ({
  take: vi.fn(),
  give: vi.fn(),
  sleep: vi.fn(),
  close: vi.fn(),
  reopen: vi.fn(),
});

describe("gather", () => {
  it("makes one row of the same alarm, with the sum and the gravest", () => {
    const [group, ...rest] = gather([
      one("a", { key: "k", count: 2, lastAt: "2026-12-27T08:10:00Z" }),
      one("b", {
        key: "k",
        count: 0,
        severity: "critical",
        firstAt: "2026-12-27T07:00:00Z",
        owner: data.me,
        title: "Old title",
        lastAt: "2026-12-27T08:00:00Z",
        events: [{ at: "2026-12-27T07:00:00Z", text: "early" }],
      }),
      one("c", {
        key: "k",
        title: "Newest title",
        lastAt: "2026-12-27T08:40:00Z",
        events: [
          { at: "2026-12-27T08:40:00Z", text: "late" },
          { at: "not a day", text: "never" },
        ],
      }),
    ]);
    expect(rest).toEqual([]);
    expect(group).toMatchObject({
      id: "open:k",
      ids: ["c", "a", "b"],
      title: "Newest title",
      severity: "critical",
      count: 4,
      firstAt: Date.parse("2026-12-27T07:00:00Z"),
      lastAt: Date.parse("2026-12-27T08:40:00Z"),
      owner: data.me,
    });
    expect(group?.events.map((event) => event.text)).toEqual(["late", "early"]);
  });

  it("keeps closed ones apart, and lives with dates nobody can read", () => {
    const groups = gather([
      one("a", { key: "k" }),
      one("b", { key: "k", status: "closed", firstAt: "?", lastAt: "?" }),
    ]);
    expect(groups.map((group) => group.id)).toEqual(["open:k", "closed:k"]);
    expect(groups[1]).toMatchObject({ firstAt: 0, lastAt: 0 });
  });

  it("takes the gravest of them, wherever it stands", () => {
    const [group] = gather([
      one("a", { key: "k", lastAt: "2026-12-27T08:30:00Z" }),
      one("b", { key: "k", severity: "critical", lastAt: "2026-12-27T08:20:00Z" }),
      one("c", { key: "k", severity: "info", lastAt: "2026-12-27T08:10:00Z" }),
    ]);
    expect(group?.severity).toBe("critical");
  });

  it("calls only an open one that was put to sleep asleep or woken", () => {
    const [never, closed] = gather([
      one("a"),
      one("b", { status: "closed", sleepUntil: "2026-12-27T10:00:00Z" }),
    ]) as [AlertGroup, AlertGroup];
    expect(isAsleep(never, NOW)).toBe(false);
    expect(hasWoken(never, NOW)).toBe(false);
    expect(isAsleep(closed, NOW)).toBe(false);
    expect(hasWoken(closed, NOW + 2 * 3_600_000)).toBe(false);
  });

  it("sleeps for the repeats, and wakes for a graver one", () => {
    const until = "2026-12-27T10:00:00Z";
    const sleeping = one("a", { key: "k", sleepUntil: until });
    const [still] = gather([sleeping, one("b", { key: "k" })]);
    expect(still?.sleepUntil).toBe(Date.parse(until));
    const [awake] = gather([sleeping, one("b", { key: "k", severity: "critical" })]);
    expect(awake?.sleepUntil).toBeUndefined();
  });

  it("puts the gravest first and the latest closed first", () => {
    const groups = gather([
      one("notice", { severity: "info" }),
      one("odd", { severity: "fatal" as "critical", firstAt: "2026-12-27T07:00:00Z" }),
      one("woken", { severity: "critical", sleepUntil: "2026-12-27T08:00:00Z" }),
      one("old", { firstAt: "2026-12-27T05:00:00Z" }),
      one("new"),
      one("asleep", { sleepUntil: "2026-12-27T10:00:00Z", owner: data.me }),
      one("mine", { severity: "info", owner: data.me, firstAt: "2026-12-27T05:00:00Z" }),
      one("done", { status: "closed", lastAt: "2026-12-27T06:00:00Z", owner: data.me }),
      one("done2", { status: "closed" }),
    ]);
    const keys = (tab: Parameters<typeof rowsOf>[1]) =>
      rowsOf(groups, tab, "sam", NOW).map((group) => group.key);
    expect(keys("open")).toEqual(["woken", "new", "odd", "old", "notice", "mine"]);
    expect(keys("mine")).toEqual(["mine"]);
    expect(keys("asleep")).toEqual(["asleep"]);
    expect(keys("closed")).toEqual(["done2", "done"]);
  });

  it("keeps rows in their places, and puts others after them", () => {
    const rows = gather([one("a"), one("b"), one("c"), one("d")]);
    const ids = (order: string[]) => inPlace(rows, order).map((group) => group.key);
    expect(ids(["open:c", "open:gone", "open:a"])).toEqual(["c", "a", "b", "d"]);
    expect(ids([])).toEqual(["a", "b", "c", "d"]);
  });

  it("names every place that the same alarm comes from, and the runbook that one of them has", () => {
    const [group] = gather([
      one("a", { key: "k", source: "Berlin", lastAt: "2026-12-27T08:50:00Z" }),
      one("b", { key: "k", source: "Lisbon", runbook: "/help" }),
      one("c", { key: "k", source: "Berlin" }),
    ]);
    expect(group?.sources).toEqual(["Berlin", "Lisbon"]);
    expect(group?.runbook).toBe("/help");
  });

  it("lives with what a server leaves out or calls otherwise", () => {
    const groups = gather([
      one("a", { key: "", events: undefined as unknown as [] }),
      one("b", { key: "", status: "acknowledged" as "open" }),
    ]);
    expect(groups.map(({ id, status }) => [id, status])).toEqual([
      ["open:a", "open"],
      ["open:b", "open"],
    ]);
  });
});

describe("refusalsIn", () => {
  const read = (answer: unknown) => [...refusalsIn(answer, ["a", "b"], "Failed.")];
  it.each<[unknown, [string, string][]]>([
    [undefined, []],
    ["done", []],
    [{ status: 200 }, []],
    [{ ok: true }, []],
    [{ ok: true, data: ["a", "b"] }, []],
    [{ ok: true, data: { b: "It is locked.", z: "Unknown.", a: 7 } }, [["b", "It is locked."]]],
    [
      { ok: false, message: "No." },
      [
        ["a", "No."],
        ["b", "No."],
      ],
    ],
    [
      { ok: false, status: 500 },
      [
        ["a", "Failed."],
        ["b", "Failed."],
      ],
    ],
  ])("reads %j", (answer, refused) => {
    expect(read(answer)).toEqual(refused);
  });
});

describe("AlertInbox", () => {
  it("lists the open ones with severity, count and owner", () => {
    render(<AlertInbox />);
    expect(titles()).toEqual(["Payment errors", "Disk nearly full"]);
    expect(row("Payment errors").textContent).toContain("Critical42 times");
    expect(row("Disk nearly full").textContent).toContain("Taken by Dana Ruiz");
    view(/^Asleep/);
    expect(row("Certificate ends soon").textContent).toContain("Asleep until");
    view(/^Mine/);
    expect(screen.getByText("You have taken none")).toBeTruthy();
    view(/^Closed/);
    expect(titles()).toEqual(["Receipts wait to be sent"]);
  });

  it("takes, closes with a cause and reopens its own example", async () => {
    render(<AlertInbox />);
    await open("Payment errors");
    press("Take");
    await settle();
    expect(notice()).toContain("Taken over: Payment errors");
    expect(row("Payment errors").textContent).toContain("Taken by Sam Okafor");
    press("Close");
    press("Close alarm");
    expect(notice()).not.toContain("Closed:");
    answer("Cause", "fixed");
    press("Close alarm");
    await settle();
    expect(notice()).toContain("Closed: Payment errors");
    expect(titles()).toEqual(["Disk nearly full"]);
    // Closed under the reader's eyes: the alarm beside the list says so, and why.
    const beside = screen.getByRole("heading", { name: "Payment errors" }).parentElement;
    expect(beside?.textContent).toContain("Critical · Closed");
    expect(beside?.textContent).toContain("Closed: Fixed.");
    press("Reopen it");
    await settle();
    expect(screen.queryByRole("button", { name: "Reopen it" })).toBeNull();
    expect(notice()).toContain("Open again: Payment errors");
    expect(titles()).toContain("Payment errors");
  });

  it("puts to sleep, wakes and gives on", async () => {
    render(<AlertInbox />);
    await open("Payment errors");
    press("Sleep");
    answer("For how long", "15");
    press("Put to sleep");
    await settle();
    expect(titles()).toEqual(["Disk nearly full"]);
    press("Wake");
    await settle();
    expect(titles()).toEqual(["Disk nearly full", "Payment errors"]);
    expect(row("Payment errors").textContent).toContain("Back from sleep");
    press("Give to");
    answer("Person", "lee");
    press("Give");
    await settle();
    expect(row("Payment errors").textContent).toContain("Taken by Lee Chen");
    expect(screen.getByRole("button", { name: "Take over from Lee Chen" })).toBeTruthy();
  });

  it("sends every gathered id, the moment to sleep until and the note", async () => {
    const actions = fakes();
    render(
      <AlertInbox
        alerts={[one("a", { key: "k", title: "T" }), one("b", { key: "k", title: "T" })]}
        actions={actions}
        now={NOW}
        me={data.me}
        people={data.people}
      />,
    );
    await open("T");
    press("Take");
    await settle();
    const seen = [expect.objectContaining({ key: "k", ids: ["a", "b"] })];
    expect(actions.take).toHaveBeenCalledWith(["a", "b"], seen);
    press("Give to");
    answer("Person", "dana");
    press("Give");
    await settle();
    expect(actions.give).toHaveBeenCalledWith({ ids: ["a", "b"], to: "dana" }, seen);
    press("Sleep");
    answer("For how long", "60");
    press("Put to sleep");
    await settle();
    const [{ until }] = vi.mocked(actions.sleep).mock.calls[0] as unknown as [{ until: Date }];
    expect(until.getTime() - Date.now()).toBeGreaterThan(3_500_000);
    expect(until.getTime() - Date.now()).toBeLessThan(3_700_000);
    press("Close");
    answer("Cause", "false");
    fireEvent.change(screen.getByLabelText("Note (if it helps)"), { target: { value: "a drill" } });
    press("Close alarm");
    await settle();
    expect(actions.close).toHaveBeenCalledWith(
      { ids: ["a", "b"], cause: "false", note: "a drill" },
      seen,
    );
  });

  it("says why when it is refused, keeps the choice and sends once", async () => {
    let refuse = (_: Error) => {};
    const actions = fakes();
    actions.take = vi.fn(
      () =>
        new Promise((_, reject) => {
          refuse = reject;
        }),
    );
    render(<AlertInbox alerts={[one("a"), one("b")]} actions={actions} now={NOW} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Choose a" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Choose b" }));
    const bar = await screen.findByRole("toolbar", {}, { timeout: 10_000 });
    fireEvent.click(within(bar).getByRole("button", { name: "Take" }));
    fireEvent.click(within(bar).getByRole("button", { name: "Take" }));
    await act(async () => refuse(new Error("b is locked.")));
    expect(actions.take).toHaveBeenCalledTimes(1);
    expect(notice()).toContain("Not done: 2 alarms. b is locked.");
    expect(screen.getByRole("checkbox", { name: "Choose b" }).getAttribute("aria-checked")).toBe(
      "true",
    );
  });

  it("lets go of the choice and the question when it is done, and offers to reopen only after a close", async () => {
    render(<AlertInbox alerts={[one("a"), one("b")]} actions={fakes()} now={NOW} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Choose a" }));
    const bar = await screen.findByRole("toolbar", {}, { timeout: 10_000 });
    fireEvent.click(within(bar).getByRole("button", { name: "Sleep" }));
    answer("For how long", "15");
    press("Put to sleep");
    await settle();
    expect(screen.queryByLabelText("For how long")).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Choose a" }).getAttribute("aria-checked")).toBe(
      "false",
    );
    expect(screen.queryByRole("button", { name: /^Reopen/ })).toBeNull();
  });

  it("asks to try again when the refusal gives no reason, and keeps the focus", async () => {
    const actions = fakes();
    actions.take = vi.fn(() => Promise.reject("no"));
    render(<AlertInbox alerts={[one("a")]} actions={actions} now={NOW} />);
    await open("a");
    const take = screen.getByRole("button", { name: "Take" });
    act(() => take.focus());
    fireEvent.click(take);
    await settle();
    expect(notice()).toContain("Not done: a. Try again.");
    expect(document.activeElement).toBe(take);
  });

  it("only shows alarms that come without actions", () => {
    render(<AlertInbox alerts={[one("a")]} now={NOW} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(titles()).toEqual(["a"]);
  });

  it("holds new ones back until asked, and says the grave ones by name", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const show = vi.fn();
    const draw = (alerts: Alert[], fresh = 0) => (
      <AlertInbox alerts={alerts} now={NOW} fresh={fresh} onShowFresh={show} />
    );
    const { rerender } = render(draw([one("a")]));
    rerender(draw([one("a"), one("Fire", { severity: "critical" }), one("x"), one("y")]));
    act(() => vi.advanceTimersByTime(600));
    expect(titles()).toEqual(["a"]);
    expect(notice()).toContain("Critical: Fire. 2 new alarms");
    press("Show 3 new alarms");
    expect(titles()).toEqual(["Fire", "a", "x", "y"]);
    expect(show).toHaveBeenCalledTimes(1);
    rerender(draw([one("a"), one("Fire", { severity: "critical" }), one("x"), one("y")], 1));
    expect(screen.getByRole("button", { name: "Show 1 new alarm" })).toBeTruthy();
  });

  it("shows at once what comes to a list with no rows, and still says it", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { rerender } = render(<AlertInbox alerts={[]} now={NOW} />);
    rerender(<AlertInbox alerts={[one("Fire", { severity: "critical" })]} now={NOW} />);
    expect(titles()).toEqual(["Fire"]);
    act(() => vi.advanceTimersByTime(600));
    expect(notice()).toContain("Critical: Fire");
    rerender(<AlertInbox alerts={[one("Fire", { severity: "critical" }), one("x")]} now={NOW} />);
    expect(titles()).toEqual(["Fire"]);
  });

  it("says who took one over meanwhile", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { rerender } = render(<AlertInbox alerts={[one("a")]} now={NOW} />);
    rerender(<AlertInbox alerts={[one("a", { owner: { id: "lee", name: "Lee" } })]} now={NOW} />);
    act(() => vi.advanceTimersByTime(600));
    expect(notice()).toContain("Lee has taken over: a");
  });

  it("brings one back when its sleep ends while one looks", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    render(<AlertInbox alerts={[one("a", { sleepUntil: "2026-12-27T09:05:00Z" })]} now={NOW} />);
    expect(screen.getByText("Nothing is on fire")).toBeTruthy();
    act(() => vi.advanceTimersByTime(6 * 60_000));
    expect(titles()).toEqual(["a"]);
    act(() => vi.advanceTimersByTime(600));
    expect(notice()).toContain("Back from sleep: a");
  });

  it("gathers a storm into one row, and draws a thousand a hundred at a time", () => {
    const storm = Array.from({ length: 200 }, (_, i) => one(`s${i}`, { key: "s", title: "Storm" }));
    render(<AlertInbox alerts={storm} now={NOW} />);
    expect(titles()).toEqual(["Storm"]);
    expect(row("Storm").textContent).toContain("200 times");
    cleanup();
    const many = Array.from({ length: 1000 }, (_, i) => one(`m${i}`));
    render(<AlertInbox alerts={many} now={NOW} />);
    expect(titles()).toHaveLength(100);
    press("Show 100 more");
    expect(titles()).toHaveLength(200);
  });

  it("acts on single letters only when they are switched on", async () => {
    const actions = fakes();
    render(<AlertInbox alerts={[one("a")]} actions={actions} now={NOW} />);
    const cell = screen.getByRole("button", { name: "a" }).closest("td") as HTMLElement;
    act(() => cell.focus());
    fireEvent.keyDown(cell, { key: "t" });
    expect(actions.take).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: /Single-key shortcuts/ }));
    act(() => cell.focus());
    fireEvent.keyDown(cell, { key: "t" });
    await settle();
    expect(actions.take).toHaveBeenCalledWith(["a"], expect.anything());
  });

  it("has no axe violations, also with an alarm open", async () => {
    render(<AlertInbox />);
    await open("Payment errors");
    await expectNoA11yViolations(document.body);
  });
});

describe("new ones", () => {
  const shows = (name: RegExp | string) => screen.queryByRole("button", { name });

  it("never says that nothing is on fire while one waits", () => {
    const asleep = one("asleep", { sleepUntil: "2100-01-01T00:00:00Z" });
    const { rerender } = render(<AlertInbox alerts={[asleep]} now={NOW} />);
    expect(screen.getByText("Nothing is on fire")).toBeTruthy();
    // No row is shown that could move: the grave one shows at once.
    rerender(<AlertInbox alerts={[asleep, one("Fire", { severity: "critical" })]} now={NOW} />);
    expect(titles()).toEqual(["Fire"]);
    cleanup();
    render(<AlertInbox alerts={[]} fresh={2} now={NOW} />);
    expect(screen.queryByText("Nothing is on fire")).toBeNull();
    expect(shows("Show 2 new alarms")).toBeTruthy();
  });

  it("says that they wait on every tab, and leads to them", () => {
    const { rerender } = render(<AlertInbox alerts={[one("a")]} now={NOW} />);
    view(/^Closed/);
    rerender(<AlertInbox alerts={[one("a"), one("b")]} now={NOW} />);
    press("Show 1 new alarm");
    expect(titles()).toEqual(["a", "b"]);
  });

  it("asks once only for those that the server holds back", () => {
    const { rerender } = render(
      <AlertInbox alerts={[one("a")]} fresh={2} onShowFresh={() => {}} now={NOW} />,
    );
    press("Show 2 new alarms");
    rerender(<AlertInbox alerts={[one("a"), one("b"), one("c")]} now={NOW} />);
    expect(titles()).toEqual(["a", "b", "c"]);
    expect(shows(/^Show/)).toBeNull();
    // Those that come later wait again.
    rerender(<AlertInbox alerts={[one("a"), one("b"), one("c"), one("d")]} now={NOW} />);
    expect(shows("Show 1 new alarm")).toBeTruthy();
  });

  it("lets nothing in by itself long after it was asked for", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { rerender } = render(
      <AlertInbox alerts={[one("a")]} fresh={2} onShowFresh={() => {}} now={NOW} />,
    );
    press("Show 2 new alarms");
    act(() => vi.advanceTimersByTime(60_000));
    rerender(<AlertInbox alerts={[one("a"), one("b")]} now={NOW} />);
    expect(titles()).toEqual(["a"]);
  });

  it("holds none back that comes asleep", () => {
    const { rerender } = render(<AlertInbox alerts={[one("a")]} now={NOW} />);
    rerender(
      <AlertInbox
        alerts={[one("a"), one("b", { sleepUntil: "2100-01-01T00:00:00Z" })]}
        now={NOW}
      />,
    );
    expect(shows(/^Show/)).toBeNull();
    view(/^Asleep/);
    expect(titles()).toEqual(["b"]);
  });

  it("moves no row when one gets graver or wakes, and sorts them on a press", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const later = { sleepUntil: "2026-12-27T09:05:00Z", severity: "critical" } as const;
    const draw = (more: Partial<Alert> = {}) => (
      <AlertInbox alerts={[one("a"), one("b", more), one("c", later)]} now={NOW} />
    );
    const { rerender } = render(draw());
    expect(titles()).toEqual(["a", "b"]);
    rerender(draw({ severity: "critical" }));
    act(() => vi.advanceTimersByTime(600));
    expect(titles()).toEqual(["a", "b"]);
    expect(notice()).toContain("Critical: b");
    act(() => vi.advanceTimersByTime(6 * 60_000));
    expect(titles()).toEqual(["a", "b", "c"]);
    press("Sort again, the gravest first");
    expect(titles()).toEqual(["b", "c", "a"]);
    expect(shows(/^Sort/)).toBeNull();
  });

  it("puts a grave one that woke before the page came where it belongs", () => {
    render(
      <AlertInbox
        alerts={[one("a"), one("b", { sleepUntil: "2020-01-01T00:00:00Z", severity: "critical" })]}
        now={NOW}
      />,
    );
    expect(titles()).toEqual(["b", "a"]);
  });

  it("loses no word in a storm: what comes while it speaks is said after that", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const alerts = [one("a")];
    const { rerender } = render(<AlertInbox alerts={[...alerts]} now={NOW} />);
    let heard = "";
    const listen = () => {
      heard += document.querySelector("[data-slot=announcer]")?.textContent ?? "";
    };
    // One every 400 ms, each a new one, the second one grave.
    for (let i = 0; i < 20; i++) {
      alerts.push(one(`n${i}`, i === 1 ? { severity: "critical", title: "Fire" } : {}));
      rerender(<AlertInbox alerts={[...alerts]} now={NOW} />);
      act(() => vi.advanceTimersByTime(400));
      listen();
    }
    act(() => vi.advanceTimersByTime(6000));
    listen();
    expect(heard).toContain("Critical: Fire");
    expect(heard).toContain("1 new alarm");
    expect(heard).toMatch(/\d+ new alarms/);
  });
});

describe("what others do", () => {
  const lee = { id: "lee", name: "Lee" };
  const later = () => act(() => vi.advanceTimersByTime(6000));
  // The bar for the chosen ones has one of its own before it.
  const said = () =>
    [...document.querySelectorAll("[data-slot=announcer]")].pop()?.textContent ?? "";
  const draw = (alerts: Alert[], more: object = {}) => (
    <AlertInbox
      alerts={alerts}
      actions={fakes()}
      me={data.me}
      people={data.people}
      now={NOW}
      {...more}
    />
  );
  const body = () => document.activeElement === document.body;

  it("keeps the focus when somebody else closes, drops or takes the open one", async () => {
    const { rerender } = render(draw([one("a"), one("b")]));
    await open("a");
    act(() => screen.getByRole("button", { name: "Take" }).focus());
    rerender(draw([one("a", { status: "closed" }), one("b")]));
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "a" }));
    act(() => screen.getByRole("button", { name: "Reopen" }).focus());
    rerender(draw([one("b")]));
    expect(document.activeElement?.textContent).toContain("no longer in the list");
    // On a phone this stands in the list's place: there is a way back.
    press("All alarms");
    expect(document.activeElement?.closest("tr")).toBe(row("b"));
  });

  it("ends a question whose alarm somebody else has closed, and says so", async () => {
    const { rerender } = render(draw([one("a"), one("b")]));
    await open("a");
    press("Close");
    expect(document.activeElement).toBe(screen.getByLabelText("Cause"));
    vi.useFakeTimers();
    rerender(draw([one("a", { status: "closed" }), one("b")]));
    expect(screen.queryByLabelText("Cause")).toBeNull();
    expect(body()).toBe(false);
    act(() => vi.advanceTimersByTime(600));
    expect(said()).toBe("Closed meanwhile: a");
    // It doesn't ask again by itself when the alarm comes back.
    rerender(draw([one("a"), one("b")]));
    expect(screen.queryByLabelText("Cause")).toBeNull();
  });

  it("doesn't say one's own as somebody else's", async () => {
    const { rerender } = render(draw([one("a"), one("b", { owner: data.me })]));
    await open("a");
    press("Give to");
    answer("Person", "lee");
    press("Give");
    await settle();
    vi.useFakeTimers();
    const given = one("a", { owner: { id: "lee", name: "Lee" } });
    rerender(draw([given, one("b", { owner: data.me })]));
    act(() => vi.advanceTimersByTime(600));
    expect(said()).toBe("");
    // Somebody else's is said.
    rerender(draw([given, one("b", { owner: lee })]));
    later();
    act(() => vi.advanceTimersByTime(600));
    rerender(draw([given]));
    expect(notice()).toContain("Given on: a");
  });

  it("gives the focus back to the row that was chosen when the bar goes", async () => {
    render(draw([one("a"), one("b")]));
    const choice = screen.getByRole("checkbox", { name: "Choose b" });
    act(() => choice.closest("td")?.focus());
    fireEvent.click(choice);
    const clear = await screen.findByRole(
      "button",
      { name: "Clear selection" },
      { timeout: 10_000 },
    );
    act(() => clear.focus());
    fireEvent.click(clear);
    expect(document.activeElement?.closest("tr")).toBe(row("b"));
  });

  it("says a wake of one's own once, and a close too", async () => {
    render(<AlertInbox />);
    view(/^Asleep/);
    await open("Certificate ends soon");
    vi.useFakeTimers();
    await act(async () => press("Wake"));
    act(() => vi.advanceTimersByTime(600));
    expect(notice()).toContain("Awake: Certificate ends soon");
    expect(said()).toBe("");
    press("Close");
    answer("Cause", "fixed");
    await act(async () => press("Close alarm"));
    act(() => vi.advanceTimersByTime(600));
    expect(said()).toBe("");
  });

  it("opens the closed one that was pressed, not the open one of the same key", async () => {
    render(
      draw([
        one("now", { key: "k", title: "Disk full" }),
        one("then", {
          key: "k",
          title: "Disk full, in May",
          status: "closed",
        }),
      ]),
    );
    view(/^Closed/);
    await open("Disk full, in May");
    expect(screen.getByRole("heading", { name: "Disk full, in May" })).toBeTruthy();
  });

  it("closes what was read, and not what came in while the question stood", async () => {
    const actions = fakes();
    const first = one("a", { key: "k", title: "T" });
    const { rerender } = render(draw([first], { actions }));
    await open("T");
    press("Close");
    answer("Cause", "fixed");
    rerender(draw([first, one("b", { key: "k", title: "T", severity: "critical" })], { actions }));
    press("Close alarm");
    await settle();
    expect(actions.close).toHaveBeenCalledWith(
      { ids: ["a"], cause: "fixed", note: "" },
      expect.anything(),
    );
  });

  it("reopens those that were closed, and none that were closed before", async () => {
    const actions = fakes();
    const old = one("old", { key: "k", title: "T", status: "closed" });
    const { rerender } = render(draw([one("a", { key: "k", title: "T" }), old], { actions }));
    await open("T");
    press("Close");
    answer("Cause", "fixed");
    press("Close alarm");
    await settle();
    rerender(draw([one("a", { key: "k", title: "T", status: "closed" }), old], { actions }));
    press("Reopen it");
    await settle();
    expect(vi.mocked(actions.reopen).mock.calls.map(([id]) => id)).toEqual(["a"]);
  });
});

describe("answers", () => {
  const draw = (actions: AlertActions, alerts = [one("a"), one("b"), one("c")]) => (
    <AlertInbox alerts={alerts} actions={actions} me={data.me} people={data.people} now={NOW} />
  );
  const tick = (id: string) =>
    fireEvent.click(screen.getByRole("checkbox", { name: `Choose ${id}` }));
  const isTicked = (id: string) =>
    screen.getByRole("checkbox", { name: `Choose ${id}` }).getAttribute("aria-checked");
  const toolbar = () => screen.findByRole("toolbar", {}, { timeout: 10_000 });

  it("says which of several was refused, and keeps only that one chosen", async () => {
    const actions = fakes();
    actions.close = vi.fn(async () => ({ ok: true, data: { b: "It is locked." } }));
    render(draw(actions));
    for (const id of ["a", "b", "c"]) tick(id);
    fireEvent.click(within(await toolbar()).getByRole("button", { name: "Close" }));
    answer("Cause", "fixed");
    press("Close alarm");
    await settle();
    expect(notice()).toContain("Closed: 2 alarms Not done: b. It is locked.");
    expect(["a", "b", "c"].map(isTicked)).toEqual(["false", "true", "false"]);
  });

  it("keeps what was chosen and asked while an answer was on its way", async () => {
    let done = () => {};
    const actions = fakes();
    actions.take = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          done = resolve;
        }),
    );
    render(draw(actions));
    tick("a");
    fireEvent.click(within(await toolbar()).getByRole("button", { name: "Take" }));
    tick("a");
    tick("b");
    press("b");
    const detail = screen.getByRole("heading", { name: "b" }).parentElement as HTMLElement;
    fireEvent.click(within(detail).getByRole("button", { name: "Close" }));
    fireEvent.change(screen.getByLabelText("Note (if it helps)"), { target: { value: "typed" } });
    await act(async () => done());
    expect(isTicked("b")).toBe("true");
    expect(screen.getByLabelText<HTMLInputElement>("Note (if it helps)").value).toBe("typed");
  });

  it("says after half a minute that nobody knows, and gives the buttons back", async () => {
    const actions = fakes();
    actions.take = vi.fn(() => new Promise(() => {}));
    render(draw(actions));
    await open("a");
    vi.useFakeTimers();
    press("Take");
    press("Take");
    await act(async () => vi.advanceTimersByTimeAsync(31_000));
    expect(notice()).toContain("No answer yet. Nobody knows whether it was done: a");
    press("Take");
    expect(actions.take).toHaveBeenCalledTimes(2);
  });

  it("lets a letter ask about the row it is on, though it isn't chosen", async () => {
    const actions = fakes();
    render(draw(actions));
    fireEvent.click(screen.getByRole("checkbox", { name: /Single-key shortcuts/ }));
    await act(async () => {
      await import("./alert-inbox-panels");
    });
    const cell = screen.getByRole("button", { name: "b" }).closest("td") as HTMLElement;
    act(() => cell.focus());
    fireEvent.keyDown(cell, { key: "s" });
    const form = document.querySelector("[data-slot=alert-inbox-question]") as HTMLElement;
    expect(form.textContent).toMatch(/^b/);
    // Escape leaves it, and the row has the focus again.
    fireEvent.keyDown(screen.getByLabelText("For how long"), { key: "Escape" });
    expect(document.querySelector("[data-slot=alert-inbox-question]")).toBeNull();
    expect(document.activeElement).toBe(cell);
    fireEvent.keyDown(cell, { key: "c" });
    answer("Cause", "fixed");
    press("Close alarm");
    // A second one, before the first is answered, says why nothing comes of it.
    fireEvent.keyDown(cell, { key: "t" });
    expect(notice()).toContain("The last press is still on its way.");
    expect(actions.take).not.toHaveBeenCalled();
    await settle();
    expect(actions.close).toHaveBeenCalledWith(
      { ids: ["b"], cause: "fixed", note: "" },
      expect.anything(),
    );
  });

  it("does nothing by letters to those that are closed", async () => {
    const actions = fakes();
    render(draw(actions, [one("a", { status: "closed" })]));
    fireEvent.click(screen.getByRole("checkbox", { name: /Single-key shortcuts/ }));
    view(/^Closed/);
    const cell = screen.getByRole("button", { name: "a" }).closest("td") as HTMLElement;
    act(() => cell.focus());
    for (const key of ["t", "s", "c"]) fireEvent.keyDown(cell, { key });
    await settle();
    expect(actions.take).not.toHaveBeenCalled();
    expect(document.querySelector("[data-slot=alert-inbox-question]")).toBeNull();
  });

  it("doesn't take over again what one has, and says how many are others'", async () => {
    const actions = fakes();
    const dana = data.people[1];
    render(draw(actions, [one("a", { owner: data.me }), one("b", { owner: dana })]));
    tick("a");
    fireEvent.click(within(await toolbar()).getByRole("button", { name: "Take" }));
    expect(actions.take).not.toHaveBeenCalled();
    expect(notice()).toContain("Yours already: a");
    tick("b");
    fireEvent.click(within(await toolbar()).getByRole("button", { name: "Take, 1 from others" }));
    await settle();
    expect(actions.take).toHaveBeenCalledWith(["b"], [expect.objectContaining({ key: "b" })]);
  });

  it("wakes it at once, and counts a sleep from the press", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(NOW + 30_000);
    const actions = fakes();
    const until = "2026-12-27T10:00:00Z";
    render(draw(actions, [one("a", { sleepUntil: until })]));
    view(/^Asleep/);
    press("a");
    await act(async () => {
      await import("./alert-inbox-panels");
    });
    vi.setSystemTime(NOW + 55_000);
    await act(async () => press("Wake"));
    const [change] = vi.mocked(actions.sleep).mock.calls[0] as unknown as [{ until: Date }];
    expect(change.until.getTime()).toBeLessThanOrEqual(NOW + 30_000);
  });
});

describe("the page", () => {
  it("says when the list is old, and then no longer that all is quiet", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    render(<AlertInbox alerts={[]} updatedAt={NOW + 3_600_000} now={NOW} />);
    expect(screen.getByText("Nothing is on fire")).toBeTruthy();
    act(() => vi.advanceTimersByTime(12 * 60_000));
    expect(screen.getByText("Last heard 12 minutes ago. There may be newer alarms.")).toBeTruthy();
    expect(screen.queryByText("Nothing is on fire")).toBeNull();
    cleanup();
    render(<AlertInbox alerts={[]} updatedAt="?" now={NOW} />);
    expect(screen.getByText("Nobody knows how old this list is.")).toBeTruthy();
  });

  it("keeps the open one in the address, and opens what a link asks for", async () => {
    const { unmount } = render(<AlertInbox alerts={[one("a"), one("b")]} now={NOW} />);
    press("b");
    expect(location.search).toBe("?alarm=b");
    await screen.findByRole("heading", { name: "b" }, { timeout: 10_000 });
    unmount();
    render(<AlertInbox alerts={[one("a"), one("b", { status: "closed" })]} now={NOW} />);
    expect(await screen.findByRole("heading", { name: "b" })).toBeTruthy();
    expect(screen.getByText(/· Closed/)).toBeTruthy();
  });

  it("goes to the first new row with Show more, also when it was the last press", () => {
    const many = Array.from({ length: 150 }, (_, i) => one(`m${i}`));
    render(<AlertInbox alerts={many} now={NOW} />);
    const more = screen.getByRole("button", { name: "Show 50 more" });
    act(() => more.focus());
    fireEvent.click(more);
    expect(titles()).toHaveLength(150);
    expect(document.activeElement?.closest("tr")).toBe(row("m100"));
  });

  it("draws a grade it doesn't know with its own word", async () => {
    const odd = one("a", { severity: "fatal" as "critical", source: "" });
    render(<AlertInbox alerts={[odd]} now={NOW} />);
    expect(row("a").textContent).toContain("fatal");
    await act(async () => press("a"));
    expect(await screen.findByRole("heading", { name: "a" })).toBeTruthy();
  });

  it("shows two hundred equal steps without mixing them up, the newest fifty written out", async () => {
    const wrong = vi.spyOn(console, "error").mockImplementation(() => {});
    const storm = Array.from({ length: 200 }, (_, i) =>
      one(`s${i}`, {
        key: "s",
        title: "Storm",
        source: `Host ${i}`,
        events: [{ at: "2026-12-27T08:00:00Z", text: "Down" }],
      }),
    );
    render(<AlertInbox alerts={storm} now={NOW} />);
    press("Storm");
    await screen.findByRole("heading", { name: "Storm" });
    expect(screen.getAllByText("Down")).toHaveLength(50);
    expect(screen.getByText("150 earlier steps aren't shown.")).toBeTruthy();
    expect(screen.getByText(/^Host 0, .*, and 195 more$/)).toBeTruthy();
    expect(wrong).not.toHaveBeenCalled();
    wrong.mockRestore();
  });

  it("links to what helps, but not to a script", async () => {
    const draw = (runbook: string) => <AlertInbox alerts={[one("a", { runbook })]} now={NOW} />;
    const { rerender } = render(draw("https://example.com/a"));
    press("a");
    expect((await screen.findByRole("link", { name: "What helps" })).getAttribute("href")).toBe(
      "https://example.com/a",
    );
    rerender(draw(" java\tscript:alert(1)"));
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("lends none of the sample's people to an app that gives its own alarms", async () => {
    render(<AlertInbox alerts={[one("a")]} actions={fakes()} now={NOW} />);
    await open("a");
    expect(screen.queryByRole("button", { name: "Give to" })).toBeNull();
    view(/^Mine/);
    expect(titles()).toEqual([]);
  });
});

testSectionContract(AlertInbox, {
  optional: { actions: undefined },
  data,
  // Only another tab, an open alarm or a question shows these.
  later: [
    ...data.people.map((person) => person.name),
    ...data.causes.map((cause) => cause.label),
    ...data.sleeps.map((sleep) => sleep.label),
    ...data.alerts.flatMap((alert) => [alert.source, ...alert.events.map((event) => event.text)]),
    data.labels.steps.sleep,
    data.labels.steps.reopen,
    "Certificate ends soon",
    "Receipts wait to be sent",
  ],
  changing: "[data-slot=local-time]",
});
