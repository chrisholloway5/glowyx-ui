import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { wordsOf } from "../../../test/words-of.js";
import { ThinkingIndicator, type ThinkingIndicatorProps } from "./thinking-indicator.js";

const START = Date.parse("2026-12-24T09:00:00Z");

const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot=thinking-indicator${name && `-${name}`}]`);
const part = (name: string) => slot(name) as HTMLElement;
const isShown = () => !part("room").classList.contains("invisible");
const words = () => wordsOf(part("words"));
const said = () => screen.getByRole("status").textContent;
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

/** In English, whatever the computer speaks. */
const Line = (props: ThinkingIndicatorProps) => <ThinkingIndicator locale="en" {...props} />;

/** One that goes on a press of Stop, between two other buttons. */
function Until({ onStop }: { onStop?: () => unknown }) {
  const [isThinking, setIsThinking] = useState(true);
  return (
    <>
      <button type="button">Before</button>
      {isThinking && (
        <Line
          delay={0}
          onStop={() => {
            setIsThinking(false);
            onStop?.();
          }}
        />
      )}
      <button type="button">After</button>
    </>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => vi.useRealTimers());

describe("ThinkingIndicator", () => {
  it("holds its room from the start, and shows itself after the delay", () => {
    render(<Line />);
    expect(isShown()).toBe(false);
    // Invisible, and not taken out: the line has its height.
    expect(part("line")).toHaveClass("min-h-6");
    expect(said()).toBe("");
    wait(299);
    expect(isShown()).toBe(false);
    wait(1);
    expect(isShown()).toBe(true);
    expect(words()).toBe("Thinking");
    expect(said()).toBe("Thinking");
  });

  it("shows itself at once without a delay, and has no fault", async () => {
    const { container } = render(
      <Line delay={0} startedAt={START - 9000} detail="handbook.pdf" onStop={() => {}} />,
    );
    expect(isShown()).toBe(true);
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("leaves no timer behind, at whatever moment it goes", () => {
    for (const ms of [0, 100, 300, 700]) {
      const { rerender, unmount } = render(<Line startedAt={START} />);
      wait(ms);
      rerender(<Line startedAt={START} label="Reading" />);
      expect(vi.getTimerCount()).toBeGreaterThan(0);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    }
  });

  it("thins out the labels that it shows, and always keeps the last", () => {
    const { rerender } = render(<Line delay={0} label="Step 0" />);
    const seen = new Set([words()]);
    for (let step = 1; step <= 10; step++) {
      wait(100);
      rerender(<Line delay={0} label={`Step ${step}`} />);
      seen.add(words());
    }
    expect(seen).toEqual(new Set(["Step 0", "Step 5"]));
    wait(600);
    expect(words()).toBe("Step 10");
  });

  it("fades the old label out in the place of the new one, and then takes it away", () => {
    const { rerender } = render(<Line delay={0} label="Searching" />);
    expect(slot("before")).toBeNull();
    wait(600);
    rerender(<Line delay={0} label="Reading 3 pages" />);
    expect(words()).toBe("Reading 3 pages");
    expect(part("label")).toHaveAttribute("title", "Reading 3 pages");
    expect(slot("before")).toHaveTextContent("Searching");
    expect(slot("before")).toHaveClass("absolute", "motion-reduce:hidden");
    wait(600);
    expect(slot("before")).toBeNull();
    // Another render changes nothing.
    rerender(<Line delay={0} label="Reading 3 pages" size="sm" />);
    expect(slot("before")).toBeNull();
  });

  it("tells a screen reader about ten labels in a second once, and then of the last", () => {
    const { rerender } = render(<Line delay={0} label="Step 0" />);
    expect(said()).toBe("Step 0");
    const heard: (string | null)[] = [];
    const watcher = new MutationObserver(() => heard.push(said()));
    watcher.observe(screen.getByRole("status"), {
      childList: true,
      characterData: true,
      subtree: true,
    });
    for (let step = 1; step <= 10; step++) {
      wait(100);
      rerender(<Line delay={0} label={`Step ${step}`} />);
    }
    expect(said()).toBe("Step 0");
    wait(3999);
    expect(said()).toBe("Step 0");
    wait(1);
    expect(said()).toBe("Step 10");
    wait(20_000);
    expect(said()).toBe("Step 10");
    watcher.disconnect();
  });

  it("shows the time once waiting is worth mentioning, outside of what is announced", () => {
    render(<Line startedAt={START} />);
    wait(4000);
    expect(slot("time")).toBeNull();
    wait(1000);
    expect(part("time")).toHaveTextContent("5s5 seconds");
    expect(part("time").querySelector("[aria-hidden]")).toHaveTextContent("5s");
    expect(part("spoken")).toHaveTextContent("5 seconds");
    expect(screen.getByRole("status")).not.toContainElement(part("time"));
    expect(said()).toBe("Thinking");
    // As after a sleep: the clock is ahead, the timers aren't.
    act(() => {
      vi.setSystemTime(START + 125_000);
      vi.advanceTimersByTime(1000);
    });
    expect(part("spoken")).toHaveTextContent("2 minutes 6 seconds");
  });

  it("shows the time from the first second when it is asked to, and none without a start", () => {
    const { rerender } = render(<Line delay={0} startedAt={START} showElapsedAfter={0} />);
    expect(part("spoken")).toHaveTextContent("0 seconds");
    rerender(<Line delay={0} startedAt={null} showElapsedAfter={0} />);
    expect(slot("time")).toBeNull();
    // A start that is still to come, by a clock that is ahead.
    rerender(<Line delay={0} startedAt={START + 60_000} />);
    expect(slot("time")).toBeNull();
  });

  it("has a Stop button only where it can stop, and lets it work as long as the answer takes", async () => {
    const { rerender } = render(<Line delay={0} />);
    expect(screen.queryByRole("button")).toBeNull();
    let settle = () => {};
    const onStop = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve;
        }),
    );
    rerender(<Line delay={0} onStop={onStop} stopLabel="Cancel" />);
    const stop = screen.getByRole("button", { name: "Cancel" });
    act(() => stop.click());
    expect(onStop).toHaveBeenCalledOnce();
    expect(stop).toHaveAttribute("aria-busy", "true");
    act(() => stop.click());
    expect(onStop).toHaveBeenCalledOnce();
    await act(async () => settle());
    expect(stop).not.toHaveAttribute("aria-busy", "true");
  });

  it("hands the focus on when it goes with the focus in it", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    render(<Until />);
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "Stop" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(slot("")).toBeNull();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("leaves the focus alone when it is elsewhere", async () => {
    vi.useRealTimers();
    const { rerender } = render(<StrictModeLine />);
    screen.getByRole("textbox").focus();
    rerender(<StrictModeLine gone />);
    await act(async () => {});
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("moves what the variant says, or your own icon, or nothing", () => {
    const { rerender } = render(<Line delay={0} />);
    expect(slot("mark")).toBeNull();
    expect(part("words").querySelector("[data-glowyx-shimmer-text]")).toHaveTextContent("Thinking");
    for (const [variant, mark] of [
      ["dots", "[data-slot=dots-loader]"],
      ["pulse", "[data-slot=thinking-indicator-orb]"],
      ["spinner", "[data-slot=spinner]"],
    ] as const) {
      rerender(<Line delay={0} variant={variant} />);
      expect(part("mark")).toHaveAttribute("aria-hidden", "true");
      expect(part("mark").querySelector(mark)).not.toBeNull();
      expect(document.querySelector("[data-glowyx-shimmer-text]")).toBeNull();
      expect(screen.getAllByRole("status")).toHaveLength(1);
    }
    rerender(<Line delay={0} variant="spinner" icon={<svg data-testid="own" />} />);
    expect(part("mark")).toContainElement(screen.getByTestId("own"));
    expect(document.querySelector("[data-slot=spinner]")).toBeNull();
    rerender(<Line delay={0} variant="spinner" icon={null} />);
    expect(slot("mark")).toBeNull();
  });

  it("only reads the words aloud where they aren't shown, and moves dots instead", () => {
    render(<Line delay={0} showLabel={false} label="Mara is typing" />);
    expect(slot("label")).toBeNull();
    expect(said()).toBe("Mara is typing");
    expect(part("mark").querySelector("[data-slot=dots-loader]")).not.toBeNull();
  });

  it("has a second line for a detail, and none for an empty one", () => {
    const { rerender } = render(<Line delay={0} detail="docs/opening-hours.md" />);
    expect(part("detail")).toHaveTextContent("docs/opening-hours.md");
    expect(part("detail")).toHaveAttribute("title", "docs/opening-hours.md");
    rerender(<Line delay={0} detail={<b>3 of 7</b>} />);
    expect(part("detail")).not.toHaveAttribute("title");
    expect(part("detail").innerHTML).toBe("<b>3 of 7</b>");
    for (const detail of ["", null, undefined, false]) {
      rerender(<Line delay={0} detail={detail} />);
      expect(slot("detail")).toBeNull();
    }
  });

  it("shows markup in a label as the letters it is", () => {
    render(<Line delay={0} label="<img src=x onerror=alert(1)>" />);
    expect(words()).toBe("<img src=x onerror=alert(1)>");
    expect(document.querySelector("img")).toBeNull();
  });

  it("comes from a server without a time, and without its words before they are due", () => {
    const html = renderToString(<Line startedAt={START - 60_000} />);
    expect(html).toContain("invisible");
    expect(html).not.toContain("thinking-indicator-time");
    expect(renderToString(<Line delay={0} />)).not.toContain("invisible");
  });

  it("passes props, className and ref on to its element", () => {
    const ref = createRef<HTMLElement>();
    render(<ThinkingIndicator ref={ref} id="now" size="sm" className="mt-4 max-w-40" />);
    expect(ref.current).toBe(part(""));
    expect(part("")).toHaveAttribute("id", "now");
    expect(part("")).toHaveAttribute("data-size", "sm");
    expect(part("")).toHaveClass("mt-4", "max-w-40", "text-muted-foreground");
    expect(part("")).not.toHaveClass("max-w-full");
    expect(part("line")).toHaveClass("min-h-[1.4rem]");
  });
});

function StrictModeLine({ gone = false }: { gone?: boolean }) {
  return (
    <StrictMode>
      <input aria-label="Message" />
      {!gone && <Line delay={0} onStop={() => {}} />}
    </StrictMode>
  );
}
