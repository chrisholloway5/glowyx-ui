import { act, fireEvent, render, screen } from "@testing-library/react";
import { Profiler } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setReducedMotion, triggerIntersection, triggerResize } from "../../../test/observers.js";
import { LiveWaveform, Waveform } from "./waveform.js";

const slot = (name: string) => document.querySelector(`[data-slot=${name}]`) as HTMLElement;
const pathIn = (name: string) => slot(name).querySelector("path")?.getAttribute("d") ?? "";
/** The heights of the bars, out of 100. */
const bars = (name: string) => [...pathIn(name).matchAll(/v([\d.]+)/g)].map(([, v]) => Number(v));

afterEach(() => {
  vi.useRealTimers();
  setReducedMotion(false);
});

describe("Waveform", () => {
  it("draws as many bars as fit, in one path, and loses no peak", () => {
    const peaks = Array(1000).fill(0.1);
    peaks[503] = 1;
    render(<Waveform peaks={peaks} />);
    act(() => triggerResize(slot("waveform-picture"), 398, 40));
    expect(bars("waveform-whole")).toHaveLength(100);
    expect(Math.max(...bars("waveform-whole"))).toBe(100);
    expect(slot("waveform").querySelectorAll("*").length).toBeLessThan(8);
    act(() => triggerResize(slot("waveform-picture"), 38, 40));
    expect(bars("waveform-whole")).toHaveLength(10);
  });

  it("draws dots for silence, for nothing, and for what isn't a number", () => {
    const { rerender } = render(<Waveform />);
    expect(bars("waveform-whole")).toHaveLength(64);
    expect(new Set(bars("waveform-whole"))).toEqual(new Set([0.01]));
    rerender(<Waveform peaks={[Number.NaN, -1, 7, 0.5]} />);
    expect(new Set(bars("waveform-whole"))).toEqual(new Set([0.01, 100, 50]));
  });

  it.each(["bars", "mirror", "line"] as const)("draws %s without a broken number", (variant) => {
    render(<Waveform variant={variant} peaks={[0.2, 1, 0.4]} />);
    expect(pathIn("waveform-whole")).not.toMatch(/NaN|undefined|Infinity/);
  });

  it("is a picture with a name, or decoration, and takes no focus", () => {
    const { rerender } = render(<Waveform peaks={[1]} label="A message" />);
    expect(screen.getByRole("img", { name: "A message" })).toBe(slot("waveform-picture"));
    rerender(<Waveform peaks={[1]} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(slot("waveform").querySelector("input,button,[tabindex]")).toBeNull();
  });

  it("shows how much was played", () => {
    const { rerender } = render(<Waveform peaks={[1]} value={30} duration={120} />);
    expect(slot("waveform-played").style.clipPath).toBe("inset(0px 75% 0px 0px)");
    rerender(<Waveform peaks={[1]} value={30} duration={null} />);
    expect(slot("waveform-played").style.clipPath).toBe("inset(0px 100% 0px 0px)");
    rerender(<Waveform peaks={[1]} />);
    expect(slot("waveform-played")).toBeNull();
  });

  it("goes to a place by the keys, and says it with the region", () => {
    const onSeek = vi.fn();
    render(
      <Waveform
        value={60}
        duration={240}
        onSeek={onSeek}
        locale="en-US"
        regions={[
          { start: 0, end: 60, label: "Welcome" },
          { start: 60, end: 240, label: "Questions" },
        ]}
      />,
    );
    const slider = screen.getByRole("slider", { name: "Seek" });
    expect(slider).toHaveAttribute("aria-valuetext", "1 minute of 4 minutes, Questions");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    fireEvent.keyDown(slider, { key: "End" });
    expect(onSeek.mock.calls).toEqual([[65], [240]]);
    expect(slot("waveform-region-labels")).toHaveTextContent("WelcomeQuestions");
  });

  it("is out of use until the length is known", () => {
    render(<Waveform onSeek={() => {}} label="Go to" />);
    expect(screen.getByRole("slider", { name: "Go to" })).toBeDisabled();
  });

  it("has times below that a reader can count in, as many as there is room for", () => {
    const { rerender } = render(<Waveform duration={95} ruler />);
    act(() => triggerResize(slot("waveform-picture"), 300, 40));
    const marks = () =>
      [...document.querySelectorAll("[data-slot=waveform-mark]")].map((mark) => mark.textContent);
    expect(marks()).toEqual(["0:00", "0:30", "1:00"]);
    act(() => triggerResize(slot("waveform-picture"), 600, 40));
    expect(marks()).toEqual([
      "0:00",
      "0:10",
      "0:20",
      "0:30",
      "0:40",
      "0:50",
      "1:00",
      "1:10",
      "1:20",
    ]);
    rerender(<Waveform duration={7200} ruler />);
    expect(marks()[1]).toBe("0:15:00");
    rerender(<Waveform duration={null} ruler />);
    expect(marks()).toEqual([]);
    expect(slot("waveform-ruler")).toBeInTheDocument();
  });

  it("has its height in the server's HTML, and takes another from a class", () => {
    const html = renderToString(<Waveform size="lg" peaks={[0.5]} />);
    expect(html).toContain("basis-(--glowyx-waveform-height,--spacing(16))");
    render(<Waveform className="h-24" id="mine" />);
    expect(slot("waveform")).toHaveClass("h-24");
    expect(slot("waveform-picture")).toHaveClass("grow", "min-h-0");
    expect(slot("waveform")).toHaveAttribute("id", "mine");
    expect(slot("waveform")).toHaveAttribute("data-size", "md");
    expect(slot("waveform")).toHaveAttribute("data-variant", "bars");
  });
});

describe("LiveWaveform", () => {
  let level = 0;
  const read = vi.fn(() => level);
  const live = () => slot("live-waveform");
  const drawn = () => bars("live-waveform-drawing");
  const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  beforeEach(() => {
    vi.useFakeTimers();
    read.mockClear();
    level = 0;
  });

  it("draws the loudest moment of each step, the newest last, without rendering", () => {
    const onRender = vi.fn();
    render(
      <Profiler id="live" onRender={onRender}>
        <LiveWaveform level={read} history={1} />
      </Profiler>,
    );
    act(() => {
      triggerResize(live(), 38, 40);
      triggerIntersection(live(), true);
    });
    onRender.mockClear();
    level = 0.8;
    pass(150);
    level = 0;
    pass(300);
    expect(drawn()).toHaveLength(11);
    expect(Math.max(...drawn())).toBe(80);
    expect(drawn().at(-1)).toBeLessThan(1);
    expect(onRender).not.toHaveBeenCalled();
    pass(2000);
    expect(Math.max(...drawn())).toBeLessThan(1);
  });

  it("asks for nothing off the screen or when it isn't active, and keeps its drawing", () => {
    level = 0.5;
    const { rerender } = render(<LiveWaveform level={read} />);
    act(() => triggerIntersection(live(), false));
    read.mockClear();
    pass(500);
    expect(read).not.toHaveBeenCalled();
    act(() => triggerIntersection(live(), true));
    pass(500);
    expect(read).toHaveBeenCalled();
    rerender(<LiveWaveform level={read} active={false} />);
    read.mockClear();
    const kept = pathIn("live-waveform-drawing");
    pass(500);
    expect(read).not.toHaveBeenCalled();
    expect(pathIn("live-waveform-drawing")).toBe(kept);
    expect(Math.max(...drawn())).toBe(50);
  });

  it("is a level that changes four times a second with reduced motion", () => {
    setReducedMotion(true);
    level = 0.5;
    render(<LiveWaveform level={read} />);
    act(() => triggerIntersection(live(), true));
    pass(0);
    expect(drawn().filter((height) => height === 50)).toHaveLength(32);
    read.mockClear();
    pass(1000);
    expect(read).toHaveBeenCalledTimes(4);
  });

  it("is decoration, and leaves the stream to its owner", () => {
    const stop = vi.fn();
    const track = Object.assign(new EventTarget(), { kind: "audio", readyState: "live", stop });
    const stream = Object.assign(new EventTarget(), {
      getTracks: () => [track],
      getAudioTracks: () => [track],
    }) as unknown as MediaStream;
    const { unmount } = render(<LiveWaveform stream={stream} />);
    expect(live()).toHaveAttribute("aria-hidden", "true");
    act(() => triggerIntersection(live(), true));
    pass(100);
    unmount();
    expect(stop).not.toHaveBeenCalled();
  });
});
