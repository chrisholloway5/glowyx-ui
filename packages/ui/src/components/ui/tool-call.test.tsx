import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, Fragment, type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ToolCall,
  ToolCallContent,
  ToolCallError,
  ToolCallInput,
  type ToolCallInputProps,
  ToolCallOutput,
  type ToolCallOwnProps,
  type ToolCallProps,
  ToolCallTrigger,
  type ToolCallTriggerProps,
} from "./tool-call.js";

const START = Date.parse("2026-12-24T09:00:00Z");
const statuses = ["pending", "running", "waiting", "done", "error", "stopped"] as const;

interface CallProps extends Partial<ToolCallProps> {
  trigger?: ToolCallTriggerProps;
}
/** A search with something in and something out. */
function Search({ trigger, children, ...props }: CallProps) {
  return (
    <ToolCall name="search_orders" status="done" {...props}>
      <ToolCallTrigger title="Searched the orders" summary="14 results" {...trigger} />
      {children ?? (
        <ToolCallContent>
          <ToolCallInput value={{ customer: "Ada" }} />
          <ToolCallOutput value={[{ id: 1042 }]} />
        </ToolCallContent>
      )}
    </ToolCall>
  );
}
const Own = () => <p>Mine</p>;

interface FailedProps {
  status?: ToolCallOwnProps["status"];
  onRetry?: () => unknown;
}
/** One that failed twice, and says why. */
const Failed = ({ status = "error", onRetry }: FailedProps) => (
  <Search status={status}>
    <ToolCallError message="The shop's server didn't answer." attempt={2} onRetry={onRetry} />
    <ToolCallContent>
      <ToolCallInput value={{ customer: "Ada" }} />
    </ToolCallContent>
  </Search>
);

const trigger = () => screen.getByRole("button", { name: /Searched the orders/ });
const isOpen = () => trigger().getAttribute("aria-expanded") === "true";
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ToolCall", () => {
  it("is closed at first, and opens to its input and output", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { container } = render(<Search onOpenChange={onOpenChange} />);
    expect(isOpen()).toBe(false);
    expect(slot("tool-call-content")).toBeNull();
    await user.click(trigger());
    expect(isOpen()).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: "trigger-press" }),
    );
    expect(slot("tool-call-input")).toHaveTextContent('Input{ "customer": "Ada" }');
    expect(slot("tool-call-output")).toHaveTextContent('Output[{ "id": 1042 }]');
    await expectNoA11yViolations(container);
    await user.keyboard("{Enter}");
    await waitFor(() => expect(slot("tool-call-content")).toBeNull());
  });

  it("has a name of the title, the state in words, the summary and the time", () => {
    const { rerender } = render(
      <Search trigger={{ startedAt: START, endedAt: START + 72_000, locale: "en" }} />,
    );
    expect(trigger()).toHaveAccessibleName(
      "Searched the orders, Done, 14 results, 1 minute 12 seconds",
    );
    expect(slot("tool-call-time")).toHaveTextContent("1m 12s");
    rerender(<Search status="error" labels={{ status: () => "Fehlgeschlagen" }} />);
    expect(trigger()).toHaveAccessibleName("Searched the orders, Fehlgeschlagen, 14 results");
  });

  it("needs only a name and a status", () => {
    render(
      <ToolCall name="get_tides" status="done">
        <ToolCallTrigger />
      </ToolCall>,
    );
    expect(slot("tool-call-title")).toHaveTextContent("get_tides");
    expect(slot("tool-call-trigger")).toHaveTextContent("get_tides, Done");
  });

  it("takes a state that isn't known for one that waits for its turn", () => {
    render(<Search status={"input-available" as "done"} />);
    expect(trigger()).toHaveAccessibleName("Searched the orders, Pending, 14 results");
  });

  it("hands props, classes and refs to its own elements", () => {
    const root = createRef<HTMLDivElement>();
    const line = createRef<HTMLElement>();
    const input = createRef<HTMLElement>();
    render(
      <ToolCall ref={root} id="call" name="a" status="done" defaultOpen className="my-4">
        <ToolCallTrigger ref={line} data-testid="line" className="px-6" />
        <ToolCallContent className="mt-9">
          <ToolCallInput ref={input} value="tide" lang="en" className="mt-1" />
        </ToolCallContent>
      </ToolCall>,
      { wrapper: StrictMode },
    );
    expect(root.current).toHaveAttribute("id", "call");
    expect(root.current).toHaveClass("my-4", "border");
    expect(root.current).toHaveAttribute("data-status", "done");
    expect(line.current).toBe(screen.getByTestId("line"));
    expect(line.current).toHaveClass("px-6");
    expect(slot("tool-call-content")).toHaveClass("mt-9");
    expect(input.current).toHaveAttribute("lang", "en");
    expect(input.current).toHaveClass("mt-1", "min-w-0");
  });

  it("says what a part misses when it stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ToolCallTrigger />)).toThrow(
      "Glowyx UI: ToolCallTrigger must be used inside a ToolCall.",
    );
    expect(() => render(<ToolCallOutput value={1} />)).toThrow(
      "Glowyx UI: ToolCallOutput must be used inside a ToolCall.",
    );
  });
});

