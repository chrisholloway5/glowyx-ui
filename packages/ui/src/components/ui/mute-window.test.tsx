import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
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

  it("refuses no reason, and too long, in words", async () => {
    const onMute = vi.fn();
    render(view({ onMute, lengths: [120], maxHours: 1 }));
    why("x");
    await press("Mute");
    expect(screen.getByRole("alert")).toHaveTextContent("At most 1 hours");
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
    await passTime(600_000, 1000);
    expect(container.querySelector("[data-slot=mute-strip]")).toBeNull();
  });

  it("keeps the focus in the page when the time is up", async () => {
    render(<MuteStrip from={start} to={start + 60_000} onEnd={() => {}} />);
    await act(async () => screen.getByRole("button", { name: "End" }).focus());
    await passTime(61_000, 1000);
    expect(document.activeElement).toHaveAttribute("data-slot", "mute-strip-after");
  });
});
