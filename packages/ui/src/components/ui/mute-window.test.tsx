import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, type FormEvent } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import type { MuteValue } from "../../lib/mute-window-value.js";
import { MuteStrip, MuteWindowDialog, type MuteWindowDialogOwnProps } from "./mute-window.js";

const start = new Date("2026-05-04T10:00:00Z").getTime();
const view = (props: Partial<MuteWindowDialogOwnProps>) => (
  <MuteWindowDialog defaultOpen scope="All pumps" locale="en-US" onMute={() => {}} {...props} />
);
const why = (text: string) =>
  fireEvent.change(screen.getByRole("textbox", { name: "Why" }), { target: { value: text } });
const press = async (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
  await passTime(100);
};

describe("MuteWindow", () => {
  beforeEach(() => void vi.useFakeTimers({ now: start }));
  afterEach(() => void vi.useRealTimers());

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(<MuteStrip ref={ref} className="opacity-50" from={start} to={start + 1000} />);
    expect(ref.current).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<MuteStrip from={start} to={start + 3_600_000} now={start} />)).toContain(
      "Quiet until",
    );
  });

  it("has no axe violations", async () => {
    vi.useRealTimers();
    render(view({}));
    await screen.findByRole("dialog");
    await expectNoA11yViolations(document.body);
  });

  it("counts an hour from the press on Mute", async () => {
    const onMute = vi.fn();
    render(view({ onMute }));
    await passTime(5 * 60_000, 60_000);
    why("Planned work");
    await press("Mute");
    const value = onMute.mock.calls[0]?.[0];
    expect(value.to).toBe(start + 65 * 60_000);
    expect(value).toMatchObject({ from: null, reason: "Planned work", exceptCritical: true });
  });

  it("has words of its own when it can't mute and gives no reason", async () => {
    render(view({ onMute: () => Promise.reject() }));
    why("Planned work");
    await press("Mute");
    expect(screen.getByRole("alert")).toHaveTextContent("That didn’t work. Try again.");
  });

  it("refuses no reason, and too long, in words", async () => {
    const onMute = vi.fn();
    render(view({ onMute, lengths: [120], maxHours: 1 }));
    why("x");
    await press("Mute");
    expect(screen.getByRole("alert")).toHaveTextContent("At most 1 hour");
    expect(screen.getByRole("textbox", { name: "Why" })).not.toHaveFocus();
    // It is still too long, whatever the reason.
    why("another");
    expect(screen.getByRole("alert")).toHaveTextContent("At most 1 hour");
    expect(onMute).not.toHaveBeenCalled();
  });

  it("asks for a reason and focuses its field", async () => {
    render(view({}));
    await passTime(1000);
    await press("Mute");
    expect(screen.getByRole("alert")).toHaveTextContent("Say why");
    expect(screen.getByRole("textbox", { name: "Why" })).toHaveFocus();
  });

  it("drops a preview that comes late", async () => {
    const answers: ((total: number) => void)[] = [];
    render(
      view({
        preview: () =>
          new Promise((done) =>
            answers.push((total) => done({ total, critical: 0, examples: [] })),
          ),
      }),
    );
    await passTime(600);
    fireEvent.click(screen.getByRole("radio", { name: "30 min" }));
    await passTime(600);
    expect(answers).toHaveLength(2);
    await act(async () => answers[1]?.(7));
    await act(async () => answers[0]?.(99));
    expect(screen.getByRole("dialog")).toHaveTextContent("kept quiet 7 alarms");
  });

  it("ends once although pressed twice, and is gone when the time is up", async () => {
    const onEnd = vi.fn(() => new Promise<void>(() => {}));
    const { container } = render(<MuteStrip from={start} to={start + 660_000} onEnd={onEnd} />);
    const end = screen.getByRole("button", { name: "End" });
    fireEvent.click(end);
    fireEvent.click(end);
    expect(onEnd).toHaveBeenCalledTimes(1);
    await passTime(60_000, 1000);
    await passTime(200);
    expect(screen.getByRole("status")).toHaveTextContent("Ends in 10 min");
    expect(container.querySelector("[data-slot=mute-strip-soon]")).toHaveTextContent("10 min");
    await passTime(600_000, 1000);
    expect(container.querySelector("[data-slot=mute-strip]")).toBeNull();
  });

  it("keeps the focus in the page when the time is up", async () => {
    render(<MuteStrip from={start} to={start + 60_000} onEnd={() => {}} />);
    await act(async () => screen.getByRole("button", { name: "End" }).focus());
    await passTime(61_000, 1000);
    expect(document.activeElement).toHaveAttribute("data-slot", "mute-strip-after");
  });

  it("hydrates for a German reader without a mismatch, and then writes as they do", async () => {
    vi.useRealTimers();
    const html = renderToString(<MuteStrip from={start} to={start + 3_600_000} now={start} />);
    expect(html).toContain("11:00 AM");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    onTestFinished(() => container.remove());
    // What is asked without a language comes out German, as in that reader's browser.
    const Original = Intl.DateTimeFormat;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "DateTimeFormat").mockImplementation(German);
    const onRecoverableError = vi.fn();
    let root: Root | undefined;
    // Else its clock would go on in the tests after this one.
    onTestFinished(() => act(() => root?.unmount()));
    await act(async () => {
      root = hydrateRoot(container, <MuteStrip from={start} to={start + 3_600_000} now={start} />, {
        onRecoverableError,
      });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container.textContent).not.toMatch(/ [AP]M/);
    vi.restoreAllMocks();
  });

  it("keeps its two buttons together when they don't fit beside the text", () => {
    render(<MuteStrip from={start} to={start + 3_600_000} onExtend={() => {}} onEnd={() => {}} />);
    const [longer, end] = screen.getAllByRole("button");
    expect(longer?.parentElement).toBe(end?.parentElement);
    expect(longer?.parentElement).not.toHaveAttribute("data-slot", "mute-strip");
  });

  it("shows who and why, and offers only what it was given to do", async () => {
    const onExtend = vi.fn().mockRejectedValue(new Error("Not allowed"));
    const { container, rerender } = render(<MuteStrip from={start} to={start + 3_600_000} />);
    const strip = () => container.querySelector("[data-slot=mute-strip]");
    expect(screen.queryByRole("button")).toBeNull();
    expect(strip()).not.toHaveTextContent(",");
    expect(container.querySelector("[data-slot=mute-strip-reason]")).toBeNull();
    expect(container.querySelector("[data-slot=mute-strip-soon]")).toBeNull();
    expect(container.querySelector("[data-slot=mute-strip-failed]")).toBeNull();
    rerender(
      <MuteStrip from={start} to={start + 3_600_000} by="Ana" reason="Works" onExtend={onExtend} />,
    );
    expect(strip()).toHaveTextContent(", Ana");
    expect(strip()).toHaveTextContent("Works");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "30 min longer" })));
    expect(onExtend).toHaveBeenCalledWith(30);
    expect(screen.getByRole("alert")).toHaveTextContent("Not allowed");
  });

  it("refuses a start and an end that are gone", async () => {
    const onMute = vi.fn();
    render(
      view({
        onMute,
        defaultValue: {
          from: start - 7_200_000,
          to: start - 3_600_000,
          reason: "x",
          exceptCritical: true,
        },
      }),
    );
    await press("Mute");
    expect(screen.getByRole("alert")).toHaveTextContent("still to come");
    expect(onMute).not.toHaveBeenCalled();
  });

  it("reads and writes its beginning on the clock of the zone that holds there", async () => {
    const onMute = vi.fn();
    const planned = { from: start + 7_200_000, to: start + 10_800_000 };
    const defaultValue = { ...planned, reason: "Works", exceptCritical: true };
    const { unmount } = render(
      <DateSettingsProvider timeZone="Asia/Tokyo">
        {view({ onMute, defaultValue })}
      </DateSettingsProvider>,
    );
    const field = screen.getByLabelText("From (empty for now)");
    expect(field).toHaveValue("2026-05-04T21:00");
    fireEvent.change(field, { target: { value: "2026-05-04T22:30" } });
    await press("Mute");
    const from = Date.parse("2026-05-04T13:30:00Z");
    expect(onMute).toHaveBeenCalledWith(expect.objectContaining({ from, to: from + 3_600_000 }));
    unmount();
    render(view({ defaultValue, timeZone: "America/New_York" }));
    expect(screen.getByLabelText("From (empty for now)")).toHaveValue("2026-05-04T08:00");
  });

  it("stays while it mutes, and a late answer does not close what was opened again", async () => {
    let done = () => {};
    const onMute = () =>
      new Promise<void>((resolve) => {
        done = resolve;
      });
    const { rerender } = render(view({ onMute, open: true }));
    why("x");
    await press("Mute");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await passTime(500);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    rerender(view({ onMute, open: false }));
    await passTime(1000);
    const onOpenChange = vi.fn();
    rerender(view({ onMute, open: true, onOpenChange }));
    await passTime(1000);
    await act(async () => done());
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("stays until it has muted, whatever is pressed meanwhile, and then closes", async () => {
    let done = () => {};
    const onMute = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    const onOpenChange = vi.fn();
    render(view({ onMute, onOpenChange }));
    why("x");
    await press("Mute");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await press("Mute");
    await passTime(1000);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onMute).toHaveBeenCalledTimes(1);
    await act(async () => done());
    await passTime(1000);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows a refusal, keeps what was written, and can be sent or closed after it", async () => {
    const onMute = vi.fn().mockRejectedValueOnce(new Error("Not on your shift"));
    onMute.mockRejectedValue("no");
    render(view({ onMute }));
    why("Works");
    await press("Mute");
    expect(screen.getByRole("alert")).toHaveTextContent("Not on your shift");
    expect(screen.getByRole("textbox", { name: "Why" })).toHaveValue("Works");
    await press("Mute");
    expect(screen.getByRole("alert")).toHaveTextContent("That didn’t work. Try again.");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await passTime(1000);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("stays when the page forbids it to close", async () => {
    render(view({ onOpenChange: (_, details) => details.cancel() }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await passTime(1000);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("sends its form to itself only, and not to one around it", async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    const onMute = vi.fn();
    render(<form onSubmit={onSubmit}>{view({ onMute })}</form>);
    why("x");
    const own = document.querySelector("[data-slot=mute-window-form]") as Element;
    // Prevented, so that the browser doesn't leave the page for it.
    let isPrevented = false;
    await act(async () => {
      isPrevented = !fireEvent.submit(own);
    });
    expect(isPrevented).toBe(true);
    expect(onMute).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("asks for the preview of what the fields hold, and reads the answer out", async () => {
    const preview = vi.fn().mockResolvedValue({ total: 1400, critical: 2, examples: ["Pump 3"] });
    render(view({ preview }));
    await passTime(600);
    fireEvent.click(screen.getByRole("switch", { name: "Critical ones still ring" }));
    fireEvent.click(screen.getByRole("radio", { name: "4 h" }));
    await passTime(600);
    const [value, signal] = preview.mock.lastCall as [MuteValue, AbortSignal];
    expect(value).toMatchObject({ from: null, exceptCritical: false });
    expect(Math.round((value.to - start) / 60_000)).toBe(240);
    expect(signal.aborted).toBe(false);
    await passTime(200);
    const status = [...document.querySelectorAll("[role=status]")].map((one) => one.textContent);
    expect(status.join()).toContain("1,400 alarms, 2 of them critical");
    expect(screen.getByRole("listitem")).toHaveTextContent("Pump 3");
  });

  it("begins with the focus on the length that is chosen", async () => {
    render(view({ defaultOpen: false, children: <button type="button">Quiet</button> }));
    await press("Quiet");
    await passTime(1000);
    expect(screen.getByRole("radio", { name: "1 h" })).toHaveFocus();
  });

  it("opens from its button, and asks for no preview that nobody gives", async () => {
    render(
      <MuteWindowDialog scope="x" onMute={() => {}}>
        <button type="button">Quiet</button>
      </MuteWindowDialog>,
    );
    await press("Quiet");
    await passTime(1000);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.querySelector("[data-slot=mute-window-preview]")).toBeNull();
  });

  it("can be closed again after it was opened anew, whatever an older answer does", async () => {
    const answers: (() => void)[] = [];
    const onMute = vi.fn(() => new Promise<void>((done) => answers.push(done)));
    const onOpenChange = vi.fn();
    const props = { onMute, onOpenChange };
    const { rerender } = render(view({ ...props, open: true }));
    why("x");
    await press("Mute");
    // Closed by its owner, and opened again before the old one has left the page.
    rerender(view({ ...props, open: false }));
    rerender(view({ ...props, open: true }));
    await act(async () => answers[0]?.());
    await passTime(1000);
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
  });

  it("stays for its own send although an older one is answered meanwhile", async () => {
    const answers: (() => void)[] = [];
    const onMute = vi.fn(() => new Promise<void>((done) => answers.push(done)));
    const onOpenChange = vi.fn();
    const props = { onMute, onOpenChange };
    const { rerender } = render(view({ ...props, open: true }));
    why("x");
    await press("Mute");
    rerender(view({ ...props, open: false }));
    await passTime(1000);
    rerender(view({ ...props, open: true }));
    why("y");
    await press("Mute");
    expect(onMute).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute("aria-disabled", "true");
    await act(async () => answers[0]?.());
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onOpenChange).not.toHaveBeenCalled();
    await act(async () => answers[1]?.());
    expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
  });

  it("marks a preview that is about the fields as they were, and drops it when none comes", async () => {
    let refuse = () => {};
    const preview = vi
      .fn()
      .mockResolvedValueOnce({ total: 7, critical: 0, examples: [] })
      .mockImplementation(
        () =>
          new Promise((_, no) => {
            refuse = () => no(new Error());
          }),
      );
    render(view({ preview }));
    await passTime(600);
    const box = () => document.querySelector("[data-slot=mute-window-preview]");
    expect(box()).toHaveTextContent("7 alarms");
    expect(box()).not.toHaveAttribute("aria-busy");
    fireEvent.click(screen.getByRole("radio", { name: "30 min" }));
    expect(box()).toHaveAttribute("aria-busy", "true");
    await passTime(600);
    await act(async () => refuse());
    expect(box()).toBeNull();
  });

  it("ties the missing reason to its field until it is given", async () => {
    render(view({}));
    const field = screen.getByRole("textbox", { name: "Why" });
    expect(field).not.toHaveAttribute("aria-invalid");
    await press("Mute");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Say why");
    why("x");
    expect(field).not.toHaveAttribute("aria-invalid");
  });

  it("begins with a usual length when the one it was given is over", () => {
    const value = { from: null, to: start - 3_600_000, reason: "", exceptCritical: true };
    render(view({ value }));
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByRole("radio", { name: "1 h" })).toBeChecked();
  });

  it("offers the length it was given beside the usual ones", () => {
    const value = { from: null, to: start + 90 * 60_000, reason: "x", exceptCritical: false };
    render(view({ value }));
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(screen.getByRole("radiogroup", { name: "For how long" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "1 h 30 min" })).toBeChecked();
    expect(screen.getByRole("textbox", { name: "Why" })).toHaveValue("x");
    expect(screen.getByRole("switch", { name: "Critical ones still ring" })).not.toBeChecked();
  });

  const strip = (to: number, props: object = {}) => (
    <MuteStrip from={start} to={to} locale="en-GB" timeZone="UTC" {...props} />
  );
  const time = () => document.querySelector("[data-slot=mute-strip-time]")?.textContent;

  it("names the day where the hour alone would be another one", async () => {
    const { rerender } = render(strip(start + 11 * 3_600_000));
    await act(async () => {});
    expect(time()).toBe("Quiet until 21:00");
    rerender(strip(start + 72 * 3_600_000));
    expect(time()).toBe("Quiet until Thu 10:00");
    rerender(strip(start + 240 * 3_600_000));
    expect(time()).toMatch(/^Quiet until 14 May/);
  });

  it("says from when, until when, and that the end is near, each in its time", async () => {
    const { container } = render(strip(start + 3_600_000, { from: start + 60_000 }));
    const root = () => container.querySelector("[data-slot=mute-strip]");
    const isNow = (state: string, text: string) => {
      expect(root()).toHaveAttribute("data-state", state);
      expect(time()).toBe(text);
    };
    await act(async () => {});
    isNow("planned", "Quiet from 10:01");
    expect(root()).not.toHaveClass("border-warning");
    await passTime(60_000, 1000);
    isNow("running", "Quiet until 11:00");
    await passTime(48 * 60_000, 60_000);
    isNow("running", "Quiet until 11:00");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await passTime(60_000, 1000);
    isNow("soon", "Quiet until 11:00");
    expect(root()).toHaveClass("border-warning");
    await passTime(200);
    expect(screen.getByRole("status")).toHaveTextContent("Ends in 10 min");
  });

  it("speaks of no end before it has begun", async () => {
    const { container } = render(strip(start + 300_000, { from: start + 120_000 }));
    await passTime(1000);
    expect(time()).toBe("Quiet from 10:02");
    expect(container).not.toHaveTextContent("Ends in");
    await passTime(120_000, 1000);
    expect(container).toHaveTextContent("Ends in 3 min");
  });

  it("keeps the focus when its end comes while another window is in front", async () => {
    render(strip(start + 5000, { onEnd: () => {} }));
    const end = screen.getByRole("button", { name: "End" });
    act(() => end.focus());
    // The browser says that the focus has gone, and yet the button is still what has it.
    await act(async () => fireEvent.blur(end));
    await passTime(6000, 1000);
    expect(document.activeElement).toHaveAttribute("data-slot", "mute-strip-after");
  });

  it("says that the end is near again when it was made longer", async () => {
    const { rerender } = render(strip(start + 600_000));
    await passTime(200);
    expect(screen.getByRole("status")).toHaveTextContent("Ends in 10 min");
    await passTime(60_000, 1000);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(strip(start + 1_800_000));
    await passTime(1000);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await passTime(1_140_000, 60_000);
    // It is said a moment after the strip shows it.
    await passTime(200);
    expect(screen.getByRole("status")).toHaveTextContent("Ends in 10 min");
  });

  it.each(["no", undefined])("has words of its own for a refusal with %o", async (reason) => {
    render(strip(start + 3_600_000, { onEnd: () => Promise.reject(reason) }));
    await press("End");
    expect(screen.getByRole("alert")).toHaveTextContent("That didn’t work. Try again.");
  });

  it("says that the alarms ring again, but not of a window that was over before", async () => {
    const { unmount } = render(strip(start + 5000));
    await passTime(5500);
    expect(screen.getByRole("status")).toHaveTextContent("Alarms ring again");
    unmount();
    render(strip(start - 5000));
    await passTime(1000);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("takes no focus that has left the strip, and lets the page listen", async () => {
    const onFocus = vi.fn();
    render(strip(start + 5000, { onFocus, onEnd: () => {} }));
    const end = screen.getByRole("button", { name: "End" });
    act(() => end.focus());
    expect(onFocus).toHaveBeenCalledTimes(1);
    await act(async () => end.blur());
    await passTime(6000, 1000);
    expect(document.body).toHaveFocus();
  });
});