describe("what opens", () => {
  const asked = (status: ToolCallOwnProps["status"], props?: Partial<ToolCallProps>) => (
    <Search status={status} {...props}>
      <ToolCallContent>
        <button type="button">Allow</button>
      </ToolCallContent>
    </Search>
  );

  it("opens by itself when it waits for somebody, and stays open after it", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(asked("running", { onOpenChange }), { wrapper: StrictMode });
    expect(isOpen()).toBe(false);
    rerender(asked("waiting", { onOpenChange }));
    expect(isOpen()).toBe(true);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.objectContaining({ reason: "none" }));
    // Whoever closes it then has seen it.
    await user.click(trigger());
    rerender(asked("waiting", { onOpenChange, className: "mt-1" }));
    expect(isOpen()).toBe(false);
    await user.click(trigger());
    rerender(asked("done", { onOpenChange }));
    expect(isOpen()).toBe(true);
  });

  it("is open from the start while it waits, unless it is told not to be", () => {
    expect(renderToString(asked("waiting"))).toContain("Allow");
    expect(renderToString(asked("waiting", { defaultOpen: false }))).not.toContain("Allow");
    expect(renderToString(asked("error"))).not.toContain("Allow");
  });

  it("leaves it to whoever holds the state", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(asked("running", { open: false, onOpenChange }));
    await user.click(trigger());
    expect(isOpen()).toBe(false);
    rerender(asked("waiting", { open: false, onOpenChange }));
    expect(isOpen()).toBe(false);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: "none" }),
    );
    onOpenChange.mockImplementation((_, details) => details.cancel());
    rerender(<Search key="own" status="pending" onOpenChange={onOpenChange} />);
    await user.click(trigger());
    expect(isOpen()).toBe(false);
  });

  it("is a button only if there is something to open", () => {
    const none: ReactNode[] = [
      null,
      <ToolCallError key="1" message="No" />,
      <ToolCallContent key="1" />,
      <ToolCallContent key="1">{false}</ToolCallContent>,
      <ToolCallContent key="1">
        <ToolCallInput value={undefined} />
        <ToolCallInput value="" />
        <ToolCallOutput />
      </ToolCallContent>,
    ];
    const some: ReactNode[] = [
      <ToolCallContent key="1">Nothing found</ToolCallContent>,
      <ToolCallContent key="1">
        <ToolCallOutput value="" />
      </ToolCallContent>,
      <ToolCallContent key="1">
        <Fragment key="both">
          <ToolCallInput value={null} />
          <ToolCallOutput />
        </Fragment>
      </ToolCallContent>,
      <ToolCallContent key="1">
        <ToolCallOutput>
          <Own />
        </ToolCallOutput>
      </ToolCallContent>,
      <Own key="1" />,
    ];
    const html = (children: ReactNode) =>
      renderToString(
        <ToolCall name="a" status="pending">
          <ToolCallTrigger />
          {children}
        </ToolCall>,
      );
    for (const children of none) expect(html(children)).not.toContain("<button");
    for (const children of some) expect(html(children)).toContain("<button");
    expect(html(none[0])).not.toContain("chevron");
  });
});

describe("a value", () => {
  const show = (props: ToolCallInputProps, part: "input" | "output" = "output") => {
    const Part = part === "input" ? ToolCallInput : ToolCallOutput;
    const { rerender } = render(
      <Search defaultOpen>
        <ToolCallContent>
          <Part {...props} />
        </ToolCallContent>
      </Search>,
    );
    return (next: ToolCallInputProps) =>
      rerender(
        <Search defaultOpen>
          <ToolCallContent>
            <Part {...next} />
          </ToolCallContent>
        </Search>,
      );
  };
  const value = () => slot("tool-call-value");

  it("is text, also when it is HTML", () => {
    const html = '<img src="x" onerror="alert(1)"><b>12</b>';
    show({ value: html });
    expect(value()?.textContent).toBe(html);
    expect(value()?.children).toHaveLength(0);
    expect(value()).toHaveAttribute("dir", "auto");
  });

  it("doesn't throw for a circle, a BigInt or a function", () => {
    const circle: Record<string, unknown> = { id: 12n, run: () => {} };
    circle.self = circle;
    show({ value: circle });
    expect(value()?.textContent).toBe('{ "id": 12n, "run": [Function run], "self": [Circular] }');
    expect(value()).toHaveAttribute("dir", "ltr");
  });

  it("draws 4,000 characters of 2 MB until somebody asks for all of it", async () => {
    const user = userEvent.setup();
    const all = "0123456789abcde\n".repeat(131_072);
    show({ value: all });
    expect(value()?.textContent).toHaveLength(4000);
    const button = screen.getByRole("button", { name: "Show all" });
    // jsdom lays nothing out, so nothing scrolls and takes the focus by itself.
    value()?.setAttribute("tabindex", "0");
    await user.click(button);
    expect(value()?.textContent).toHaveLength(2_097_152);
    expect(button).not.toBeInTheDocument();
    expect(value()).toHaveFocus();
  });

  it("shows input as far as it has arrived", () => {
    const next = show({ value: '{"to":"Ann","text":"Dear A' }, "input");
    expect(value()?.textContent).toBe('{ "to": "Ann", "text": "Dear A" }');
    next({ value: '{"to":"Ann","text":"Dear Ann, the boat is late."}' });
    expect(value()?.textContent).toBe('{ "to": "Ann", "text": "Dear Ann, the boat is late." }');
  });

  it("tells no output from none yet", () => {
    const next = show({ value: undefined });
    expect(slot("tool-call-output")).toBeNull();
    next({ value: "" });
    expect(slot("tool-call-output")).toHaveTextContent("OutputNo output");
    next({ value: null });
    expect(value()).toHaveTextContent("null");
    next({ value: 0 });
    expect(value()).toHaveTextContent("0");
  });

  it("gives way to a drawing of your own, and to another name or none", () => {
    const next = show({ value: { a: 1 }, children: <table aria-label="Orders" />, label: "Found" });
    expect(value()).toBeNull();
    expect(slot("tool-call-label")).toHaveTextContent("Found");
    expect(screen.getByRole("table")).toBeInTheDocument();
    next({ value: 1, label: null });
    expect(slot("tool-call-label")).toBeNull();
    expect(value()).toHaveTextContent("1");
  });
});

