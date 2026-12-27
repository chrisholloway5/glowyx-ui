// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../../../packages/ui/test/a11y";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type AlertActions, AlertInbox } from "./alert-inbox";
import * as data from "./alert-inbox-data";
import {
  type Alert,
  type AlertGroup,
  gather,
  hasWoken,
  isAsleep,
  rowsOf,
  safeLink,
} from "./alert-inbox-rules";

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

  it("puts the gravest first, the woken last and the latest closed first", () => {
    const groups = gather([
      one("woken", { severity: "critical", sleepUntil: "2026-12-27T08:00:00Z" }),
      one("old", { firstAt: "2026-12-27T05:00:00Z" }),
      one("new"),
      one("grave", { severity: "critical", owner: data.me }),
      one("asleep", { sleepUntil: "2026-12-27T10:00:00Z" }),
      one("done", { status: "closed", lastAt: "2026-12-27T06:00:00Z" }),
      one("done2", { status: "closed" }),
    ]);
    const keys = (tab: Parameters<typeof rowsOf>[1]) =>
      rowsOf(groups, tab, "sam", NOW).map((group) => group.key);
    expect(keys("open")).toEqual(["grave", "new", "old", "woken"]);
    expect(keys("mine")).toEqual(["grave"]);
    expect(keys("asleep")).toEqual(["asleep"]);
    expect(keys("closed")).toEqual(["done2", "done"]);
  });

  it("links only to the web and to this site", () => {
    expect(safeLink("https://example.com/a")).toBe("https://example.com/a");
    expect(safeLink("/runbooks")).toBe("/runbooks");
    expect(safeLink("javascript:alert(1)")).toBeUndefined();
    expect(safeLink("//evil.example")).toBeUndefined();
    expect(safeLink("/\\evil.example")).toBeUndefined();
    expect(safeLink(undefined)).toBeUndefined();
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
    press("Reopen them");
    await settle();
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
      />,
    );
    await open("T");
    press("Take");
    await settle();
    expect(actions.take).toHaveBeenCalledWith(["a", "b"]);
    press("Give to");
    answer("Person", "dana");
    press("Give");
    await settle();
    expect(actions.give).toHaveBeenCalledWith({ ids: ["a", "b"], to: "dana" });
    press("Sleep");
    answer("For how long", "60");
    press("Put to sleep");
    await settle();
    const [{ until }] = vi.mocked(actions.sleep).mock.calls[0] as [{ until: Date }];
    expect(until.getTime() - Date.now()).toBeGreaterThan(3_500_000);
    expect(until.getTime() - Date.now()).toBeLessThan(3_700_000);
    press("Close");
    answer("Cause", "false");
    fireEvent.change(screen.getByLabelText("Note (if it helps)"), { target: { value: "a drill" } });
    press("Close alarm");
    await settle();
    expect(actions.close).toHaveBeenCalledWith({
      ids: ["a", "b"],
      cause: "false",
      note: "a drill",
    });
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
    expect(notice()).toContain("Not done. b is locked.");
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
    expect(screen.queryByRole("button", { name: "Reopen them" })).toBeNull();
  });

  it("asks to try again when the refusal gives no reason, and keeps the focus", async () => {
    const actions = fakes();
    actions.take = vi.fn(() => Promise.reject("no"));
    render(<AlertInbox alerts={[one("a")]} actions={actions} now={NOW} />);
    await open("a");
    (document.activeElement as HTMLElement | null)?.blur();
    press("Take");
    await settle();
    expect(notice()).toContain("Not done. Try again.");
    expect(document.activeElement).not.toBe(document.body);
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
    expect(actions.take).toHaveBeenCalledWith(["a"]);
  });

  it("has no axe violations, also with an alarm open", async () => {
    render(<AlertInbox />);
    await open("Payment errors");
    await expectNoA11yViolations(document.body);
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
    "Certificate ends soon",
    "Receipts wait to be sent",
  ],
  changing: "[data-slot=local-time]",
});
