import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, Fragment, type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Reasoning,
  ReasoningContent,
  type ReasoningContentProps,
  type ReasoningProps,
  ReasoningTrigger,
  type ReasoningTriggerProps,
} from "./reasoning.js";

const START = Date.parse("2026-12-24T09:00:00Z");

interface ThoughtProps extends ReasoningProps {
  trigger?: ReasoningTriggerProps;
  /** What the content gets. The name `content` is taken by HTML. */
  thoughts?: ReasoningContentProps;
}
/** Some thoughts, in English whatever the computer speaks. */
const Thought = ({
  trigger,
  thoughts,
  children = "The boat is faster.",
  ...props
}: ThoughtProps) => (
  <Reasoning {...props}>
    <ReasoningTrigger locale="en" {...trigger} />
    <ReasoningContent {...thoughts}>{children}</ReasoningContent>
  </Reasoning>
);
const Own = () => <p>Mine</p>;

const line = () => screen.getByRole("button");
const isOpen = () => line().getAttribute("aria-expanded") === "true";
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Reasoning", () => {
  it("is one line with its time, and holds nothing else until somebody opens it", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { container } = render(<Thought duration={12_400} onOpenChange={onOpenChange} />);
    expect(line()).toHaveAccessibleName("Thought for 12 seconds");
    expect(line().querySelector("[aria-hidden]:not(svg,[data-slot])")).toHaveTextContent(
      "Thought for 12s",
    );
    expect(isOpen()).toBe(false);
    expect(container).not.toHaveTextContent("The boat is faster.");
    await user.click(line());
    expect(isOpen()).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: "trigger-press" }),
    );
    expect(screen.getByRole("group", { name: "Thought for 12 seconds" })).toHaveTextContent(
      "The boat is faster.",
    );
    await expectNoA11yViolations(container);
  });

  it("says how it stands", () => {
    const { rerender } = render(<Thought status="running" />);
    expect(line()).toHaveAccessibleName("Thinking");
    for (const status of ["pending", "waiting"] as const) {
      rerender(<Thought status={status} />);
      expect(line()).toHaveAccessibleName("Thinking");
    }
    for (const status of ["stopped", "error"] as const) {
      rerender(<Thought status={status} duration={9000} />);
      expect(line()).toHaveAccessibleName("Stopped thinking");
    }
    rerender(<Thought />);
    expect(line()).toHaveAccessibleName("Thought about it");
    rerender(<Thought duration={400} />);
    expect(line()).toHaveAccessibleName("Thought about it");
  });

  it("speaks another language", () => {
    const labels = {
      thinking: "Denkt nach",
      done: (time: string | null) => (time ? `Dachte ${time} nach` : "Dachte nach"),
      stopped: "Abgebrochen",
    };
    const own = { labels, trigger: { locale: "de" } };
    const { rerender } = render(<Thought {...own} status="running" />);
    expect(line()).toHaveAccessibleName("Denkt nach");
    rerender(<Thought {...own} duration={12_000} />);
    expect(line()).toHaveAccessibleName("Dachte 12 Sekunden nach");
    rerender(<Thought {...own} status="stopped" />);
    expect(line()).toHaveAccessibleName("Abgebrochen");
  });

  it("takes words of the app's own, and puts the time behind them", () => {
    const { rerender } = render(
      <Thought duration={12_000} trigger={{ children: "Compared the ferries" }} />,
    );
    expect(line()).toHaveAccessibleName("Compared the ferries, 12 seconds");
    expect(slot("reasoning-time")).toHaveTextContent("12s");
    rerender(
      <Thought duration={12_000} trigger={{ children: "Compared the ferries" }} status="running" />,
    );
    expect(line()).toHaveAccessibleName("Compared the ferries");
  });

  it("is a button only if there is something to open", () => {
    const html = (children: ReactNode) =>
      renderToString(
        <Reasoning duration={12_000}>
          <ReasoningTrigger locale="en" />
          {children}
        </Reasoning>,
      );
    const none: ReactNode[] = [
      null,
      <ReasoningContent key="1" />,
      <ReasoningContent key="1">{""}</ReasoningContent>,
    ];
    const some: ReactNode[] = [
      <ReasoningContent key="1">A</ReasoningContent>,
      <Fragment key="1">
        <ReasoningContent>
          <Own />
        </ReasoningContent>
      </Fragment>,
      <Own key="1" />,
    ];
    for (const children of none) {
      expect(html(children)).not.toContain("<button");
      expect(html(children)).not.toContain("chevron");
      expect(html(children)).toContain("Thought for 12s");
    }
    for (const children of some) expect(html(children)).toContain("<button");
  });

  it("hands props, classes and refs to its own elements", () => {
    const root = createRef<HTMLDivElement>();
    const trigger = createRef<HTMLElement>();
    const content = createRef<HTMLDivElement>();
    render(
      <Reasoning ref={root} id="thoughts" variant="card" size="sm" defaultOpen className="my-4">
        <ReasoningTrigger ref={trigger} icon={null} data-testid="line" className="px-6" />
        <ReasoningContent ref={content} className="mt-9">
          <p>First</p>
        </ReasoningContent>
      </Reasoning>,
      { wrapper: StrictMode },
    );
    expect(root.current).toHaveAttribute("id", "thoughts");
    expect(root.current).toHaveClass("my-4", "border");
    expect(root.current).toHaveAttribute("data-size", "sm");
    expect(trigger.current).toBe(screen.getByTestId("line"));
    expect(trigger.current).toHaveClass("px-6");
    expect(slot("reasoning-icon")).toBeNull();
    expect(content.current).toHaveClass("mt-9");
    expect(content.current).toHaveTextContent("First");
  });

  it("says what a part misses when it stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ReasoningTrigger />)).toThrow(
      "Glowyx UI: ReasoningTrigger must be used inside a Reasoning.",
    );
    expect(() => render(<ReasoningContent>A</ReasoningContent>)).toThrow(
      "Glowyx UI: ReasoningContent must be used inside a Reasoning.",
    );
  });
});

