import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { createRef, type FormEvent } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { LiveTimeWindow, type TimeWindow, useTimeWindow } from "./live-time-window.js";

const now = Date.parse("2026-12-24T15:00:00Z");
const hour = 3_600_000;
const at = (time: string) => Date.parse(time);
const held = (from: string, to: string) => ({ from: at(from), to: at(to) });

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

  it.each([
    "last",
    "hour",
    "last 0 min",
    "14:00 to 15:00 to 16:00",
    "soon to 14:00",
    "14:00 to soon",
  ])("can't read: %s", async (text) => {
    const onValueChange = vi.fn();
    render(<Sample onValueChange={onValueChange} />);
    await openIt();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
    await press("Show");
    expect(onValueChange).not.toHaveBeenCalled();
  });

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

  const back = () => screen.getByRole("button", { name: "Back" });

  it("closes and is empty again once a length is chosen or typed, without saying it twice", async () => {
    render(<Sample choices={[30, 300, 900, 7200]} max={3600} />);
    await openIt();
    // Shorter than the shortest and longer than the longest aren't offered.
    const lengths = screen.getByRole("list", { name: "Lengths" });
    expect(lengths).toHaveTextContent("Last 5 minutesLast 15 minutes");
    expect(screen.getByRole("button", { name: "Last 15 minutes" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Last 5 minutes" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await press("Last 5 minutes");
    await passTime(600);
    expect(screen.queryByRole("textbox")).toBeNull();
    // The focus is back on the button that says it.
    const said = () =>
      [...document.querySelectorAll("[role=status]")].map((node) => node.textContent).join("");
    expect(said()).toBe("");
    await openIt();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "2 min" } });
    await press("Show");
    await passTime(600);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(said()).toBe("");
    await openIt();
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("forgets a mistake when it is opened again", async () => {
    render(<Sample />);
    await openIt();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "soon" } });
    await press("Show");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(trigger());
    await passTime(300);
    await openIt();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("sends no form around it", async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Sample />
      </form>,
    );
    await openIt();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "2h" } });
    const form = screen.getByRole("textbox").closest("form") as HTMLFormElement;
    expect(fireEvent.submit(form)).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("can't get shorter than the shortest or longer than the longest", async () => {
    render(<Sample defaultValue={{ last: 60 }} max={120} />);
    await openIt();
    const pressed = (name: string) => screen.getByRole("button", { name });
    expect(pressed("Half as long")).toHaveAttribute("aria-disabled", "true");
    expect(pressed("Twice as long")).not.toHaveAttribute("aria-disabled", "true");
    await press("Twice as long");
    expect(pressed("Twice as long")).toHaveAttribute("aria-disabled", "true");
    expect(pressed("Half as long")).not.toHaveAttribute("aria-disabled", "true");
  });

  it("is out of use when it is disabled, also by keys", () => {
    const onValueChange = vi.fn();
    const value = held("2026-12-24T10:00Z", "2026-12-24T11:00Z");
    render(<Sample value={value} onValueChange={onValueChange} disabled />);
    for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled();
    const group = screen.getByRole("group", { name: "Time shown" });
    fireEvent.keyDown(group, { key: "ArrowLeft", altKey: true });
    fireEvent.keyDown(group, { key: "ArrowRight", altKey: true });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("leaves other keys with Alt alone, and what somebody else has taken", () => {
    const onValueChange = vi.fn();
    render(<Sample onValueChange={onValueChange} />);
    const group = screen.getByRole("group", { name: "Time shown" });
    for (const more of [{ ctrlKey: true }, { metaKey: true }]) {
      expect(fireEvent.keyDown(group, { key: "ArrowLeft", altKey: true, ...more })).toBe(true);
    }
    back().addEventListener("keydown", (event) => event.preventDefault());
    fireEvent.keyDown(back(), { key: "ArrowLeft", altKey: true });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("can be stepped back on a server that doesn't know the time", () => {
    const html = renderToString(<Sample earliest={now - hour} />);
    expect(html).not.toMatch(/live-time-window-back"[^>]*aria-disabled="true"/);
    expect(html).not.toContain("NaN");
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
    const { container } = render(<LiveTimeWindow ref={ref} className="opacity-50" />);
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

describe("the clock", () => {
  const last = (heard: ReturnType<typeof vi.fn>) =>
    heard.mock.lastCall?.[0] as { from: number; to: number };
  const said = () =>
    [...document.querySelectorAll("[role=status]")].map((node) => node.textContent).join("");
  const type = async (text: string) => {
    await openIt();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
    await press("Show");
  };

  it("counts from the time it is, not from the one the server gave", async () => {
    const onValueChange = vi.fn();
    render(<Sample now={now} onValueChange={onValueChange} />);
    await passTime(hour, 60_000);
    await press("Back");
    expect(last(onValueChange).to).toBeGreaterThanOrEqual(now + hour - 900_000);
    await type("15:10 to 15:40");
    expect(last(onValueChange).from).toBe(at("2026-12-24T15:10Z"));
  });

  it("goes live again with the present, not with the moment it was held", async () => {
    const heard: { from: number; to: number }[] = [];
    const { rerender } = renderHook((value: TimeWindow) => heard.push(useTimeWindow(value)), {
      initialProps: { last: 60 } as TimeWindow,
    });
    rerender({ from: 1, to: 2 });
    await passTime(hour, 60_000);
    heard.length = 0;
    rerender({ last: 60 });
    expect(Math.min(...heard.map(({ to }) => to))).toBeGreaterThanOrEqual(now + hour - 60_000);
  });

  it("names the zone at both ends where the clocks change between them", () => {
    const value = { from: at("2026-10-25T00:30Z"), to: at("2026-10-25T01:30Z") };
    render(<Sample timeZone="Europe/Berlin" value={value} />);
    expect(trigger().textContent).toMatch(/2:30.*GMT\+2.*2:30.*GMT\+1/);
  });

  it("writes the year of another year, and seconds of a short stretch", () => {
    const { rerender } = render(<Sample value={held("2024-10-25T00:30Z", "2024-10-25T01:30Z")} />);
    expect(trigger()).toHaveTextContent("2024");
    rerender(<Sample value={held("2026-12-24T10:00:05Z", "2026-12-24T10:00:50Z")} />);
    expect(trigger()).not.toHaveTextContent("2026");
    rerender(<Sample value={held("2026-12-24T10:00:05Z", "2026-12-24T11:00:50Z")} />);
    expect(trigger().textContent).not.toMatch(/:05|:50|UTC/);
    rerender(<Sample value={held("2026-12-24T10:00:05Z", "2026-12-24T10:00:50Z")} />);
    expect(trigger().textContent).toMatch(/10:00:05.*10:00:50/);
  });

  it("names the zone beside the ends", async () => {
    render(<Sample timeZone="Asia/Tokyo" />);
    await openIt();
    expect(document.querySelector("[data-slot=live-time-window-ends]")).toHaveTextContent("GMT+9");
  });

  it.each([
    ["02:30 to 03:00", "2026-03-29T01:00Z", "2026-03-29T01:30Z"],
    ["01:30 to 03:30", "2026-03-29T00:30Z", "2026-03-29T01:30Z"],
  ])("reads %s in the night of the change to summer time", async (text, from, to) => {
    vi.setSystemTime(at("2026-03-29T12:00Z"));
    const onValueChange = vi.fn();
    render(<Sample timeZone="Europe/Berlin" onValueChange={onValueChange} />);
    await type(text);
    expect(onValueChange).toHaveBeenLastCalledWith(held(from, to), { reason: "type" });
  });

  it("holds still where it is, and says so", async () => {
    const onValueChange = vi.fn();
    render(<Sample onValueChange={onValueChange} />);
    await openIt();
    const time = Date.now();
    await press("Hold still");
    expect(onValueChange).toHaveBeenLastCalledWith(
      { from: time - 900_000, to: time },
      { reason: "hold" },
    );
    await passTime(600);
    expect(said()).toMatch(/2:45.*3:00/);
    // The button in its place goes live again.
    await press("Now");
    expect(onValueChange).toHaveBeenLastCalledWith({ last: 900 }, { reason: "now" });
  });

  it("says what a step shows, and nothing of what it wasn't asked", async () => {
    const { rerender } = render(<Sample />);
    await press("Back");
    await passTime(600);
    expect(said()).toMatch(/2:30.*2:45/);
    rerender(<Sample value={held("2026-12-24T10:00Z", "2026-12-24T11:00Z")} />);
    await passTime(600);
    expect(said()).not.toContain("10:00");
  });

  it("leaves Alt and the arrows to the field", async () => {
    const onValueChange = vi.fn();
    render(<Sample onValueChange={onValueChange} />);
    await openIt();
    const field = screen.getByRole("textbox");
    expect(fireEvent.keyDown(field, { key: "ArrowLeft", altKey: true })).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("closes when it is taken out of use", async () => {
    const { rerender } = render(<Sample />);
    await openIt();
    rerender(<Sample disabled />);
    await passTime(300);
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("cuts typed times at the earliest moment, and refuses those before it", async () => {
    const onValueChange = vi.fn();
    render(<Sample onValueChange={onValueChange} earliest={now - 2 * hour} />);
    await type("10:00 to 11:00");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "10:00 to 14:00" } });
    await press("Show");
    expect(onValueChange).toHaveBeenLastCalledWith(held("2026-12-24T13:00Z", "2026-12-24T14:00Z"), {
      reason: "type",
    });
  });

  it("enlarges a held stretch around its middle, and never into what is to come", async () => {
    const onValueChange = vi.fn();
    render(
      <Sample
        onValueChange={onValueChange}
        defaultValue={held("2026-12-24T10:00Z", "2026-12-24T12:00Z")}
      />,
    );
    await openIt();
    await press("Twice as long");
    expect(last(onValueChange)).toEqual(held("2026-12-24T09:00Z", "2026-12-24T13:00Z"));
    await press("Twice as long");
    const wide = last(onValueChange);
    expect(wide.to).toBe(at("2026-12-24T15:00Z"));
    expect(wide.to - wide.from).toBe(8 * hour);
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
