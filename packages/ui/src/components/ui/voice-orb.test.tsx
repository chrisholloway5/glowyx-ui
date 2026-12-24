import { act, render, screen } from "@testing-library/react";
import { Profiler } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import { VoiceOrb, type VoiceOrbState } from "./voice-orb.js";

/** The frames that were asked for and not yet drawn. */
let frames = new Map<number, FrameRequestCallback>();
let time = 0;
let id = 0;

beforeEach(() => {
  frames = new Map();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    id += 1;
    frames.set(id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (one: number) => frames.delete(one));
});
afterEach(() => {
  setReducedMotion(false);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const run = (count: number) =>
  act(() => {
    for (let i = 0; i < count; i += 1) {
      time += 16;
      const due = [...frames.values()];
      frames.clear();
      for (const callback of due) callback(time);
    }
  });
const orbs = () => [...document.querySelectorAll<HTMLElement>("[data-slot=voice-orb]")];
const see = (on = true) =>
  act(() => {
    for (const orb of orbs()) triggerIntersection(orb, on);
  });
const scale = () => Number(orbs()[0]?.style.getPropertyValue("--glowyx-voice-orb-scale"));

describe("VoiceOrb", () => {
  it("follows a voice without rendering", () => {
    let level = 0;
    const renders = vi.fn();
    render(
      <Profiler id="orb" onRender={renders}>
        <VoiceOrb state="speaking" level={() => level} />
      </Profiler>,
    );
    see();
    run(60);
    const quiet = scale();
    const before = renders.mock.calls.length;
    level = 1;
    run(60);
    expect(scale()).toBeGreaterThan(quiet + 0.1);
    expect(renders).toHaveBeenCalledTimes(before);
  });

  it("goes on from where it is when the state changes", () => {
    const { rerender } = render(<VoiceOrb state="speaking" level={1} />);
    see();
    run(60);
    const loud = scale();
    rerender(<VoiceOrb state="connecting" level={1} />);
    expect(scale()).toBeCloseTo(loud, 2);
    run(3);
    expect(scale()).toBeLessThan(loud);
    expect(scale()).toBeGreaterThan(0.77);
    run(40);
    expect(scale()).toBeCloseTo(0.76, 1);
  });

  it("asks for no frame out of view, when paused and once it rests", () => {
    const { rerender } = render(<VoiceOrb state="listening" />);
    expect(frames.size).toBe(0);
    see();
    expect(frames.size).toBe(1);
    see(false);
    expect(frames.size).toBe(0);
    see();
    rerender(<VoiceOrb state="listening" paused />);
    expect(frames.size).toBe(0);
    rerender(<VoiceOrb state="muted" />);
    expect(frames.size).toBe(1);
    run(200);
    expect(frames.size).toBe(0);
    // And begins again.
    rerender(<VoiceOrb state="idle" />);
    expect(frames.size).toBe(1);
  });

  it("asks for no frame in a hidden tab", () => {
    render(<VoiceOrb state="listening" />);
    see();
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(frames.size).toBe(0);
  });

  it("stands still with reduced motion, and its icon and shape say the state", () => {
    setReducedMotion(true);
    const { rerender } = render(<VoiceOrb state="listening" variant="ring" />);
    see();
    expect(frames.size).toBe(0);
    const line = () => document.querySelector("[data-slot=voice-orb-line]")?.getAttribute("d");
    const listening = line();
    expect(document.querySelector("[data-slot=voice-orb-icon]")).toHaveClass("motion-reduce:flex");
    expect(document.querySelector(".lucide-mic")).not.toBeNull();
    rerender(<VoiceOrb state="connecting" variant="ring" />);
    expect(line()).not.toBe(listening);
    expect(document.querySelector(".lucide-loader-circle")).not.toBeNull();
  });

  it("goes on moving when it becomes a button", () => {
    const { rerender } = render(<VoiceOrb state="speaking" level={1} variant="ring" />);
    see();
    run(60);
    const loud = scale();
    rerender(
      <VoiceOrb state="speaking" level={1} variant="ring" render={<button type="button" />} />,
    );
    see();
    run(3);
    expect(orbs()[0]?.tagName).toBe("BUTTON");
    expect(scale()).toBeCloseTo(loud, 1);
  });

  it("moves twenty orbs with one loop", () => {
    render(
      <div>
        {Array.from({ length: 20 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: they are all the same
          <VoiceOrb key={i} state="thinking" size="sm" />
        ))}
      </div>,
    );
    see();
    expect(frames.size).toBe(1);
    run(3);
    expect(frames.size).toBe(1);
  });

  it("is decoration, or an image whose name tells the state", () => {
    const { rerender } = render(<VoiceOrb state="listening" />);
    expect(orbs()[0]).toHaveAttribute("aria-hidden", "true");
    rerender(<VoiceOrb state="listening" label="Assistant" />);
    expect(screen.getByRole("img", { name: "Assistant is listening" })).toBeInTheDocument();
    rerender(
      <VoiceOrb
        state="muted"
        label="Assistent"
        stateLabel={(who, state) => `${who}: ${state === "muted" ? "stumm" : "an"}`}
      />,
    );
    expect(screen.getByRole("img", { name: "Assistent: stumm" })).toBeInTheDocument();
  });

  it("can be a button", () => {
    render(
      <VoiceOrb state="speaking" render={<button type="button" />} aria-label="Interrupt">
        <span data-testid="stop" />
      </VoiceOrb>,
    );
    const button = screen.getByRole("button", { name: "Interrupt" });
    expect(button).not.toHaveAttribute("aria-hidden");
    expect(button).toContainElement(screen.getByTestId("stop"));
  });

  it("is drawn by a server, each state in its own shape", () => {
    const states: VoiceOrbState[] = [
      "idle",
      "connecting",
      "listening",
      "thinking",
      "speaking",
      "muted",
    ];
    for (const variant of ["glow", "ring", "bars", "dots"] as const) {
      const drawn = states.map((state) =>
        renderToString(<VoiceOrb state={state} variant={variant} />).replace(
          /data-status="\w+"/,
          "",
        ),
      );
      expect(new Set(drawn).size).toBe(states.length);
      expect(drawn.join()).not.toContain("NaN");
    }
  });

  it("takes numbers that make no sense", () => {
    render(<VoiceOrb state="speaking" variant="dots" level={() => Number.NaN} />);
    see();
    run(5);
    expect(document.body.innerHTML).not.toContain("NaN");
  });
});
