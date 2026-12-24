import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import { MotionScopeContext } from "../../hooks/use-motion-scope.js";
import {
  ChartPlayer,
  type ChartPlayerProps,
  type ChartPlayerState,
  type UseChartPlayerOptions,
  useChartPlayer,
} from "./chart-player.js";

const years = [2000, 2001, 2002, 2003, 2004];

let player: ChartPlayerState<number>;
function Harness({
  steps = years,
  look,
  ...options
}: Partial<UseChartPlayerOptions<number>> & { look?: Partial<ChartPlayerProps<number>> }) {
  player = useChartPlayer({ steps, ...options });
  return <ChartPlayer player={player} label="Year" {...look} />;
}

/** Lets time pass, frame by frame, and React render after each, as in a browser. */
function pass(ms: number) {
  for (let i = 0; i < ms / 16; i++) act(() => vi.advanceTimersByTime(16));
}
const root = () => screen.getByRole("group", { name: "Year" });
const button = () => screen.getByRole("button");
const slider = () => screen.getByRole("slider", { name: "Year" });
const date = () => document.querySelector('[data-slot="chart-player-date"]')?.textContent;
const seen = (yes = true) => act(() => triggerIntersection(root(), yes));
function hide(hidden: boolean) {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(hidden ? "hidden" : "visible");
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  act(() => setReducedMotion(false));
});

