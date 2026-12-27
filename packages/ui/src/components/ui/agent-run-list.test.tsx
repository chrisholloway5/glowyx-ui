import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RunStatus } from "../../lib/run-status.js";
import {
  AgentRun,
  AgentRunActions,
  type AgentRunActionsProps,
  AgentRunList,
  type AgentRunListProps,
  type AgentRunProps,
  AgentRunStatus,
} from "./agent-run-list.js";

type Row = Partial<AgentRunProps> & { value: string };

function Runs({
  rows,
  actions,
  ...props
}: Partial<AgentRunListProps> & { rows: Row[]; actions?: AgentRunActionsProps }) {
  return (
    <AgentRunList label="Agents" locale="en-US" {...props}>
      {rows.map((row) => (
        <AgentRun key={row.value} title={row.value} status="running" {...row}>
          {actions && <AgentRunActions {...actions} />}
        </AgentRun>
      ))}
      <p>Nothing runs.</p>
    </AgentRunList>
  );
}

const run = (title: string) =>
  screen
    .getAllByRole("listitem")
    .find((item) =>
      item.querySelector("[data-slot=agent-run-title]")?.textContent?.startsWith(title),
    );
const order = () =>
  [...document.querySelectorAll("[data-slot=agent-run-title] > span:first-child")].map(
    (title) => title.textContent,
  );
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

