// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { PanelAttention } from "./panel-attention";
import * as data from "./panel-attention-data";
import { inOrder, momentOf, STAYS } from "./panel-attention-queue";

afterEach(cleanup);

const [hire, bike] = data.items as [data.Attention, data.Attention];

testSectionContract(PanelAttention, {
  // A page has many panels, and as many landmarks would be none.
  landmark: "none",
  looks: [
    { items: [] },
    { status: "loading" },
    { status: "error", onRetry: () => {} },
    { items: [hire], all: null },
  ],
  optional: { all: null },
  data,
  later: [
    // Behind the link and in what unfolds.
    ...(data.items.find(({ id }) => id === "batteries")?.objects ?? []).map(({ label }) => label),
    ...data.items.slice(5).flatMap(({ title, action }) => [title, action?.label, action?.name]),
    ...data.later.map(({ label }) => label),
  ].filter((one) => one !== undefined),
});

describe("PanelAttention", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const titles = () =>
    within(screen.getByRole("list", { name: "Needs you now" }))
      .getAllByRole("listitem")
      .filter((one) => one.dataset.key)
      .map((one) => one.dataset.key?.split(" ")[0]);
  const press = async (name: string | RegExp) =>
    act(async () => {
      fireEvent.click(screen.getByRole("button", { name }));
      await vi.advanceTimersByTimeAsync(0);
    });
  const wait = (ms: number) => act(async () => vi.advanceTimersByTimeAsync(ms));
  const said = async () => {
    await wait(700);
    return Array.from(document.querySelectorAll("[data-slot=announcer]"), (one) => one.textContent)
      .filter(Boolean)
      .join(" ");
  };
  const item = (id: string, more: Partial<data.Attention> = {}): data.Attention => ({
    id,
    title: `Task ${id}`,
    since: "2026-06-18T06:00:00Z",
    urgency: "today",
    action: { label: "Do it", name: `Do it: ${id}` },
    ...more,
  });

  it("puts the most urgent first, then what has waited longest, and shows five", () => {
    render(<PanelAttention />);
    expect(titles()).toEqual(["bike-14", "hire-2304", "workshop", "batteries", "refund-88"]);
    expect(screen.getByText("7 open")).toBeTruthy();
    expect(screen.getByRole("link", { name: "2 more" })).toBeTruthy();
    expect(inOrder([item("a"), item("b", { urgency: "now" })]).map(({ id }) => id)).toEqual([
      "b",
      "a",
    ]);
  });

  it("names each button with its object, and says why somebody may not do a step", () => {
    render(<PanelAttention />);
    expect(screen.getByRole("button", { name: "Send a reminder about bike 14" })).toBeTruthy();
    expect(screen.getByText("Only Ines can approve refunds")).toBeTruthy();
    expect(screen.getByRole("link", { name: "See the plan of the workshop" })).toBeTruthy();
  });

  it("marks a row as done, focuses the next one, and says how many are left", async () => {
    const onAct = vi.fn(async () => {});
    render(<PanelAttention items={[item("a"), item("b")]} onAct={onAct} />);
    screen.getByRole("button", { name: "Do it: a" }).focus();
    await press("Do it: a");
    expect(onAct).toHaveBeenCalledExactlyOnceWith("a");
    expect(titles()).toEqual(["a", "b"]);
    expect((document.activeElement as HTMLElement).dataset.key).toMatch(/^b /);
    expect(await said()).toBe("Done. 1 left");
    // Nobody can take it back, so no Undo is offered.
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
    await press("Do it: b");
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Needs you now" }));
    await wait(STAYS + 10);
    expect(screen.getByText("Nothing needs you")).toBeTruthy();
    expect(screen.getByText("Checked at 8:39 AM")).toBeTruthy();
  });

  it("leaves the focus with whoever has gone on while the answer was on its way", async () => {
    let done = () => {};
    const onAct = () => new Promise<void>((resolve) => (done = resolve));
    render(<PanelAttention items={[item("a"), item("b"), item("c")]} onAct={onAct} />);
    screen.getByRole("button", { name: "Do it: a" }).focus();
    await press("Do it: a");
    screen.getByRole("button", { name: "Do it: c" }).focus();
    await act(async () => done());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Do it: c" }));
  });

  it("does a step once, however often it is pressed", async () => {
    const onAct = vi.fn(() => new Promise<void>(() => {}));
    render(<PanelAttention items={[item("a")]} onAct={onAct} />);
    await press("Do it: a");
    await press("Do it: a");
    expect(onAct).toHaveBeenCalledOnce();
  });

  it("keeps a row whose step failed, says so in its place, and lets it be tried again", async () => {
    const onAct = vi.fn().mockRejectedValueOnce(new Error("503")).mockResolvedValue(undefined);
    render(<PanelAttention items={[item("a")]} onAct={onAct} />);
    await press("Do it: a");
    expect(screen.getByText(data.labels.failed)).toBeTruthy();
    expect(await said()).toBe(data.labels.failed);
    await press("Do it: a");
    const row = within(screen.getAllByRole("listitem")[0] as HTMLElement);
    expect(row.queryByText(data.labels.failed)).toBeNull();
    expect(row.getByText("Done")).toBeTruthy();
  });

  it("takes a no that is returned for one, and says why", async () => {
    const onAct = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, message: "The card has run out." })
      .mockResolvedValueOnce({ ok: false, canceled: true });
    render(<PanelAttention items={[item("a")]} onAct={onAct} />);
    await press("Do it: a");
    expect(screen.queryByText("Done")).toBeNull();
    expect(screen.getByText("The card has run out.")).toBeTruthy();
    expect(await said()).toBe("The card has run out.");
    // Called off at the question who is there: there is nothing to say.
    await press("Do it: a");
    expect(screen.getByRole("button", { name: "Do it: a" })).toBeTruthy();
    expect(screen.queryByText(data.labels.failed)).toBeNull();
    expect(await said()).not.toBe(data.labels.failed);
  });

  it("offers no second thing while the first is on its way, and says no failure of it", async () => {
    const onDismiss = vi.fn();
    render(
      <PanelAttention
        items={[item("a")]}
        onAct={() => new Promise(() => {})}
        onDismiss={onDismiss}
      />,
    );
    await press("Do it: a");
    await press("More for: Task a");
    const choice = screen.getByRole("menuitem", { name: "Not a problem" });
    expect(choice.getAttribute("aria-disabled")).toBe("true");
    await act(async () => void fireEvent.click(choice));
    expect(onDismiss).not.toHaveBeenCalled();
    expect(await said()).toBe("");
  });

  it("counts what is left when the answer comes, and not when the button was pressed", async () => {
    const answers: (() => void)[] = [];
    const onAct = () => new Promise<void>((resolve) => answers.push(resolve));
    render(<PanelAttention items={[item("a"), item("b"), item("c")]} onAct={onAct} />);
    screen.getByRole("button", { name: "Do it: a" }).focus();
    await press("Do it: a");
    await press("Do it: b");
    await act(async () => answers[1]?.());
    await act(async () => answers[0]?.());
    expect(await said()).toBe("Done. 1 left");
    expect((document.activeElement as HTMLElement).dataset.key).toMatch(/^c /);
  });

  it("opens a row again though the newer list doesn't have it yet", async () => {
    const [a, b] = [item("a"), item("b")];
    const page = (items: data.Attention[]) => (
      <PanelAttention items={items} onAct={() => {}} onUndo={() => {}} />
    );
    const { rerender } = render(page([a, b]));
    await press("Do it: a");
    rerender(page([b]));
    await press("Undo: Task a");
    expect(screen.getByRole("button", { name: "Do it: a" })).toBeTruthy();
    expect(screen.queryByText("By somebody else")).toBeNull();
    rerender(page([b]));
    expect(screen.queryByText("By somebody else")).toBeNull();
    // It is in the list again, and then somebody else is quicker.
    rerender(page([a, b]));
    rerender(page([b]));
    expect(screen.getByText("By somebody else")).toBeTruthy();
  });

  it("lets handled rows go after an Undo by keyboard too", async () => {
    render(<PanelAttention items={[item("a"), item("b")]} onAct={() => {}} onUndo={() => {}} />);
    await press("Do it: a");
    act(() => screen.getByRole("button", { name: "Undo: Task a" }).focus());
    await press("Undo: Task a");
    await press("Do it: b");
    await wait(STAYS + 10);
    expect(titles()).toEqual(["a"]);
  });

  it("leaves the focus with whoever has gone on while something is taken back", async () => {
    let done = () => {};
    const onUndo = () => new Promise<void>((resolve) => (done = resolve));
    render(<PanelAttention items={[item("a"), item("b")]} onAct={() => {}} onUndo={onUndo} />);
    await press("Do it: a");
    act(() => screen.getByRole("button", { name: "Undo: Task a" }).focus());
    await press("Undo: Task a");
    act(() => screen.getByRole("button", { name: "Do it: b" }).focus());
    await act(async () => done());
    await wait(100);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Do it: b" }));
  });

  it("takes a step back, at once and after its row has gone", async () => {
    const onUndo = vi.fn(async () => {});
    render(<PanelAttention items={[item("a"), item("b")]} onAct={() => {}} onUndo={onUndo} />);
    await press("Do it: a");
    await press("Undo: Task a");
    expect(onUndo).toHaveBeenLastCalledWith("a", "act");
    expect(screen.getByRole("button", { name: "Do it: a" })).toBeTruthy();
    await press("Do it: a");
    await act(async () => (document.activeElement as HTMLElement).blur());
    await wait(STAYS + 10);
    expect(titles()).toEqual(["b"]);
    await press("You handled 1");
    await press("Undo: Task a");
    expect(titles()).toEqual(["a", "b"]);
  });

  it("keeps new rows behind a button, and says how many there are at most once a minute", async () => {
    const [a, b] = [item("a"), item("b", { urgency: "now" })];
    const { rerender } = render(<PanelAttention items={[a]} />);
    rerender(<PanelAttention items={[a, b]} />);
    expect(titles()).toEqual(["a"]);
    expect(await said()).toBe("1 new thing needs you");
    rerender(<PanelAttention items={[a, b, item("c")]} />);
    await wait(6000);
    expect(await said()).toBe("");
    await wait(54_000);
    expect(await said()).toBe("2 new things need you");
    await press("2 new");
    expect(titles()).toEqual(["b", "a", "c"]);
  });

  it("shows new rows at once where nothing stands", () => {
    const { rerender } = render(<PanelAttention items={[]} />);
    rerender(<PanelAttention items={[item("a")]} />);
    expect(titles()).toEqual(["a"]);
  });

  it("says that somebody else was quicker, and takes no row away under a pointer", async () => {
    const [a, b] = [item("a"), item("b")];
    const { rerender } = render(<PanelAttention items={[a, b]} onAct={() => {}} />);
    const list = screen.getByRole("list", { name: "Needs you now" });
    fireEvent.pointerEnter(list, { pointerType: "mouse" });
    rerender(<PanelAttention items={[b]} onAct={() => {}} />);
    expect(screen.getByText("By somebody else")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Do it: a" })).toBeNull();
    await wait(60_000);
    expect(titles()).toEqual(["a", "b"]);
    fireEvent.pointerLeave(list, { pointerType: "mouse" });
    await wait(STAYS + 10);
    expect(titles()).toEqual(["b"]);
  });

  it("takes the same thing that comes up again for a new one", async () => {
    const { rerender } = render(<PanelAttention items={[item("a")]} onAct={() => {}} />);
    await press("Do it: a");
    await wait(STAYS + 10);
    rerender(<PanelAttention items={[item("a")]} onAct={() => {}} />);
    expect(screen.getByText("Nothing needs you")).toBeTruthy();
    rerender(
      <PanelAttention items={[item("a", { since: "2026-06-18T09:00:00Z" })]} onAct={() => {}} />,
    );
    expect(titles()).toEqual(["a"]);
  });

  it("knows a list that is empty from one that nobody could load", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<PanelAttention status="error" onRetry={onRetry} />);
    expect(screen.getByText(/Nobody knows what needs you/)).toBeTruthy();
    expect(screen.queryByText("Nothing needs you")).toBeNull();
    await press("Try again");
    expect(onRetry).toHaveBeenCalledOnce();
    // Rows that were there stay, with a word on their age.
    rerender(<PanelAttention items={[bike]} />);
    rerender(<PanelAttention items={[bike]} status="error" onRetry={onRetry} />);
    expect(titles()).toEqual(["bike-14"]);
    expect(screen.getByText(/This list is from 8:39 AM/)).toBeTruthy();
  });

  it("offers only what the page can do", () => {
    render(<PanelAttention items={[item("a")]} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("puts off until the hour that people mean, where they are", () => {
    // Thursday, 23:30 in Berlin.
    const now = Date.parse("2026-06-18T21:30:00Z");
    const of = (choice: data.Later) => momentOf(choice, now, "Europe/Berlin");
    expect(of({ id: "h", label: "", hours: 1 })).toBe("2026-06-18T22:30:00.000Z");
    expect(of({ id: "d", label: "", day: 1, at: "08:00" })).toBe("2026-06-19T06:00:00.000Z");
    expect(of({ id: "m", label: "", weekday: 1, at: "08:00" })).toBe("2026-06-22T06:00:00.000Z");
    // On a Thursday "Thursday" is the next one, and not a time that is over.
    expect(of({ id: "t", label: "", weekday: 4, at: "08:00" })).toBe("2026-06-25T06:00:00.000Z");
  });
});
