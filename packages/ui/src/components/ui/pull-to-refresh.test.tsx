import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { PullToRefresh, PullToRefreshButton, type PullToRefreshProps } from "./pull-to-refresh.js";

/** A promise that is settled by hand. */
function later() {
  let resolve = () => {};
  let reject = (_error: unknown) => {};
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function Feed({ onRefresh = async () => {}, ...props }: Partial<PullToRefreshProps>) {
  return (
    <div data-testid="box" style={{ overflowY: "scroll" }}>
      <PullToRefresh data-testid="feed" onRefresh={onRefresh} {...props}>
        <ul>
          <li>First post</li>
          <li>Second post</li>
        </ul>
      </PullToRefresh>
    </div>
  );
}

const post = () => screen.getByText("First post");
const feed = () => screen.getByTestId("feed");
const state = () => feed().getAttribute("data-state");
const content = () => post().closest("[data-slot=pull-to-refresh-content]");
const button = () => screen.getByRole("button", { name: "Refresh" });
const at = (clientX: number, clientY: number) => ({ touches: [{ clientX, clientY }] });

/** Puts a finger down and moves it, a first step of 10 px included, from which the pull is counted. */
function drag(way: number, { x = 0, on = post() as Element } = {}) {
  fireEvent.touchStart(on, at(100, 100));
  fireEvent.touchMove(on, at(100 + Math.sign(x) * 10, 100 + Math.sign(way) * 10));
  return fireEvent.touchMove(on, at(100 + x, 110 + way));
}
const letGo = () => act(async () => void fireEvent.touchEnd(post(), { touches: [] }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("PullToRefresh", () => {
  it("runs onRefresh once when it is let go past the threshold", async () => {
    const work = later();
    const onRefresh = vi.fn(() => work.promise);
    render(<Feed onRefresh={onRefresh} />);
    drag(200);
    expect(state()).toBe("ready");
    expect(onRefresh).not.toHaveBeenCalled();
    await letGo();
    expect(state()).toBe("refreshing");
    expect(content()).toHaveAttribute("aria-busy", "true");
    // A second pull while it runs.
    drag(200);
    await letGo();
    expect(onRefresh).toHaveBeenCalledTimes(1);
    await act(async () => work.resolve());
    await waitFor(() => expect(state()).toBe("rest"));
    expect(content()).not.toHaveAttribute("aria-busy");
  });

  it("goes back before the threshold, and when the finger is pushed up again", async () => {
    const onRefresh = vi.fn(async () => {});
    render(<Feed onRefresh={onRefresh} />);
    drag(60);
    expect(state()).toBe("pulling");
    await letGo();
    expect(state()).toBe("rest");

    drag(200);
    expect(state()).toBe("ready");
    fireEvent.touchMove(post(), at(100, 130));
    expect(state()).toBe("pulling");
    await letGo();
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("follows the finger at half its way and never beyond 120px", () => {
    render(<Feed />);
    const gap = feed().querySelector<HTMLElement>("[data-slot=pull-to-refresh-gap]");
    const height = () => Number.parseFloat(gap?.style.height ?? "");
    drag(20);
    expect(height()).toBeCloseTo(10, 0);
    drag(5000);
    expect(height()).toBeLessThanOrEqual(120);
    expect(height()).toBeGreaterThan(110);
  });

  it("can always reach a threshold that is set higher", () => {
    render(<Feed threshold={200} />);
    drag(5000);
    expect(state()).toBe("ready");
  });

  it("leaves a scroll alone, also one that arrives at the top", () => {
    render(<Feed />);
    const box = screen.getByTestId("box");
    box.scrollTop = 40;
    fireEvent.touchStart(post(), at(100, 100));
    box.scrollTop = 0;
    // `true` says that nobody kept the browser from scrolling.
    expect(fireEvent.touchMove(post(), at(100, 300))).toBe(true);
    expect(state()).toBe("rest");
    // Upwards, from the top.
    expect(drag(-80)).toBe(true);
    expect(state()).toBe("rest");
    // And the pull does keep it.
    expect(drag(80)).toBe(false);
  });

  it("leaves a sideways swipe, a scrolled box inside and a second finger alone", () => {
    render(
      <PullToRefresh data-testid="feed" onRefresh={async () => {}}>
        <p>First post</p>
        <div data-testid="inner">
          <p>Inside</p>
        </div>
      </PullToRefresh>,
    );
    drag(5, { x: 80 });
    expect(state()).toBe("rest");
    screen.getByTestId("inner").scrollTop = 20;
    drag(80, { on: screen.getByText("Inside") });
    expect(state()).toBe("rest");
    drag(80);
    expect(state()).toBe("pulling");
    fireEvent.touchMove(post(), {
      touches: [
        { clientX: 0, clientY: 300 },
        { clientX: 50, clientY: 300 },
      ],
    });
    expect(state()).toBe("rest");
  });

  it("lets the innermost one have the pull", () => {
    render(
      <PullToRefresh data-testid="outer" onRefresh={async () => {}}>
        <Feed />
      </PullToRefresh>,
    );
    drag(80);
    expect(state()).toBe("pulling");
    expect(screen.getByTestId("outer")).toHaveAttribute("data-state", "rest");
  });

  it("does the same by its button, which keeps the focus", async () => {
    const work = later();
    const onRefresh = vi.fn((_: { signal: AbortSignal }) => work.promise);
    const user = userEvent.setup();
    render(<Feed onRefresh={onRefresh} />);
    await user.tab();
    expect(button()).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(state()).toBe("refreshing");
    expect(button()).toHaveAttribute("aria-busy", "true");
    expect(button()).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(onRefresh.mock.calls[0]?.[0].signal.aborted).toBe(false);
    await act(async () => work.resolve());
    await waitFor(() => expect(state()).toBe("rest"));
    expect(button()).toHaveFocus();
  });

  it("shows it for 400ms, and says it once at the end", async () => {
    vi.useFakeTimers();
    render(<Feed />);
    // Drawn before the answer is there, as after a press in a browser.
    fireEvent.click(button());
    await act(async () => {});
    act(() => void vi.advanceTimersByTime(350));
    expect(state()).toBe("refreshing");
    act(() => void vi.advanceTimersByTime(60));
    expect(state()).toBe("rest");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    act(() => void vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Up to date");
  });

  it("says that it failed for four seconds, and keeps the content", async () => {
    vi.useFakeTimers();
    const failed = (error: unknown) => `Sorry: ${(error as Error).message}`;
    const onRefresh = () => Promise.reject(new Error("offline"));
    render(<Feed onRefresh={onRefresh} labels={{ failed }} />);
    fireEvent.click(button());
    await act(async () => {});
    act(() => void vi.advanceTimersByTime(410));
    expect(state()).toBe("error");
    expect(feed()).toHaveTextContent("Sorry: offline");
    expect(post()).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Sorry: offline");
    act(() => void vi.advanceTimersByTime(3500));
    expect(state()).toBe("rest");
  });

  it("follows a refresh from outside, with its error, and forgets an older one", async () => {
    vi.useFakeTimers();
    const onRefresh = () => Promise.reject(new Error("offline"));
    const { rerender } = render(<Feed onRefresh={onRefresh} refreshing />);
    expect(state()).toBe("refreshing");
    act(() => void vi.advanceTimersByTime(500));
    rerender(<Feed onRefresh={onRefresh} error={new Error("no")} />);
    act(() => void vi.advanceTimersByTime(10));
    expect(state()).toBe("error");
    act(() => void vi.advanceTimersByTime(4100));

    rerender(<Feed onRefresh={onRefresh} />);
    await act(async () => void fireEvent.click(button()));
    act(() => void vi.advanceTimersByTime(500));
    act(() => void vi.advanceTimersByTime(4100));
    expect(state()).toBe("rest");
    rerender(<Feed onRefresh={onRefresh} refreshing />);
    act(() => void vi.advanceTimersByTime(500));
    rerender(<Feed onRefresh={onRefresh} />);
    act(() => void vi.advanceTimersByTime(10));
    expect(state()).toBe("rest");
  });

  it("puts words beside the ring in the variant text", () => {
    const { rerender } = render(<Feed variant="text" />);
    drag(20);
    expect(feed()).toHaveTextContent("Pull to refresh");
    drag(200);
    expect(feed()).toHaveTextContent("Release to refresh");
    fireEvent.touchCancel(post());
    const labels = { updated: (time: Date) => `Seen ${time.getUTCFullYear()}` };
    rerender(<Feed variant="text" updatedAt={Date.UTC(2026, 5, 1)} labels={labels} />);
    drag(20);
    expect(feed()).toHaveTextContent("Seen 2026");
  });

  it("aborts its request when it goes away", async () => {
    let signal: AbortSignal | undefined;
    const { unmount } = render(
      <StrictMode>
        <Feed
          onRefresh={(options) => {
            signal = options.signal;
            return later().promise;
          }}
        />
      </StrictMode>,
    );
    await act(async () => void fireEvent.click(button()));
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
  });

  it("does nothing while it is disabled", async () => {
    const onRefresh = vi.fn(async () => {});
    render(<Feed onRefresh={onRefresh} disabled />);
    expect(drag(200)).toBe(true);
    await letGo();
    expect(button()).toBeDisabled();
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("takes a button of one's own in its header, and asks for one when there is none", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const onRefresh = vi.fn(async () => {});
    const header = <PullToRefreshButton hiddenUntilFocus>Fetch new posts</PullToRefreshButton>;
    const { unmount } = render(<Feed onRefresh={onRefresh} button="none" header={header} />);
    await act(
      async () => void fireEvent.click(screen.getByRole("button", { name: "Fetch new posts" })),
    );
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
    unmount();
    render(<Feed button="none" />);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("throws for a button outside of it", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<PullToRefreshButton />)).toThrow("inside a <PullToRefresh>");
  });

  it("passes on ref, className and attributes, and has no accessibility problems", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <PullToRefresh
        ref={ref}
        onRefresh={async () => {}}
        className="mt-4"
        id="feed"
        data-testid="feed"
      >
        <ul>
          <li>First post</li>
        </ul>
      </PullToRefresh>,
    );
    expect(ref.current).toBe(feed());
    expect(feed()).toHaveClass("mt-4");
    expect(feed()).toHaveAttribute("id", "feed");
    await expectNoA11yViolations(container);
  });

  it("renders on a server, at rest without any words of a pull", () => {
    const html = renderToString(<Feed variant="text" updatedAt={0} />);
    expect(html).toContain("First post");
    expect(html).not.toContain("Updated at");
  });
});