const mixed: Row[] = [
  { value: "Done", status: "done" },
  { value: "Runs", status: "running" },
  { value: "Failed", status: "error" },
  { value: "Waits", status: "waiting" },
  { value: "Later", status: "pending" },
];

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-03-09T10:00:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("AgentRunList", () => {
  it("is a list with a name, whose runs say their state in words", () => {
    render(<Runs rows={mixed} />);
    expect(screen.getByRole("list", { name: "Agents" })).toBeVisible();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(run("Failed")).toHaveTextContent("Failed");
    expect(run("Waits")).toHaveTextContent("Waiting for you");
    expect(screen.queryByText("Nothing runs.")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps the order of the children, unless it sorts by attention", () => {
    const { rerender } = render(<Runs rows={mixed} />);
    expect(order()).toEqual(["Done", "Runs", "Failed", "Waits", "Later"]);
    rerender(<Runs rows={mixed} sort="attention" />);
    expect(order()).toEqual(["Waits", "Failed", "Runs", "Later", "Done"]);
  });

  it("moves no row while the focus is in the list", () => {
    const first: Row[] = [{ value: "A" }, { value: "B" }];
    const waits: Row[] = [{ value: "New", status: "error" }, { value: "A" }];
    const all: Row[] = [...waits, { value: "B", status: "waiting" }];
    const props = { sort: "attention", onValueChange: vi.fn() } as const;
    const { rerender } = render(<Runs rows={first} {...props} />);
    act(() => screen.getByRole("button", { name: "A Running" }).focus());
    rerender(<Runs rows={all} {...props} />);
    // What is new comes after them, so that nobody presses the wrong one.
    expect(order()).toEqual(["A", "B", "New"]);
    act(() => (document.activeElement as HTMLElement).blur());
    wait(100);
    expect(order()).toEqual(["B", "New", "A"]);
  });

  it("moves no row under the pointer", () => {
    const { rerender } = render(<Runs rows={[{ value: "A" }, { value: "B" }]} sort="attention" />);
    const list = screen.getByRole("list").parentElement as HTMLElement;
    fireEvent.pointerEnter(list);
    rerender(<Runs rows={[{ value: "A" }, { value: "B", status: "error" }]} sort="attention" />);
    expect(order()).toEqual(["A", "B"]);
    fireEvent.pointerLeave(list);
    expect(order()).toEqual(["B", "A"]);
  });

  it("puts helpers under their parent, folds them once all are done, and counts them", () => {
    const rows = (last: "running" | "done"): Row[] => [
      { value: "Helper 1", parentId: "Parent", status: "done" },
      { value: "Parent" },
      { value: "Helper 2", parentId: "Parent", status: last },
      { value: "Lost", parentId: "nobody" },
      { value: "Round", parentId: "Round" },
    ];
    const { rerender } = render(<Runs rows={rows("running")} />);
    const helpers = screen.getByRole("list", { name: "Parent" });
    expect(within(helpers).getAllByRole("listitem")).toHaveLength(2);
    expect(order()).toEqual(["Parent", "Helper 1", "Helper 2", "Lost", "Round"]);
    rerender(<Runs rows={rows("done")} />);
    expect(screen.queryByRole("list", { name: "Parent" })).toBeNull();
    const toggle = screen.getByRole("button", { name: "2 helpers, 2 done" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(screen.getByRole("list", { name: "Parent" })).toBeVisible();
  });

  it("doesn't hide that a helper further down is at work, or waits", () => {
    const rows = (status: RunStatus): Row[] => [
      { value: "Parent" },
      { value: "Helper", parentId: "Parent", status: "done" },
      { value: "Its helper", parentId: "Helper", status },
    ];
    const { rerender } = render(<Runs rows={rows("running")} />);
    const toggle = within(run("Parent") as HTMLElement).getAllByRole("button")[0] as HTMLElement;
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(toggle);
    expect(toggle).toHaveAccessibleName("1 helper, done");
    rerender(<Runs rows={rows("waiting")} />);
    // Folded by hand it stays, and says who is in there.
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAccessibleName("1 helper, done Waiting for you");
    fireEvent.click(toggle);
    expect(toggle).toHaveAccessibleName("1 helper, done");
  });

  it("brings up a run whose helper waits", () => {
    render(
      <Runs
        sort="attention"
        rows={[
          { value: "Failed", status: "error" },
          { value: "Parent" },
          { value: "Helper", parentId: "Parent", status: "waiting" },
        ]}
      />,
    );
    expect(order()).toEqual(["Parent", "Helper", "Failed"]);
  });

  it("opens a run by its title, and marks the open one", () => {
    const onValueChange = vi.fn();
    render(<Runs rows={[{ value: "A" }, { value: "B" }]} {...{ onValueChange }} />);
    const button = screen.getByRole("button", { name: "B Running" });
    fireEvent.click(button);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("B");
    expect(button).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "A Running" })).not.toHaveAttribute("aria-current");
  });

  it("is a link with href, or whatever render gives", () => {
    render(
      <Runs
        rows={[
          { value: "A", href: "/runs/a" },
          // biome-ignore lint/a11y/useAnchorContent: its title goes in
          { value: "B", render: <a href="/runs/b" data-router="" /> },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "A Running" })).toHaveAttribute("href", "/runs/a");
    expect(screen.getByRole("link", { name: "B Running" })).toHaveAttribute("data-router");
  });

  it("shows what isn't a run only while there is none", () => {
    render(<Runs rows={[]} />);
    expect(screen.getByText("Nothing runs.")).toBeVisible();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("announces who waits and what failed, both of them, and nothing else", () => {
    const at = (a: AgentRunProps["status"], b: AgentRunProps["status"]): Row[] => [
      { value: "Invoices", status: a },
      { value: "Report", status: b },
    ];
    const { rerender } = render(<Runs rows={at("waiting", "running")} />);
    const spoken = () => screen.getByRole("status").textContent;
    wait(600);
    expect(spoken()).toBe("");
    rerender(<Runs rows={at("running", "done")} />);
    wait(600);
    expect(spoken()).toBe("");
    rerender(<Runs rows={at("waiting", "done")} />);
    wait(200);
    rerender(<Runs rows={at("waiting", "error")} />);
    wait(600);
    expect(spoken()).toBe("Invoices needs you. Report failed.");
  });

  it("draws the rows on a server, with the time of what has ended", () => {
    const html = renderToString(
      <Runs
        rows={[
          {
            value: "A",
            status: "done",
            startedAt: "2026-03-09T09:00:00Z",
            endedAt: "2026-03-09T09:01:12Z",
          },
        ]}
      />,
    );
    expect(html).toContain("1m 12s");
  });
});

describe("AgentRun", () => {
  it("has a bar only when it is known how far it is", () => {
    const { rerender } = render(<Runs rows={[{ value: "A", progress: 40 }]} />);
    expect(screen.getByRole("progressbar", { name: "Progress of A" })).toHaveAttribute(
      "aria-valuenow",
      "40",
    );
    rerender(<Runs rows={[{ value: "A", progress: null }]} />);
    expect(screen.queryByRole("progressbar")).toBeNull();
    rerender(<Runs rows={[{ value: "A", progress: 100, status: "done" }]} />);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("says when there is no news, until there is some", () => {
    const { rerender } = render(<Runs rows={[{ value: "A", activity: "Reads" }]} />);
    wait(50_000);
    rerender(<Runs rows={[{ value: "A", activity: "Writes" }]} />);
    wait(50_000);
    expect(run("A")).not.toHaveTextContent("No news");
    wait(11_000);
    expect(run("A")).toHaveTextContent("No news for 1 min");
    wait(60_000);
    expect(run("A")).toHaveTextContent("No news for 2 min");
    rerender(<Runs rows={[{ value: "A", activity: "Sends" }]} />);
    expect(run("A")).not.toHaveTextContent("No news");
    // One that is over has no news to give.
    rerender(<Runs rows={[{ value: "A", activity: "Sends", status: "done" }]} />);
    wait(200_000);
    expect(run("A")).not.toHaveTextContent("No news");
  });

  it("doesn't take a very long staleAfter for none at all", () => {
    // A browser runs a timer at once that is longer than 24 days.
    render(<Runs staleAfter={Number.MAX_SAFE_INTEGER} rows={[{ value: "A" }]} />);
    wait(1000);
    expect(run("A")).not.toHaveTextContent("No news");
  });

  it("counts the silence from updatedAt", () => {
    render(<Runs staleAfter={30_000} rows={[{ value: "A", updatedAt: "2026-03-09T09:55:00Z" }]} />);
    wait(1);
    expect(run("A")).toHaveTextContent("No news for 5 min");
  });

  it("changes its activity at most once a second, but at once with a new state", () => {
    const { rerender } = render(<Runs rows={[{ value: "A", activity: "File 1" }]} />);
    wait(5);
    for (const file of [2, 3, 4]) {
      rerender(<Runs rows={[{ value: "A", activity: `File ${file}` }]} />);
      wait(50);
    }
    expect(run("A")).not.toHaveTextContent("File 4");
    wait(1000);
    expect(run("A")).toHaveTextContent("File 4");
    rerender(<Runs rows={[{ value: "A", activity: "Which one?", status: "waiting" }]} />);
    expect(run("A")).toHaveTextContent("Which one?");
  });

  it("shows figures, and what came out or went wrong", () => {
    render(
      <Runs
        rows={[
          {
            value: "A",
            status: "done",
            agent: "Bookkeeper",
            model: "Nova 3",
            tokens: 12_840,
            startedAt: Date.now() - 72_000,
            endedAt: Date.now(),
            result: "14 paid",
            error: "unseen",
          },
          { value: "B", status: "error", error: "No access", result: "unseen" },
        ]}
      />,
    );
    for (const text of ["Bookkeeper", "Nova 3", "12.8K tokens", "1m 12s", "14 paid"])
      expect(run("A")).toHaveTextContent(text);
    expect(screen.getByText("1 minute 12 seconds")).toHaveClass("sr-only");
    expect(run("B")).toHaveTextContent("No access");
    expect(screen.queryByText("unseen")).toBeNull();
  });
});

describe("AgentRunActions", () => {
  const actions = () => ({ onStop: vi.fn(), onRetry: vi.fn(), onAnswer: vi.fn() });
  const names = () =>
    screen.queryAllByRole("button").map((button) => button.textContent?.trim() ?? "");

  it("shows what fits the state, named by the run", () => {
    const all = actions();
    const { rerender } = render(<Runs rows={[{ value: "A" }]} actions={all} />);
    expect(screen.getByRole("button", { name: "Stop A" })).toBeVisible();
    for (const [status, expected] of [
      ["pending", ["Stop"]],
      ["waiting", ["Answer", "Stop"]],
      ["error", ["Try again"]],
      ["stopped", ["Try again"]],
      ["done", []],
    ] as const) {
      rerender(<Runs rows={[{ value: "A", status }]} actions={all} />);
      expect(names()).toEqual(expected);
    }
  });

  it("goes on saying Stopping until the state changes, and keeps the focus", async () => {
    vi.useRealTimers();
    const all = actions();
    const { rerender } = render(<Runs rows={[{ value: "A" }]} actions={all} />);
    await userEvent.click(screen.getByRole("button", { name: "Stop A" }));
    const button = screen.getByRole("button", { name: "Stopping A" });
    expect(button).toHaveAttribute("aria-busy", "true");
    await userEvent.click(button);
    expect(all.onStop).toHaveBeenCalledOnce();
    rerender(<Runs rows={[{ value: "A", activity: "Tidies up" }]} actions={all} />);
    expect(run("A")).toHaveTextContent("Stopping");
    rerender(<Runs rows={[{ value: "A", status: "stopped" }]} actions={all} />);
    expect(screen.getByRole("button", { name: "Try again A" })).toHaveFocus();
    rerender(<Runs rows={[{ value: "A", status: "running" }]} actions={all} />);
    expect(names()).toEqual(["Stop"]);
    rerender(<Runs rows={[{ value: "A", status: "done" }]} actions={all} />);
    // With no button left, the title has it.
    expect(document.activeElement).toHaveTextContent("A Done");
  });

  it("is busy while a promise runs", async () => {
    vi.useRealTimers();
    let end = () => {};
    const onRetry = vi.fn(() => new Promise<void>((resolve) => (end = resolve)));
    render(<Runs rows={[{ value: "A", status: "error" }]} actions={{ onRetry }} />);
    await userEvent.dblClick(screen.getByRole("button", { name: "Try again A" }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true");
    await act(async () => end());
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-busy");
  });
});

describe("AgentRunStatus", () => {
  it("says the state, seen or not, and takes a ref", () => {
    const ref = createRef<HTMLElement>();
    const { rerender } = render(<AgentRunStatus status="waiting" ref={ref} className="ms-2" />);
    expect(screen.getByText("Waiting for you")).toBeVisible();
    expect(ref.current).toHaveClass("ms-2");
    rerender(<AgentRunStatus status={"odd" as "done"} label="Noch nicht" showLabel={false} />);
    expect(screen.getByText("Noch nicht")).toHaveClass("sr-only");
  });
});
