import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentPlanTask, AgentPlanTaskStatus } from "../../lib/agent-plan-tasks.js";
import {
  AgentPlan,
  AgentPlanActions,
  AgentPlanHeader,
  AgentPlanItem,
  AgentPlanList,
  type AgentPlanProps,
} from "./agent-plan.js";

const task = (title: string, status: AgentPlanTaskStatus = "pending"): AgentPlanTask => ({
  id: title.toLowerCase(),
  title,
  status,
});
const three = [task("Read", "done"), task("Write", "running"), task("Test")];
const many = (present: number, count = 14) =>
  Array.from({ length: count }, (_, i) =>
    task(`Task ${i + 1}`, i < present ? "done" : i === present ? "running" : "pending"),
  );

const rows = () => within(screen.getByRole("list")).getAllByRole("listitem");
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const titles = () => screen.getAllByRole<HTMLInputElement>("textbox").map(({ value }) => value);

/** Keeps the tasks, as an app does. */
function Owner({ items: first, onItemsChange, ...props }: AgentPlanProps) {
  const [items, setItems] = useState(first ?? []);
  return (
    <AgentPlan
      items={items}
      onItemsChange={(next) => {
        onItemsChange?.(next);
        setItems(next);
      }}
      {...props}
    />
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("AgentPlan", () => {
  it("lists the tasks with their states in words, and how many are done", () => {
    render(<AgentPlan items={three} label="Launch" />);
    expect(screen.getByRole("group", { name: "Launch" })).toHaveAttribute("data-status", "running");
    expect(rows().map((row) => row.textContent)).toEqual([
      "Read Done",
      "Write Running",
      "Test Pending",
    ]);
    expect(rows()[1]).toHaveAttribute("aria-current", "step");
    const bar = screen.getByRole("progressbar", { name: "Launch" });
    expect(bar).toHaveAttribute("aria-valuetext", "1 of 3");
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("folds, and tells its owner", async () => {
    const onOpenChange = vi.fn();
    render(<AgentPlan items={three} onOpenChange={onOpenChange} />);
    await userEvent.click(button(/^Plan/));
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    expect(button(/^Plan/)).toHaveAttribute("aria-expanded", "false");
  });

  it("draws parts of a task, notes and a list of your own", () => {
    render(
      <>
        <AgentPlan
          items={[
            { ...task("Write", "running"), note: "Two files", items: [task("Intro", "done")] },
          ]}
        />
        <AgentPlan label="Own">
          <AgentPlanHeader>My own words</AgentPlanHeader>
          <AgentPlanList>
            <AgentPlanItem title="Ship" status="waiting" />
          </AgentPlanList>
        </AgentPlan>
      </>,
    );
    expect(screen.getByText("Two files")).toBeVisible();
    expect(screen.getByText("Intro").closest("ol")?.closest("li")).toHaveTextContent(/^Write/);
    const own = screen.getByRole("group", { name: "Own" });
    expect(within(own).getByRole("button")).toHaveAccessibleName("My own words");
    expect(within(own).getByRole("listitem")).toHaveTextContent("Ship Waiting for you");
  });

  describe("a plan that is rewritten", () => {
    it("keeps a dropped task as skipped, doesn't count it, and says so", () => {
      vi.useFakeTimers();
      const { rerender } = render(<AgentPlan items={three} />);
      const kept = rows()[1];
      rerender(<AgentPlan items={[task("Write", "running"), task("Ship")]} />);
      // The first one was done, so it still is.
      rerender(
        <AgentPlan items={[task("Read", "done"), task("Write", "running"), task("Ship")]} />,
      );
      expect(rows().map((row) => row.textContent)).toEqual([
        "Read Done",
        "Write Running",
        "Test Skipped",
        "Ship Pending",
      ]);
      expect(rows()[1]).toBe(kept);
      expect(screen.getByText("1 of 3")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(600));
      expect(screen.getAllByRole("status")[1]).toHaveTextContent("Skipped: Test");
    });

    it("says when a finished task begins again", () => {
      const { rerender } = render(<AgentPlan items={three} />);
      rerender(<AgentPlan items={[task("Read", "running"), task("Write"), task("Test")]} />);
      expect(rows()[0]).toHaveTextContent(/Again/);
      expect(rows()[1]).not.toHaveTextContent(/Again/);
    });

    it("tells of finished tasks once, and not of those that were when it came", () => {
      vi.useFakeTimers();
      const { rerender } = render(<AgentPlan items={three} />);
      const said = () =>
        screen
          .getAllByRole("status")
          .map((it) => it.textContent)
          .join("");
      act(() => vi.advanceTimersByTime(600));
      expect(said()).toBe("");
      const next = [task("Read", "done"), task("Write", "done"), task("Test", "running")];
      rerender(<AgentPlan items={next} />);
      act(() => vi.advanceTimersByTime(600));
      expect(said()).toBe("Done: Write");
      act(() => vi.advanceTimersByTime(6000));
      rerender(<AgentPlan items={[...next]} />);
      act(() => vi.advanceTimersByTime(600));
      expect(said()).toBe("");
    });
  });

  it("folds a long plan round the present task", async () => {
    render(<AgentPlan items={many(6)} />);
    expect(rows()).toHaveLength(7);
    expect(rows()[0]).toHaveTextContent(/^Task 5/);
    await userEvent.click(button("Show 4 earlier"));
    expect(rows()[0]).toHaveTextContent(/^Task 1 Done/);
    expect(button("Hide earlier")).toHaveFocus();
    await userEvent.click(button("Show 3 more"));
    expect(rows()).toHaveLength(14);
  });

  describe("a draft", () => {
    const draft = [task("Read"), task("Write"), task("Test")];

    it("shows all of itself, and starts with the tasks that have a title", async () => {
      const onApprove = vi.fn();
      const items = [...many(-1, 9), task("  ")];
      render(<AgentPlan status="draft" items={items} onApprove={onApprove} />);
      expect(rows()).toHaveLength(10);
      expect(screen.getByText("10 tasks")).toBeInTheDocument();
      expect(screen.queryByRole("progressbar")).toBeNull();
      await userEvent.click(button("Start"));
      expect(onApprove).toHaveBeenCalledExactlyOnceWith(items.slice(0, 9));
    });

    it("is busy while it starts, and says why it didn't", async () => {
      let fail = (_: Error) => {};
      const onApprove = vi.fn(() => new Promise((_, reject) => (fail = reject)));
      render(<Owner status="draft" editable items={draft} onApprove={onApprove} />);
      await userEvent.click(button("Start"));
      await userEvent.click(button("Start"));
      expect(onApprove).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("textbox")).toBeNull();
      await act(async () => fail(new Error("No connection.")));
      expect(screen.getByRole("alert")).toHaveTextContent("No connection.");
      expect(button("Start")).toBeEnabled();
      expect(titles()).toHaveLength(3);
    });

    it("has words of its own when it gives no reason", async () => {
      render(<AgentPlan status="draft" items={draft} onApprove={() => Promise.reject()} />);
      await userEvent.click(button("Start"));
      expect(screen.getByRole("alert")).toHaveTextContent("The plan couldn’t be started.");
    });

    it("can be changed: titles, new tasks and fewer", async () => {
      const onItemsChange = vi.fn();
      render(<Owner status="draft" editable items={draft} onItemsChange={onItemsChange} />);
      await userEvent.type(screen.getByRole("textbox", { name: "Task 1" }), "!{Enter}");
      expect(screen.getByRole("textbox", { name: "Task 2" })).toHaveFocus();
      await userEvent.keyboard("Plan");
      expect(titles()).toEqual(["Read!", "Plan", "Write", "Test"]);
      await userEvent.click(button("Add a task"));
      expect(screen.getByRole("textbox", { name: "Task 5" })).toHaveFocus();
      // An empty one goes with Backspace, and the focus goes back.
      await userEvent.keyboard("{Backspace}");
      expect(screen.getByRole("textbox", { name: "Task 4" })).toHaveFocus();
      await userEvent.click(button("Remove Plan"));
      expect(button("Remove Write")).toHaveFocus();
      const last = onItemsChange.mock.lastCall?.[0] as AgentPlanTask[];
      expect(last.map(({ title }) => title)).toEqual(["Read!", "Write", "Test"]);
      expect(last[0]?.id).toBe("read");
    });

    it("keeps the tasks itself with defaultItems, and leaves the focus on Add when none is left", async () => {
      render(<AgentPlan status="draft" editable defaultItems={[task("Read")]} />);
      await userEvent.click(button("Remove Read"));
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(button("Add a task")).toHaveFocus();
    });

    it("moves a task by a button, which keeps the focus, and says where to", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      render(<Owner status="draft" editable items={draft} />);
      const down = button("Move Read down");
      await userEvent.click(down);
      expect(titles()).toEqual(["Write", "Read", "Test"]);
      expect(down).toHaveFocus();
      act(() => vi.advanceTimersByTime(600));
      expect(screen.getByText("Read, moved to 2 of 3")).toBeInTheDocument();
      await userEvent.click(down);
      expect(down).toHaveAttribute("aria-disabled", "true");
      expect(down).toHaveFocus();
    });

    it("shows the note of a task, and that it begins again, beside its field", () => {
      const noted = { ...task("Read"), note: "Two files" };
      const { rerender } = render(<AgentPlan editable items={[task("Read", "done")]} />);
      rerender(<AgentPlan editable items={[noted]} />);
      expect(titles()).toEqual(["Read"]);
      expect(rows()[0]).toHaveTextContent("Again");
      expect(rows()[0]).toHaveTextContent("Two files");
    });

    it("doesn't lose tasks to a Backspace that is held down", async () => {
      render(<Owner status="draft" editable items={[task("Read"), task("ab")]} />);
      await userEvent.click(screen.getByRole("textbox", { name: "Task 2" }));
      await userEvent.keyboard("{Backspace>5/}");
      expect(titles()).toEqual(["Read", ""]);
      // Pressed again, it takes the empty one away, and goes to the end of the one before.
      await userEvent.keyboard("{Backspace}!");
      expect(titles()).toEqual(["Read!"]);
    });

    it("makes one line of what is pasted, at once also of a long row of spaces", () => {
      render(<Owner status="draft" editable items={[task("Read")]} />);
      const spaces = " ".repeat(100_000);
      const began = performance.now();
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: `Read${spaces}all \n of it` },
      });
      expect(performance.now() - began).toBeLessThan(1000);
      expect(titles()).toEqual([`Read${spaces}all of it`]);
    });

    it("goes to the next task when the first one is taken away", async () => {
      render(<Owner status="draft" editable items={[task(""), task("Write")]} />);
      await userEvent.click(screen.getByRole("textbox", { name: "Task 1" }));
      await userEvent.keyboard("{Backspace}");
      expect(screen.getByRole("textbox", { name: "Task 1" })).toHaveFocus();
    });

    it.each([
      ["goes to a new task that its owner takes later", ""],
      ["but not when people are in another place by then", "Message"],
    ])("%s", async (_, elsewhere) => {
      const onItemsChange = vi.fn();
      const page = (items: readonly AgentPlanTask[]) => (
        <>
          <AgentPlan status="draft" editable items={items} onItemsChange={onItemsChange} />
          <input aria-label="Message" />
        </>
      );
      const { rerender } = render(page(draft));
      await userEvent.type(screen.getByRole("textbox", { name: "Task 1" }), "{Enter}");
      expect(screen.getByRole("textbox", { name: "Task 1" })).toHaveFocus();
      if (elsewhere) screen.getByRole("textbox", { name: elsewhere }).focus();
      rerender(page(onItemsChange.mock.lastCall?.[0]));
      expect(screen.getByRole("textbox", { name: elsewhere || "Task 2" })).toHaveFocus();
    });

    it("has no history: a task that goes is gone", () => {
      const { rerender } = render(<AgentPlan status="draft" items={draft} />);
      rerender(<AgentPlan status="draft" items={draft.slice(1)} />);
      rerender(<AgentPlan status="running" items={draft.slice(2)} />);
      expect(rows()).toHaveLength(1);
    });
  });

  it("changes only what hasn't begun once it runs", async () => {
    const onItemsChange = vi.fn();
    const items = [task("Read", "done"), task("A"), task("Write", "running"), task("B")];
    render(<Owner editable items={items} onItemsChange={onItemsChange} />);
    expect(titles()).toEqual(["A", "B"]);
    // They change places, and what has begun keeps its own.
    await userEvent.click(button("Move B up"));
    const next = onItemsChange.mock.lastCall?.[0] as AgentPlanTask[];
    expect(next.map(({ title }) => title)).toEqual(["Read", "B", "Write", "A"]);
    // Taken out by hand, it doesn't stay as skipped.
    await userEvent.click(button("Remove B"));
    expect(rows()).toHaveLength(3);
  });

  it("opens the rest when a task is moved there, and keeps the focus on it", async () => {
    render(<Owner editable items={many(0)} />);
    const down = button("Move Task 7 down");
    await userEvent.click(down);
    expect(titles()[6]).toBe("Task 7");
    expect(down).toHaveFocus();
  });

  describe("a bar", () => {
    const done = three.map((it) => ({ ...it, status: "done" as const }));

    it("shows the present task in one line, and opens", async () => {
      render(<AgentPlan variant="bar" items={three} />);
      expect(screen.queryByRole("list")).toBeNull();
      await userEvent.click(button("Write 1 of 3"));
      expect(button("Plan 1 of 3")).toHaveFocus();
      expect(rows()).toHaveLength(3);
    });

    it("says that all is done, and goes after five seconds", () => {
      vi.useFakeTimers();
      const { container, rerender } = render(<AgentPlan variant="bar" items={three} />);
      rerender(<AgentPlan variant="bar" items={done} />);
      expect(button("All 3 tasks are done")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(4900));
      expect(container.firstChild).not.toHaveAttribute("data-gone");
      act(() => vi.advanceTimersByTime(200));
      expect(container.firstChild).toHaveAttribute("data-gone");
      rerender(<AgentPlan variant="bar" items={three} />);
      expect(container.firstChild).not.toHaveAttribute("data-gone");
    });

    it("stays while it has the focus, while it is open, and when it came with the end", () => {
      vi.useFakeTimers();
      const { container, rerender } = render(<AgentPlan variant="bar" items={three} />);
      button(/^Write/).focus();
      rerender(<AgentPlan variant="bar" items={done} />);
      act(() => vi.advanceTimersByTime(9000));
      expect(container.firstChild).not.toHaveAttribute("data-gone");
      rerender(<AgentPlan variant="bar" items={done} open />);
      act(() => button(/^Plan/).blur());
      act(() => vi.advanceTimersByTime(9000));
      expect(container.firstChild).not.toHaveAttribute("data-gone");
      rerender(<AgentPlan key="new" variant="bar" items={done} />);
      act(() => vi.advanceTimersByTime(9000));
      expect(container.firstChild).not.toHaveAttribute("data-gone");
    });
  });

  it("tells who forgot the root", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<AgentPlanActions />)).toThrow("must be inside an AgentPlan");
  });
});