describe("ChartPlayer", () => {
  it("doesn't play before it is asked to", () => {
    render(<Harness />);
    seen();
    pass(3000);
    expect(date()).toBe("2000");
    expect(button()).toHaveAccessibleName("Play");
    fireEvent.click(button());
    expect(button()).toHaveAccessibleName("Pause");
    expect(button()).not.toHaveAttribute("aria-pressed");
    pass(1100);
    expect(date()).toBe("2001");
    fireEvent.click(button());
    pass(3000);
    expect(date()).toBe("2001");
  });

  it("restarts at the end", () => {
    const onPlayingChange = vi.fn();
    render(<Harness defaultStep={3} defaultPlaying onPlayingChange={onPlayingChange} />);
    seen();
    pass(1100);
    expect(date()).toBe("2004");
    expect(onPlayingChange).toHaveBeenLastCalledWith(false);
    expect(button()).toHaveAccessibleName("Restart");
    fireEvent.click(button());
    expect(date()).toBe("2000");
    expect(player.playing).toBe(true);
  });

  it("begins again by itself in a loop, and shows the last step as long as the others", () => {
    render(<Harness defaultStep={3} defaultPlaying loop />);
    seen();
    pass(1100);
    expect(date()).toBe("2004");
    pass(700);
    expect(date()).toBe("2004");
    pass(400);
    expect(date()).toBe("2000");
    expect(player.playing).toBe(true);
  });

  it("pauses when somebody moves the slider, which reads the step", () => {
    const formatStep = (year: number) => `Year ${year}`;
    render(<Harness defaultPlaying look={{ formatStep }} />);
    seen();
    expect(slider()).toHaveAttribute("aria-valuetext", "Year 2000");
    fireEvent.change(slider(), { target: { value: "3" } });
    expect(player.playing).toBe(false);
    expect(slider()).toHaveAttribute("aria-valuetext", "Year 2003");
    pass(2000);
    expect(date()).toBe("Year 2003");
  });

  it("rests in a hidden page, out of view and in a paused scope, and goes on where it was", () => {
    const scoped = (paused: boolean) => (
      <MotionScopeContext.Provider value={{ paused, setPaused: () => {} }}>
        <Harness defaultPlaying />
      </MotionScopeContext.Provider>
    );
    const { rerender } = render(scoped(false));
    seen();
    pass(600);
    hide(true);
    pass(5000);
    hide(false);
    seen(false);
    pass(5000);
    seen();
    rerender(scoped(true));
    pass(5000);
    rerender(scoped(false));
    expect(date()).toBe("2000");
    expect(player.playing).toBe(true);
    pass(600);
    expect(date()).toBe("2001");
  });

  it("goes in whole steps, slowly and never by itself, with reduced motion", () => {
    act(() => setReducedMotion(true));
    render(<Harness defaultPlaying glide speed={4} />);
    seen();
    expect(player.playing).toBe(false);
    fireEvent.click(button());
    pass(1000);
    expect(player.position).toBe(0);
    pass(1200);
    expect(player.position).toBe(1);
  });

  it("glides between two steps only when asked, and never past the last", () => {
    const { unmount } = render(<Harness defaultPlaying />);
    seen();
    pass(500);
    expect(player.position).toBe(0);
    unmount();
    render(<Harness defaultPlaying glide />);
    seen();
    pass(500);
    expect(player.position).toBeGreaterThan(0.3);
    expect(player.position).toBeLessThan(0.7);
    expect(player.step).toBe(0);
    pass(5000);
    expect(player.position).toBe(4);
    expect(player.ended).toBe(true);
  });

  it("stands on a whole step when its owner moves it, and comes back to one", () => {
    const { rerender } = render(<Harness step={1} defaultPlaying glide />);
    seen();
    pass(500);
    expect(player.position).toBeGreaterThan(1.3);
    act(() => player.pause());
    rerender(<Harness step={3} glide />);
    expect(player.position).toBe(3);
    rerender(<Harness step={1} glide />);
    expect(player.position).toBe(1);
  });

  it("keeps its place when the speed changes on the way", () => {
    render(<Harness defaultPlaying glide look={{ speeds: [0.5, 1, 2] }} />);
    seen();
    pass(500);
    const before = player.position;
    fireEvent.change(screen.getByRole("combobox", { name: "Speed" }), { target: { value: "2" } });
    expect(player.position).toBe(before);
    pass(500);
    expect(player.position).toBeGreaterThan(before + 0.8);
  });

  it("keeps the current step by its value when others come, or takes the one before it", () => {
    const onStepChange = vi.fn();
    const { rerender } = render(<Harness defaultStep={2} onStepChange={onStepChange} />);
    rerender(
      <Harness steps={[1998, 1999, ...years]} defaultStep={2} onStepChange={onStepChange} />,
    );
    expect(date()).toBe("2002");
    expect(onStepChange).toHaveBeenLastCalledWith(4);
    rerender(<Harness steps={[2000, 2001, 2004]} onStepChange={onStepChange} />);
    expect(date()).toBe("2001");
    rerender(<Harness steps={[2010, 2011]} />);
    expect(date()).toBe("2010");
  });

  it("leaves the place to an owner who changes it together with the steps", () => {
    const onStepChange = vi.fn();
    const { rerender } = render(<Harness step={2} onStepChange={onStepChange} />);
    rerender(<Harness steps={[1998, 1999, ...years]} step={4} onStepChange={onStepChange} />);
    expect(onStepChange).not.toHaveBeenCalled();
    expect(date()).toBe("2002");
  });

  it("begins at its step when the steps come late", () => {
    const { rerender } = render(<Harness steps={[]} defaultStep={3} />);
    expect(screen.queryByRole("slider")).toBeNull();
    rerender(<Harness defaultStep={3} />);
    expect(date()).toBe("2003");
  });

  it("leaves step and playing to an owner who holds them", () => {
    const onStepChange = vi.fn();
    const onPlayingChange = vi.fn();
    const held = { step: 1, playing: false, onStepChange, onPlayingChange };
    const { rerender } = render(<Harness {...held} />);
    fireEvent.click(button());
    expect(onPlayingChange).toHaveBeenCalledWith(true);
    expect(player.playing).toBe(false);
    fireEvent.change(slider(), { target: { value: "3" } });
    expect(onStepChange).toHaveBeenLastCalledWith(3);
    expect(date()).toBe("2001");
    rerender(<Harness {...held} step={4} />);
    expect(date()).toBe("2004");
  });

  it("writes the date alone when there is nothing to play", () => {
    render(<Harness steps={[2000]} defaultPlaying />);
    expect(date()).toBe("2000");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("marks each step, but not of forty", () => {
    const ticks = () => document.querySelectorAll('[data-slot="chart-player-tick"]').length;
    const { rerender } = render(<Harness />);
    expect(ticks()).toBe(5);
    rerender(<Harness steps={Array.from({ length: 40 }, (_, i) => i)} />);
    expect(ticks()).toBe(0);
  });

  it("says the date once when it is paused, and nothing while it plays", () => {
    render(<Harness defaultPlaying />);
    seen();
    pass(2100);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    fireEvent.click(button());
    pass(600);
    expect(screen.getByRole("status")).toHaveTextContent("2002");
  });

  it("plays in strict mode, and renders on the server", async () => {
    render(
      <StrictMode>
        <Harness defaultPlaying />
      </StrictMode>,
    );
    seen();
    pass(1100);
    expect(date()).toBe("2001");
    expect(renderToString(<Harness look={{ placement: "above" }} />)).toContain("2000");
  });

  it("has no axe violations", async () => {
    render(<Harness look={{ speeds: [1, 2] }} />);
    vi.useRealTimers();
    await expectNoA11yViolations(document.body);
  });
});
