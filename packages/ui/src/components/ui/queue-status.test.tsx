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
    fireEvent.click(screen.getAllByRole("button")[0] as Element);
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
