import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { RefreshControl } from "./refresh-control.js";

const start = Date.parse("2026-12-24T10:00:00Z");
const minutes = (n: number) => n * 60_000;

function hide(hidden: boolean) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: hidden ? "hidden" : "visible",
  });
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
}

const button = () => screen.getByRole("button", { name: /^Refresh/ });
const said = () =>
  [...document.querySelectorAll("[role=status]")].map((n) => n.textContent).join("");

beforeEach(() => {
  vi.useFakeTimers({ now: start });
});
afterEach(() => {
  hide(false);
  vi.useRealTimers();
});

describe("RefreshControl", () => {
  it("calls once on return after an hour hidden", async () => {
    const onRefresh = vi.fn();
    render(<RefreshControl onRefresh={onRefresh} defaultEvery={60} locale="en-US" />);
    hide(true);
    await passTime(minutes(60), 60_000);
    expect(onRefresh).not.toHaveBeenCalled();
    hide(false);
    await passTime(0);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("calls by its rhythm", async () => {
    const onRefresh = vi.fn();
    render(<RefreshControl onRefresh={onRefresh} defaultEvery={60} locale="en-US" />);
    await passTime(minutes(3) + 500, 1000);
    expect(onRefresh).toHaveBeenCalledTimes(3);
  });

  it("never runs two fetches at once", async () => {
    let end = () => {};
    const onRefresh = vi.fn(
      () =>
        new Promise<void>((done) => {
          end = done;
        }),
    );
    render(<RefreshControl onRefresh={onRefresh} defaultEvery={60} locale="en-US" />);
    await passTime(minutes(5), 1000);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(button()).toHaveAttribute("aria-busy", "true");
    fireEvent.click(button());
    expect(onRefresh).toHaveBeenCalledTimes(1);
    await act(async () => end());
    await passTime(minutes(1), 1000);
    expect(onRefresh).toHaveBeenCalledTimes(2);
  });

  it("slows down after refusals and goes back to normal", async () => {
    let fail = true;
    const calls: number[] = [];
    const onRefresh = vi.fn(async () => {
      calls.push((Date.now() - start) / 60_000);
      if (fail) throw new Error("no");
    });
    render(<RefreshControl onRefresh={onRefresh} defaultEvery={60} locale="en-US" />);
    await passTime(minutes(23), 1000);
    expect(calls.map(Math.round)).toEqual([1, 3, 7, 15, 23]);
    expect(screen.getByText(/^Tries again in/)).toBeInTheDocument();
    fail = false;
    await passTime(minutes(10), 1000);
    expect(calls.slice(5).map(Math.round)).toEqual([31, 32, 33]);
    expect(screen.queryByText(/^Tries again/)).toBeNull();
  });

  it("says nothing by itself and says Updated after a press", async () => {
    let fail = false;
    const onRefresh = vi.fn(async () => {
      if (fail) throw new Error("no");
    });
    render(<RefreshControl onRefresh={onRefresh} defaultEvery={60} locale="en-US" />);
    await passTime(minutes(1) + 2000, 1000);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(said()).toBe("");
    fireEvent.click(button());
    await passTime(500);
    expect(said()).toBe("Updated");
    fail = true;
    fireEvent.click(button());
    await passTime(500);
    expect(said()).toBe("Couldn’t update");
  });

  it("warns when the figures are old", async () => {
    const { container } = render(
      <RefreshControl onRefresh={() => {}} updatedAt={start} staleAfter={120} locale="en-US" />,
    );
    expect(container.firstElementChild).toHaveAttribute("data-state", "off");
    await passTime(minutes(2) + 1000, 1000);
    expect(container.firstElementChild).toHaveAttribute("data-state", "old");
    expect(screen.getByText(/^Old · Updated 2 min/)).toBeInTheDocument();
  });

  it("rests while paused", async () => {
    const onRefresh = vi.fn();
    const { rerender } = render(
      <RefreshControl onRefresh={onRefresh} every={60} paused locale="en-US" />,
    );
    await passTime(minutes(10), 1000);
    expect(onRefresh).not.toHaveBeenCalled();
    expect(screen.getByText("Paused")).toBeInTheDocument();
    rerender(<RefreshControl onRefresh={onRefresh} every={60} locale="en-US" />);
    await passTime(0);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("names the button by its age and the menu by its rhythm", async () => {
    render(
      <RefreshControl
        onRefresh={() => {}}
        updatedAt={start - minutes(3)}
        defaultEvery={300}
        locale="en-US"
      />,
    );
    expect(
      screen.getByRole("button", { name: "Refresh, updated 3 minutes ago" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "How often: every 5 minutes" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Data" })).toBeInTheDocument();
  });

  it("tells the app about another rhythm", async () => {
    const onEveryChange = vi.fn();
    render(<RefreshControl onRefresh={() => {}} onEveryChange={onEveryChange} locale="en-US" />);
    fireEvent.click(screen.getByRole("button", { name: "How often: off" }));
    await passTime(100);
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Every minute" }));
    await passTime(100);
    expect(onEveryChange).toHaveBeenCalledWith(60);
    expect(screen.getByRole("button", { name: "How often: every minute" })).toBeInTheDocument();
  });

  const state = () => document.querySelector("[data-slot=refresh-control]");
  const age = () => document.querySelector("[data-slot=refresh-control-age]");

  it("counts the age on by itself, without loading", async () => {
    render(<RefreshControl onRefresh={() => {}} updatedAt={start} locale="en-US" />);
    await passTime(0);
    expect(state()).toHaveAttribute("data-state", "off");
    await passTime(minutes(3), 1000);
    expect(age()).toHaveTextContent("3 min");
  });

  it("turns old at its moment, not at the next full minute", async () => {
    render(
      <RefreshControl onRefresh={() => {}} updatedAt={start} staleAfter={90} locale="en-US" />,
    );
    await passTime(89_000, 1000);
    expect(state()).not.toHaveAttribute("data-state", "old");
    await passTime(2000, 1000);
    expect(state()).toHaveAttribute("data-state", "old");
    expect(age()?.querySelector("svg")).not.toBeNull();
    expect(button()).toHaveAccessibleName(/, old$/);
  });

  it("names its state, and counts down to the next try", async () => {
    let fail = false;
    let end = () => {};
    const onRefresh = () =>
      new Promise<void>((resolve, reject) => {
        end = () => (fail ? reject(new Error("no")) : resolve());
      });
    const view = (paused: boolean) => (
      <RefreshControl onRefresh={onRefresh} defaultEvery={60} paused={paused} locale="en-US" />
    );
    const { rerender } = render(view(false));
    await passTime(0);
    expect(state()).toHaveAttribute("data-state", "fresh");
    rerender(view(true));
    expect(state()).toHaveAttribute("data-state", "resting");
    rerender(view(false));
    fail = true;
    fireEvent.click(button());
    await passTime(0);
    expect(state()).toHaveAttribute("data-state", "fetching");
    expect(document.querySelector("[data-slot=refresh-control-dot]")).not.toBeNull();
    await act(async () => end());
    await passTime(0);
    expect(document.querySelector("[data-slot=refresh-control-dot]")).toBeNull();
    expect(state()).toHaveAttribute("data-state", "refused");
    const failure = () => document.querySelector("[data-slot=refresh-control-failure]");
    const before = failure()?.textContent;
    await passTime(70_000, 1000);
    expect(failure()?.textContent).not.toBe(before);
  });

  it("keeps its rhythm when the clock of the server is ahead", async () => {
    const onRefresh = vi.fn();
    render(
      <RefreshControl
        onRefresh={onRefresh}
        updatedAt={start + minutes(10)}
        defaultEvery={60}
        locale="en-US"
      />,
    );
    await passTime(minutes(3) + 500, 1000);
    expect(onRefresh).toHaveBeenCalledTimes(3);
    // And no figures come from the future.
    expect(age()?.textContent).not.toMatch(/ in /);
    expect(button()).not.toHaveAccessibleName(/ in /);
  });

  it("never loads by itself while it is off or out of use", async () => {
    const onRefresh = vi.fn();
    const { rerender } = render(<RefreshControl onRefresh={onRefresh} updatedAt={start} />);
    await passTime(minutes(5), 10_000);
    rerender(<RefreshControl onRefresh={onRefresh} updatedAt={start} every={60} disabled />);
    await passTime(minutes(5), 10_000);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it.each(["focus", "pageshow"])("loads at once after a sleep, on %s", async (event) => {
    const onRefresh = vi.fn();
    render(<RefreshControl onRefresh={onRefresh} defaultEvery={300} />);
    await passTime(1000);
    // The clock goes on while the timers sleep.
    vi.setSystemTime(start + minutes(60));
    act(() => void window.dispatchEvent(new Event(event)));
    await passTime(0);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("rests from the start in a page that opens hidden, and hears nothing once it is gone", async () => {
    const onRefresh = vi.fn();
    hide(true);
    const taken = [
      vi.spyOn(window, "removeEventListener"),
      vi.spyOn(document, "removeEventListener"),
    ];
    onTestFinished(() => {
      for (const spy of taken) spy.mockRestore();
    });
    const { unmount } = render(<RefreshControl onRefresh={onRefresh} defaultEvery={60} />);
    await passTime(minutes(5), 10_000);
    expect(onRefresh).not.toHaveBeenCalled();
    unmount();
    const events = taken.flatMap((spy) => spy.mock.calls.map(([name]) => name));
    expect(events).toEqual(expect.arrayContaining(["focus", "pageshow", "visibilitychange"]));
  });

  it("promises no next try when it won't come, and calls nothing old without a limit", async () => {
    const onRefresh = async () => {
      throw new Error("no");
    };
    const view = (every: number) => (
      <RefreshControl onRefresh={onRefresh} updatedAt={start} every={every} locale="en-US" />
    );
    const { rerender } = render(view(0));
    fireEvent.click(button());
    await passTime(500);
    const failure = () => document.querySelector("[data-slot=refresh-control-failure]");
    expect(failure()).toHaveTextContent("Couldn’t update");
    rerender(view(3600));
    expect(failure()).toHaveTextContent(/^Tries again in/);
    await passTime(minutes(60) - 5000, 60_000);
    expect(age()?.textContent).not.toContain("Old");
  });

  it("speaks of no try before one has failed", async () => {
    render(<RefreshControl onRefresh={() => {}} updatedAt={start} every={60} locale="en-US" />);
    await passTime(minutes(3), 1000);
    expect(document.querySelector("[data-slot=refresh-control-failure]")).toBeNull();
  });

  it("counts from new figures that came another way", async () => {
    const onRefresh = vi.fn();
    const view = (updatedAt: number) => (
      <RefreshControl onRefresh={onRefresh} updatedAt={updatedAt} defaultEvery={60} />
    );
    const { rerender } = render(view(start));
    await passTime(minutes(1) - 5000, 1000);
    rerender(view(Date.now() + minutes(10)));
    await passTime(30_000, 1000);
    expect(onRefresh).not.toHaveBeenCalled();
    await passTime(31_000, 1000);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(
      <RefreshControl ref={ref} className="opacity-50" onRefresh={() => {}} />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(
      renderToString(
        <RefreshControl onRefresh={() => {}} updatedAt={start} now={start + 1000} locale="en-US" />,
      ),
    ).toContain("Updated");
  });

  it("has no axe violations", async () => {
    vi.useRealTimers();
    render(<RefreshControl onRefresh={() => {}} updatedAt={Date.now()} defaultEvery={60} />);
    await expectNoA11yViolations(document.body);
  });
});

it("hydrates for a German reader without a difference", async () => {
  const page = <RefreshControl onRefresh={() => {}} defaultEvery={60} />;
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  document.body.append(container);
  onTestFinished(() => container.remove());
  // A call with no locale formats in German, as a visitor's browser might.
  for (const name of ["NumberFormat", "DateTimeFormat"] as const) {
    const Original = Intl[name] as unknown as new (l?: Intl.LocalesArgument, o?: object) => object;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: object) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, name).mockImplementation(German as never);
  }
  const onRecoverableError = vi.fn();
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  const root = await act(async () => hydrateRoot(container, page, { onRecoverableError }));
  await act(async () => {});
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(consoleError).not.toHaveBeenCalled();
  expect(container).toHaveTextContent("Minute");
  await act(async () => root.unmount());
  vi.restoreAllMocks();
});
