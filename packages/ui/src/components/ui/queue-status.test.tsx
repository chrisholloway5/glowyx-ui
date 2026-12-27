import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { type QueueState, QueueStatus, type QueueStatusOwnProps } from "./queue-status.js";

const queue = (id: string, part: Partial<QueueState> = {}): QueueState => ({
  id,
  label: `Queue ${id}`,
  waiting: 0,
  agents: { free: 2, busy: 0, away: 0 },
  ...part,
});
const late = { waiting: 3, longest: "2026-05-04T09:52:00Z", target: 5 };
const view = (queues: QueueState[], props: Partial<QueueStatusOwnProps> = {}) => (
  <QueueStatus queues={queues} locale="en-US" {...props} />
);
const names = () =>
  screen.getAllByRole("listitem").map((li) => li.querySelector("strong")?.textContent);

describe("QueueStatus", () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date("2026-05-04T10:00:00Z") }));
  afterEach(() => void vi.useRealTimers());

  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(<QueueStatus ref={ref} className="opacity-50" queues={[]} />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(view([queue("a")]))).toContain("Queue a");
  });

  it("has no axe violations", async () => {
    vi.useRealTimers();
    render(view([queue("a", late), queue("b")], { onQueueClick: () => {} }));
    await expectNoA11yViolations(document.body);
  });

  it("reads one row as one sentence", () => {
    render(view([queue("a", late)]));
    expect(screen.getByRole("listitem")).toHaveTextContent(
      "Queue a, 3 waiting, the first for 8 minutes, target 5, 2 free, Over target",
    );
  });

  it("puts the worst first and names each state", () => {
    render(
      view([
        queue("calm"),
        queue("closed", { agents: { free: 0, busy: 0, away: 0 } }),
        queue("near", { waiting: 1, longest: "2026-05-04T09:56:00Z", target: 5 }),
        queue("over", late),
        queue("none", { waiting: 1, agents: { free: 0, busy: 2, away: 0 } }),
      ]),
    );
    expect(names()).toEqual([
      "Queue none",
      "Queue over",
      "Queue near",
      "Queue calm",
      "Queue closed",
    ]);
    expect(screen.getByText("Nobody free")).toBeInTheDocument();
    expect(screen.getByText("Near target")).toBeInTheDocument();
    expect(screen.getByText("Closed")).toBeInTheDocument();
  });

  it("holds the order for ten seconds and while the focus is in it", async () => {
    const props = { onQueueClick: () => {} };
    const next = [queue("a"), queue("b", late)];
    const { rerender } = render(view([queue("a", late), queue("b")], props));
    await act(async () => {});
    await passTime(5000, 1000);
    rerender(view(next, props));
    expect(names()).toEqual(["Queue a", "Queue b"]);
    fireEvent.focus(screen.getAllByRole("button")[0] as Element);
    await passTime(15_000, 1000);
    expect(names()).toEqual(["Queue a", "Queue b"]);
    fireEvent.blur(screen.getAllByRole("button")[0] as Element);
    expect(names()).toEqual(["Queue b", "Queue a"]);
  });

  it("says when its data are old", () => {
    render(view([queue("a")], { updatedAt: "2026-05-04T09:56:00Z" }));
    expect(screen.getByText("No news for 4 min")).toBeInTheDocument();
  });

  it("goes to the first row when the one with the focus goes", async () => {
    const props = { onQueueClick: () => {} };
    const { rerender } = render(view([queue("a"), queue("b")], props));
    screen.getAllByRole("button")[1]?.focus();
    rerender(view([queue("a")], props));
    expect(screen.getByRole("button")).toHaveFocus();
  });

  it("hydrates for a German reader without a mismatch, and then writes as they do", async () => {
    vi.useRealTimers();
    const html = renderToString(<QueueStatus queues={[queue("a", { waiting: 1840 })]} />);
    expect(html).toContain("1,840 waiting");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    onTestFinished(() => container.remove());
    // What is asked without a language comes out German, as in that reader's browser.
    const Original = Intl.NumberFormat;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const onRecoverableError = vi.fn();
    let root: Root | undefined;
    // Else its clock would go on in the tests after this one.
    onTestFinished(() => act(() => root?.unmount()));
    await act(async () => {
      root = hydrateRoot(container, <QueueStatus queues={[queue("a", { waiting: 1840 })]} />, {
        onRecoverableError,
      });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container).toHaveTextContent("1.840 waiting");
    vi.restoreAllMocks();
  });

  it("sorts anew after ten seconds, and tells which row was pressed", async () => {
    const onQueueClick = vi.fn();
    const { rerender } = render(view([queue("a", late), queue("b")], { onQueueClick }));
    await act(async () => {});
    rerender(view([queue("a"), queue("b", late)], { onQueueClick }));
    expect(names()).toEqual(["Queue a", "Queue b"]);
    await passTime(11_000, 1000);
    expect(names()).toEqual(["Queue b", "Queue a"]);
    const [first] = screen.getAllByRole("button");
    // Else it would send a form around it.
    expect(first).toHaveAttribute("type", "button");
    fireEvent.click(first as Element);
    expect(onQueueClick).toHaveBeenCalledWith("b");
  });

  it("puts a queue that has just come below the others while a pointer is there", () => {
    const { rerender } = render(view([queue("a", late), queue("b")]));
    const list = screen.getByRole("list").parentElement as HTMLElement;
    fireEvent.pointerEnter(list);
    const none = queue("c", { waiting: 9, agents: { free: 0, busy: 1, away: 0 } });
    rerender(view([none, queue("a", late), queue("b")]));
    expect(names()).toEqual(["Queue a", "Queue b", "Queue c"]);
    fireEvent.pointerLeave(list);
    expect(names()[0]).toBe("Queue c");
  });

  it("calls no queue closed in which somebody waits", () => {
    render(view([queue("a"), queue("b", { waiting: 4, agents: { free: 0, busy: 0, away: 0 } })]));
    expect(names()[0]).toBe("Queue b");
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("Nobody free");
    expect(screen.queryByText("Closed")).toBeNull();
  });

  it("has a shape and a mark for each state, and ends near the target where over it begins", () => {
    const none = { free: 0, busy: 0, away: 0 };
    const waits = (longest: string) => ({ waiting: 1, longest, target: 5 });
    const { container } = render(
      view(
        [
          queue("none", { ...late, agents: none }),
          queue("over", waits("2026-05-04T09:54:00Z")),
          queue("just", waits("2026-05-04T09:55:00Z")),
          queue("near", waits("2026-05-04T09:56:00Z")),
          queue("calm", waits("2026-05-04T09:57:00Z")),
          queue("closed", { agents: none }),
        ],
        { sort: "data" },
      ),
    );
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.getAttribute("data-level"))).toEqual([
      ...["nobody", "over", "near", "near", "calm", "closed"],
    ]);
    const shapes = [...container.querySelectorAll("svg")].map((icon) => icon.innerHTML);
    expect(new Set(shapes).size).toBe(5);
  });

  it("puts whoever has waited longest first among equals", () => {
    const more = { ...late, longest: "2026-05-04T09:40:00Z" };
    render(view([queue("a"), queue("b", late), queue("c", more), queue("d", { target: 5 })]));
    expect(names()).toEqual(["Queue c", "Queue b", "Queue a", "Queue d"]);
  });

  it("says how long the first has waited only when somebody waits and it is known", () => {
    render(
      view([
        queue("a", { waiting: 0, longest: late.longest }),
        queue("b", { waiting: 3, longest: null }),
        queue("c", { waiting: 1, longest: "2026-05-04T09:58:30Z" }),
        queue("d", { waiting: 2, longest: "2026-05-04T10:00:30Z", target: 1 }),
      ]),
    );
    const said = (name: string) => {
      const item = screen.getByText(name).closest("li") as HTMLElement;
      return item.querySelector("[data-slot=queue-status-facts]")?.textContent;
    };
    expect(said("Queue a")).toBe(", Nobody waits, 2 free");
    expect(said("Queue b")).toBe(", 3 waiting, 2 free");
    expect(said("Queue c")).toBe(", 1 waiting, the first for 1 minute, 2 free");
    // The server's clock may be a little ahead.
    expect(said("Queue d")).toBe(", 2 waiting, the first for 0 minutes, target 1, 2 free");
  });

  it("sorts at once when one queue takes the place of another", () => {
    const { rerender } = render(view([queue("a", late), queue("b")]));
    rerender(view([queue("b"), queue("c", late)]));
    expect(names()).toEqual(["Queue c", "Queue b"]);
  });

  it("makes no link of an address that runs a script", () => {
    const getHref = (id: string) => (id === "a" ? " java\nscript:alert(1)" : `#${id}`);
    render(view([queue("a"), queue("b")], { getHref }));
    expect(names()).toHaveLength(2);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link")).toHaveAttribute("href", "#b");
  });

  it("keeps the order of the data when asked to, and links each queue", () => {
    const getHref = (id: string) => `#${id}`;
    const { container, rerender } = render(
      view([queue("a"), queue("b", late)], { sort: "data", getHref, updatedAt: Date.now() }),
    );
    expect(names()).toEqual(["Queue a", "Queue b"]);
    expect(screen.getAllByRole("link")[1]).toHaveAttribute("href", "#b");
    expect(screen.queryByRole("button")).toBeNull();
    expect(container).not.toHaveTextContent("No news");
    rerender(view([queue("a")]));
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("holds the order until both the pointer and the focus have gone", () => {
    const props = { onQueueClick: () => {} };
    const { container, rerender } = render(view([queue("a", late), queue("b")], props));
    const root = container.firstElementChild as HTMLElement;
    fireEvent.pointerEnter(root);
    const [first, second] = screen.getAllByRole("button");
    act(() => first?.focus());
    act(() => second?.focus());
    rerender(view([queue("a", late), queue("b"), queue("c", { ...late, waiting: 9 })], props));
    act(() => second?.blur());
    expect(names()).toEqual(["Queue a", "Queue b", "Queue c"]);
    act(() => first?.focus());
    fireEvent.pointerLeave(root);
    act(() => second?.focus());
    expect(names()).toEqual(["Queue a", "Queue b", "Queue c"]);
    act(() => second?.blur());
    expect(names()).toEqual(["Queue a", "Queue c", "Queue b"]);
  });

  it("lets the page listen too", () => {
    const heard = { onFocus: vi.fn(), onBlur: vi.fn(), onPointerEnter: vi.fn() };
    const { container } = render(<QueueStatus queues={[queue("a")]} {...heard} />);
    const root = container.firstElementChild as HTMLElement;
    act(() => root.focus());
    fireEvent.pointerEnter(root);
    act(() => root.blur());
    for (const each of Object.values(heard)) expect(each).toHaveBeenCalledTimes(1);
  });
});