describe("the time", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
  });

  it("counts while it runs, and isn't read until it stands still", () => {
    const { rerender } = render(<Thought status="running" startedAt={START} />);
    expect(slot("reasoning-time")).toBeNull();
    wait(4000);
    expect(slot("reasoning-time")).toHaveTextContent("4s");
    expect(line()).toHaveAccessibleName("Thinking");
    rerender(<Thought startedAt={START} endedAt={START + 5400} />);
    expect(line()).toHaveAccessibleName("Thought for 5 seconds");
    expect(slot("reasoning-time")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("comes from history without a clock, on a server too", () => {
    expect(renderToString(<Thought duration={72_000} />)).toContain("Thought for 1m 12s");
    render(<Thought duration={72_000} startedAt={START} />);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('autoOpen="while-running"', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
  });
  const auto = { autoOpen: "while-running", startedAt: START } as const;

  it("opens as it begins, and folds a second after it has ended", () => {
    const onOpenChange = vi.fn();
    const own = { ...auto, onOpenChange };
    const { rerender } = render(<Thought {...own} status="running" />, { wrapper: StrictMode });
    expect(isOpen()).toBe(true);
    expect(onOpenChange).not.toHaveBeenCalled();
    wait(60_000);
    rerender(<Thought {...own} status="done" />);
    wait(999);
    expect(isOpen()).toBe(true);
    wait(1);
    expect(isOpen()).toBe(false);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "none" }),
    );
    // It thinks once more.
    rerender(<Thought {...own} status="running" />);
    expect(isOpen()).toBe(true);
    rerender(<Thought {...own} status="stopped" />);
    wait(1000);
    expect(isOpen()).toBe(false);
    expect(onOpenChange).toHaveBeenCalledTimes(3);
  });

  it("is open on a server while it runs, and closed when it has ended", () => {
    expect(renderToString(<Thought {...auto} status="running" />)).toContain("The boat");
    expect(renderToString(<Thought {...auto} />)).not.toContain("The boat");
    expect(
      renderToString(<Thought {...auto} status="running" defaultOpen={false} />),
    ).not.toContain("The boat");
  });

  it("keeps what somebody pressed through 100 updates and its end", () => {
    const { rerender } = render(<Thought {...auto} status="running" />);
    fireEvent.click(line());
    expect(isOpen()).toBe(false);
    for (let count = 0; count < 100; count++) {
      rerender(
        <Thought {...auto} status="running">
          {"word ".repeat(count + 1)}
        </Thought>,
      );
    }
    expect(isOpen()).toBe(false);
    fireEvent.click(line());
    rerender(<Thought {...auto} />);
    wait(5000);
    expect(isOpen()).toBe(true);
    rerender(<Thought {...auto} status="running" />);
    rerender(<Thought {...auto} />);
    wait(5000);
    expect(isOpen()).toBe(true);
  });

  it("stays open when somebody is in it", () => {
    const uses: ((text: HTMLElement) => void)[] = [
      (text) => fireEvent.pointerDown(text),
      (text) => fireEvent.focus(text),
    ];
    for (const use of uses) {
      const { rerender, unmount } = render(<Thought {...auto} status="running" />);
      rerender(<Thought {...auto} />);
      wait(900);
      use(screen.getByText("The boat is faster."));
      wait(5000);
      expect(isOpen()).toBe(true);
      unmount();
    }
  });

  it("folds only what was open as the thinking ended", () => {
    const { rerender } = render(<Thought {...auto} defaultOpen />);
    wait(5000);
    expect(isOpen()).toBe(true);
    const onOpenChange = vi.fn();
    const own = { ...auto, onOpenChange };
    rerender(<Thought {...own} key="held" status="running" open={false} />);
    rerender(<Thought {...own} key="held" open={false} />);
    // The app opens it afterwards, as with a button for all.
    rerender(<Thought {...own} key="held" open />);
    wait(5000);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("asks whoever holds the state, and takes no for an answer", () => {
    const onOpenChange = vi.fn();
    const own = { ...auto, onOpenChange };
    const { rerender } = render(<Thought {...own} status="pending" open />);
    rerender(<Thought {...own} open />);
    wait(5000);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(isOpen()).toBe(true);
    onOpenChange.mockImplementation((_, details) => details.cancel());
    rerender(<Thought {...own} key="own" status="running" />);
    rerender(<Thought {...own} key="own" />);
    wait(5000);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(isOpen()).toBe(true);
  });

  it("does nothing of the kind unless it is asked to", () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Thought onOpenChange={onOpenChange} status="done" />);
    rerender(<Thought onOpenChange={onOpenChange} status="running" />);
    expect(isOpen()).toBe(false);
    fireEvent.click(line());
    rerender(<Thought onOpenChange={onOpenChange} />);
    wait(5000);
    expect(isOpen()).toBe(true);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });
});

describe("the window", () => {
  const height = () => slot("reasoning-window")?.style.maxHeight;

  it("is low while the thinking goes on, and stays so until it is opened again", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Thought status="running" defaultOpen />);
    expect(height()).toBe("16rem");
    rerender(<Thought />);
    expect(height()).toBe("16rem");
    await user.click(line());
    await act(async () => {});
    await user.click(line());
    expect(height()).toBe("");
    rerender(<Thought status="running" thoughts={{ maxHeight: 120 }} />);
    expect(height()).toBe("120px");
  });

  it("keeps the line breaks of a text, and leaves other content alone", () => {
    const { rerender } = render(<Thought defaultOpen>{"One\n\nTwo"}</Thought>);
    expect(slot("reasoning-text")).toHaveClass("whitespace-pre-wrap");
    rerender(
      <Thought defaultOpen>
        <Own />
      </Thought>,
    );
    expect(slot("reasoning-text")).not.toHaveClass("whitespace-pre-wrap");
  });

  it("shows HTML from a model as text", () => {
    render(<Thought defaultOpen>{'<img src="x" onerror="alert(1)">'}</Thought>);
    expect(slot("reasoning-text")?.children).toHaveLength(0);
  });
});
