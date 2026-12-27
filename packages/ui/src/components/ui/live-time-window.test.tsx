import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { LiveTimeWindow, type TimeWindow, useTimeWindow } from "./live-time-window.js";

const now = Date.parse("2026-12-24T15:00:00Z");
const hour = 3_600_000;
const at = (time: string) => Date.parse(time);

beforeEach(() => {
  vi.useFakeTimers({ now });
});
afterEach(() => vi.useRealTimers());

const trigger = () => document.querySelector("[data-slot=live-time-window-trigger]") as HTMLElement;
const press = async (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
  await passTime(100);
};
const openIt = async () => {
  fireEvent.click(trigger());
  await passTime(200);
};

function Sample(props: Partial<Parameters<typeof LiveTimeWindow>[0]>) {
  return <LiveTimeWindow locale="en-US" timeZone="UTC" {...props} />;
}

describe("LiveTimeWindow", () => {
  it("steps, widens, narrows and goes back to now", async () => {
    const onValueChange = vi.fn();
    render(<Sample onValueChange={onValueChange} defaultValue={{ last: 3600 }} />);
    expect(trigger()).toHaveTextContent("Last hour, live");
    expect(screen.getByRole("button", { name: "On" })).toHaveAttribute("aria-disabled", "true");
    await press("Back");
    const from = onValueChange.mock.lastCall?.[0] as { from: number; to: number };
    expect(from.to - from.from).toBe(hour);
    expect(Math.abs(from.to - (now - hour))).toBeLessThan(1000);
    expect(onValueChange.mock.lastCall?.[1]).toEqual({ reason: "step" });
    await press("Back");
    await press("On");
    expect(trigger()).not.toHaveTextContent("live");
    await press("On");
    expect(onValueChange).toHaveBeenLastCalledWith({ last: 3600 }, { reason: "step" });

    await openIt();
    await press("Twice as long");
    expect(onValueChange).toHaveBeenLastCalledWith({ last: 7200 }, { reason: "zoom" });
    await press("Half as long");
    expect(onValueChange).toHaveBeenLastCalledWith({ last: 3600 }, { reason: "zoom" });
    await press("Last 5 minutes");
    expect(onValueChange).toHaveBeenLastCalledWith({ last: 300 }, { reason: "choose" });
    await press("Back");
    await openIt();
    await press("Now");
    expect(onValueChange).toHaveBeenLastCalledWith({ last: 300 }, { reason: "now" });
  });

  it("steps by Alt and the arrows, and leaves the arrows alone", async () => {
    const onValueChange = vi.fn();
    render(<Sample onValueChange={onValueChange} />);
    const group = screen.getByRole("group", { name: "Time shown" });
    expect(fireEvent.keyDown(group, { key: "ArrowLeft" })).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(group, { key: "ArrowLeft", altKey: true })).toBe(false);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(group, { key: "ArrowRight", altKey: true });
    expect(onValueChange).toHaveBeenLastCalledWith({ last: 900 }, { reason: "step" });
  });

  const german = {
    lastWords: ["letzte", "letzten"],
    toWords: ["bis"],
    fromWords: ["von"],
  };
  const held = (from: string, to: string) => ({ from: at(from), to: at(to) });
  it.each<[string, string, TimeWindow]>([
    ["en-US", "last 90 min", { last: 5400 }],
    ["en-US", "2h", { last: 7200 }],
    ["en-US", "Last hour", { last: 3600 }],
    ["en-US", "14:00 to 14:30", held("2026-12-24T14:00Z", "2026-12-24T14:30Z")],
    ["en-US", "from 9 until 10", held("2026-12-24T09:00Z", "2026-12-24T10:00Z")],
    ["en-US", "16:00-17:00", held("2026-12-23T16:00Z", "2026-12-23T17:00Z")],
    ["en-US", "23:00 – 01:00", held("2026-12-23T23:00Z", "2026-12-24T01:00Z")],
    ["de-DE", "letzte 90 Minuten", { last: 5400 }],
    ["de-DE", "letzte Stunde", { last: 3600 }],
    ["de-DE", "14:00 bis 14:30", held("2026-12-24T14:00Z", "2026-12-24T14:30Z")],
    ["de-DE", "von 14 Uhr bis 14.30 Uhr", held("2026-12-24T14:00Z", "2026-12-24T14:30Z")],
  ])("reads in %s: %s", async (locale, text, expected) => {
    const onValueChange = vi.fn();
    render(
      <Sample
        locale={locale}
        labels={locale === "de-DE" ? german : undefined}
        onValueChange={onValueChange}
        defaultValue={{ last: 60 }}
      />,
    );
    await openIt();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
    await press("Show");
    expect(onValueChange).toHaveBeenLastCalledWith(expected, { reason: "type" });
  });

  it.each(["last", "hour", "last 0 min", "14:00 to 15:00 to 16:00", "soon to 14:00"])(
    "can't read: %s",
    async (text) => {
      const onValueChange = vi.fn();
      render(<Sample onValueChange={onValueChange} />);
      await openIt();
      fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
      await press("Show");
      expect(onValueChange).not.toHaveBeenCalled();
    },
  );

  it("does nothing on a key that isn't an arrow, and at either end", async () => {
    const onValueChange = vi.fn();
    render(<Sample onValueChange={onValueChange} earliest={now - 900_000} />);
    const group = screen.getByRole("group", { name: "Time shown" });
    expect(fireEvent.keyDown(group, { key: "a", altKey: true })).toBe(true);
    fireEvent.keyDown(group, { key: "ArrowRight", altKey: true });
    fireEvent.keyDown(group, { key: "ArrowLeft", altKey: true });
    onValueChange.mockClear();
    fireEvent.keyDown(group, { key: "ArrowLeft", altKey: true });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("marks that it is live", async () => {
    const { container } = render(<Sample />);
    const dot = () => container.querySelector("[data-slot=live-time-window-dot]");
    expect(container.firstElementChild).toHaveAttribute("data-live");
    expect(dot()).not.toBeNull();
    await press("Back");
    expect(container.firstElementChild).not.toHaveAttribute("data-live");
    expect(dot()).toBeNull();
  });

  it("says what it understands when it can't read", async () => {
    const onValueChange = vi.fn();
    render(<Sample onValueChange={onValueChange} />);
    await openIt();
    const field = screen.getByRole("textbox", { name: "Type a time" });
    fireEvent.change(field, { target: { value: "soon" } });
    await press("Show");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Try “last 90 min” or “14:00 to 14:30”.");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("shows both days over midnight", () => {
    render(<Sample value={held("2026-12-23T23:30Z", "2026-12-24T00:30Z")} />);
    expect(trigger().textContent).toMatch(/Dec 23.*Dec 24/);
  });

  it("keeps the identity of the window between steps", async () => {
    const { result, rerender } = renderHook(({ value }) => useTimeWindow(value), {
      initialProps: { value: { last: 60 } as TimeWindow },
    });
    const first = result.current;
    expect(first).toEqual({ from: now - 60_000, to: now, live: true });
    await passTime(400);
    rerender({ value: { last: 60 } });
    expect(result.current).toBe(first);
    await passTime(700);
    expect(result.current.to).toBe(now + 1000);
    rerender({ value: { from: 1, to: 2 } });
    const still = result.current;
    await passTime(5000);
    rerender({ value: { from: 1, to: 2 } });
    expect(result.current).toBe(still);
  });

  it("keeps the exact moments after leaving live", async () => {
    const onValueChange = vi.fn();
    render(<Sample onValueChange={onValueChange} />);
    await act(() => vi.advanceTimersByTimeAsync(1234));
    await press("Back");
    const value = onValueChange.mock.lastCall?.[0] as { from: number; to: number };
    expect(value.to).toBe(now + 1234 - 900_000);
    await passTime(hour, 60_000);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("stops at the earliest moment", async () => {
    const onValueChange = vi.fn();
    render(
      <Sample
        onValueChange={onValueChange}
        defaultValue={{ last: 3600 }}
        earliest={now - 1.5 * hour}
      />,
    );
    await press("Back");
    expect(onValueChange).toHaveBeenLastCalledWith(
      { from: now - 1.5 * hour, to: now - 0.5 * hour },
      { reason: "step" },
    );
    expect(screen.getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await press("Back");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(<Sample ref={ref} className="opacity-50" />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<Sample now={now} />)).toContain("Last 15 minutes, live");
  });

  it("has no axe violations, also open", async () => {
    vi.useRealTimers();
    render(<Sample />);
    fireEvent.click(trigger());
    await screen.findByRole("textbox");
    await expectNoA11yViolations(document.body);
  });
});

it("hydrates for a German reader without a difference", async () => {
  const page = (
    <LiveTimeWindow
      defaultValue={{
        from: Date.parse("2026-12-24T10:00:00Z"),
        to: Date.parse("2026-12-24T11:00:00Z"),
      }}
    />
  );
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
  expect(container).toHaveTextContent("Dez");
  await act(async () => root.unmount());
  vi.restoreAllMocks();
});