describe("ToolCallError", () => {
  it("shows its reason while all is closed, and only for an error", () => {
    const { rerender } = render(<Failed />);
    expect(isOpen()).toBe(false);
    expect(slot("tool-call-error")).toHaveTextContent("The shop's server didn't answer.Attempt 2");
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    for (const status of statuses.filter((each) => each !== "error")) {
      rerender(<Failed status={status} />);
      expect(slot("tool-call-error")).toBeNull();
    }
  });

  it("has a button of its own, outside the line, that says what it tries again", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { container } = render(<Failed onRetry={onRetry} />);
    const retry = screen.getByRole("button", { name: "Try again" });
    expect(retry).toHaveAccessibleDescription("Searched the orders");
    expect(within(trigger()).queryAllByRole("button")).toEqual([]);
    expect(trigger()).not.toContainElement(retry);
    await user.click(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(isOpen()).toBe(false);
    await expectNoA11yViolations(container);
  });

  it("is busy for as long as a promise runs, and hands the focus to the line", async () => {
    const user = userEvent.setup();
    let settle: () => void = () => {};
    const onRetry = () => new Promise<void>((resolve) => (settle = resolve));
    const { rerender } = render(<Failed onRetry={onRetry} />);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(slot("tool-call-error")?.querySelector("[aria-busy=true]")).not.toBeNull();
    await act(async () => settle());
    expect(slot("tool-call-error")?.querySelector("[aria-busy=true]")).toBeNull();
    expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();
    rerender(<Failed status="running" />);
    expect(trigger()).toHaveFocus();
  });

  it("gives the focus to a line that isn't a button, too", async () => {
    const user = userEvent.setup();
    const draw = (status: ToolCallOwnProps["status"]) => (
      <ToolCall name="get_tides" status={status}>
        <ToolCallTrigger />
        <ToolCallError message="Timed out" onRetry={() => {}} />
      </ToolCall>
    );
    const { rerender } = render(draw("error"));
    await user.click(screen.getByRole("button"));
    rerender(draw("running"));
    expect(slot("tool-call-trigger")).toHaveFocus();
  });
});

describe("the time", () => {
  it("counts from one second on, and is read only once it stands still", () => {
    vi.useFakeTimers({ now: START });
    const at = { startedAt: START, locale: "en" };
    const { rerender } = render(<Search status="running" trigger={at} />);
    expect(slot("tool-call-time")).toBeNull();
    act(() => vi.advanceTimersByTime(4000));
    expect(slot("tool-call-time")).toHaveTextContent("4s");
    expect(trigger()).toHaveAccessibleName("Searched the orders, Running, 14 results");
    rerender(<Search trigger={{ ...at, endedAt: START + 5400 }} />);
    expect(trigger()).toHaveAccessibleName("Searched the orders, Done, 14 results, 5 seconds");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("is on the server for one that has ended, and leaves out less than a second", () => {
    const html = (endedAt?: number) =>
      renderToString(
        <Search
          status={endedAt ? "done" : "running"}
          trigger={{ startedAt: START, endedAt, locale: "en" }}
        />,
      );
    expect(html(START + 9000)).toContain("9s");
    expect(html(START + 900)).not.toContain("tool-call-time");
    expect(html()).not.toContain("tool-call-time");
  });
});

it("a compact one without content can stand in a paragraph", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const html = renderToString(
    <p>
      I looked it up{" "}
      <ToolCall name="get_tides" status="error" variant="compact">
        <ToolCallTrigger title="Tides" />
        <ToolCallError message="Timed out" onRetry={() => {}} />
      </ToolCall>{" "}
      and found nothing.
    </p>,
  );
  expect(html).not.toContain("<div");
  expect(error).not.toHaveBeenCalled();
});
