import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ComponentProps, createRef, forwardRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { IntervalTimer, IntervalTimerPlan, type IntervalTimerProps } from "./interval-timer.js";

const played: string[] = [];
let sounds = 0;
vi.mock("../../hooks/use-sound.js", () => ({
  useSound: (src: string, { enabled }: { enabled: boolean }) => {
    const name = ["tick", "phase", "end"][sounds++ % 3] ?? "";
    return {
      play: async () => {
        if (enabled && src) played.push(name);
        return true;
      },
      stop: () => {},
    };
  },
}));

const NOON = Date.parse("2026-12-24T12:00:00Z");
const work = { id: "work", label: "Work", seconds: 40, tone: "brand" } as const;
const rest = { id: "rest", label: "Rest", seconds: 20 } as const;

beforeEach(() => {
  vi.useFakeTimers({ now: NOON });
  vi.stubGlobal("OfflineAudioContext", class {});
  played.length = 0;
  sounds = 0;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "visibilityState");
});

const wait = (seconds: number) => {
  // One second after the other, as each has to be drawn before the next is waited for.
  for (let left = seconds; left > 0; left--) {
    act(() => vi.advanceTimersByTime(Math.min(1, left) * 1000));
  }
};
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const slot = (name: string) => document.querySelector(`[data-slot=interval-timer-${name}]`);
const label = () => slot("label")?.textContent;
const face = () => slot("clock")?.textContent;
const root = () => document.querySelector<HTMLElement>("[data-slot=interval-timer]");
const said = () => root()?.lastElementChild?.textContent;

const Made = forwardRef<HTMLDivElement, Partial<ComponentProps<typeof IntervalTimer>>>(
  function Made(props, ref) {
    return <IntervalTimer ref={ref} locale="en-GB" phases={[work, rest]} rounds={8} {...props} />;
  },
);

/** The app has a Start button of its own. */
function Controlled({ onRunningChange }: Pick<IntervalTimerProps, "onRunningChange">) {
  const [running, setRunning] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setRunning(!running)}>
        Whistle
      </button>
      <Made
        running={running}
        onRunningChange={(next, details) => {
          onRunningChange?.(next, details);
          setRunning(next);
        }}
      />
    </>
  );
}

describe("IntervalTimer", () => {
  it("gets ready and goes through the rounds", () => {
    const onPhaseChange = vi.fn();
    render(<Made onPhaseChange={onPhaseChange} />);
    expect(root()).toHaveAttribute("data-status", "ready");
    expect([label(), face()]).toEqual(["Get ready", "0:05"]);
    expect(slot("left")).toHaveTextContent("8:05 left");
    press("Start");
    wait(5);
    expect([label(), face()]).toEqual(["Work", "0:40"]);
    expect(slot("round")).toHaveTextContent("Round 1 of 8");
    expect(slot("next")).toHaveTextContent("Next: Rest, 0:20");
    expect(onPhaseChange).toHaveBeenLastCalledWith(work, { round: 1, reason: "time" });
    wait(40);
    expect([label(), face()]).toEqual(["Rest", "0:20"]);
    wait(20);
    expect(slot("round")).toHaveTextContent("Round 2 of 8");
    expect(onPhaseChange).toHaveBeenCalledTimes(3);
  });

  it("says each phase, and what comes after it", () => {
    render(<Made />);
    press("Start");
    wait(1);
    expect(said()).toBe("Get ready, 5 seconds, then round 1 of 8");
    wait(5);
    expect(said()).toBe("Work, 40 seconds, round 1 of 8");
    wait(40);
    expect(said()).toBe("Rest, 20 seconds, then round 2 of 8");
    wait(6);
    press("Pause");
    wait(1);
    expect(said()).toBe("Paused, 13 seconds left");
    expect(screen.getByRole("timer")).toHaveTextContent("13 seconds");
  });

  it("keeps the exact rest while it is paused", () => {
    render(<Made countIn={0} />);
    press("Start");
    wait(10);
    act(() => vi.advanceTimersByTime(400));
    press("Pause");
    expect(face()).toBe("0:30");
    expect(root()).toHaveAttribute("data-status", "paused");
    wait(500);
    expect(face()).toBe("0:30");
    press("Continue");
    act(() => vi.advanceTimersByTime(500));
    expect(face()).toBe("0:30");
    act(() => vi.advanceTimersByTime(100));
    expect(face()).toBe("0:29");
  });

  it("comes back to the right phase after a sleep, and doesn't ring late", () => {
    const onPhaseChange = vi.fn();
    render(<Made countIn={0} onPhaseChange={onPhaseChange} />);
    press("Start");
    wait(1);
    played.length = 0;
    act(() => {
      vi.setSystemTime(Date.now() + 130_000);
      window.dispatchEvent(new Event("focus"));
    });
    expect([label(), face()]).toEqual(["Work", "0:29"]);
    expect(slot("round")).toHaveTextContent("Round 3 of 8");
    expect(onPhaseChange).toHaveBeenCalledTimes(1);
    expect(onPhaseChange).toHaveBeenCalledWith(work, { round: 3, reason: "time" });
    expect(played).toEqual([]);
  });

  it("rings in a hidden tab as well", () => {
    render(<Made countIn={0} />);
    press("Start");
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    played.length = 0;
    wait(40);
    expect(played).toEqual(["tick", "tick", "tick", "phase"]);
    expect(label()).toBe("Rest");
  });

  it("marks the last three seconds in shape and in sound", () => {
    render(<Made countIn={0} rounds={1} />);
    const dots = () => slot("last")?.childElementCount;
    expect(dots()).toBe(0);
    press("Start");
    expect(played).toEqual(["phase"]);
    wait(36);
    expect(dots()).toBe(0);
    wait(1);
    expect(dots()).toBe(3);
    wait(2);
    expect(dots()).toBe(1);
    wait(1);
    expect(dots()).toBe(0);
    wait(20);
    expect(played).toEqual([
      "phase",
      ...["tick", "tick", "tick", "phase"],
      ...["tick", "tick", "tick", "end"],
    ]);
  });

  it("ends once, and begins anew", () => {
    const onEnd = vi.fn();
    const onRunningChange = vi.fn();
    render(<Made countIn={0} rounds={1} onEnd={onEnd} onRunningChange={onRunningChange} />);
    press("Start");
    wait(60);
    expect(root()).toHaveAttribute("data-status", "done");
    expect([label(), face()]).toEqual(["Done", "0:00"]);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onRunningChange).toHaveBeenLastCalledWith(false, { reason: "end" });
    wait(1);
    expect(said()).toBe("Done");
    expect(screen.getByRole("button", { name: "Next phase" })).toHaveAttribute("aria-disabled");
    press("Start");
    expect([label(), face()]).toEqual(["Work", "0:40"]);
  });

  it("skips ahead and back, while it runs and while it stands still", () => {
    const onPhaseChange = vi.fn();
    render(<Made onPhaseChange={onPhaseChange} />);
    press("Next phase");
    expect(label()).toBe("Work");
    expect(root()).toHaveAttribute("data-status", "paused");
    expect(onPhaseChange).toHaveBeenLastCalledWith(work, { round: 1, reason: "skip" });
    press("Continue");
    wait(10);
    press("Previous phase");
    expect([label(), face()]).toEqual(["Work", "0:40"]);
    expect(root()).toHaveAttribute("data-status", "running");
    press("Next phase");
    expect([label(), face()]).toEqual(["Rest", "0:20"]);
    wait(1);
    expect(face()).toBe("0:19");
    press("Previous phase");
    expect(label()).toBe("Work");
    press("Pause");
    press("Previous phase");
    expect(label()).toBe("Get ready");
    // The same place as at the first press.
    press("Next phase");
    expect(label()).toBe("Work");
  });

  it("doesn't come early after going back within a second", () => {
    render(<Made countIn={0} />);
    press("Start");
    act(() => vi.advanceTimersByTime(900));
    press("Previous phase");
    wait(39);
    act(() => vi.advanceTimersByTime(900));
    expect([label(), face()]).toEqual(["Work", "0:01"]);
    act(() => vi.advanceTimersByTime(100));
    expect(label()).toBe("Rest");
  });

  it("gives the time as the reason after a way back that led nowhere", () => {
    const onPhaseChange = vi.fn();
    render(<Made onPhaseChange={onPhaseChange} />);
    press("Start");
    press("Previous phase");
    // At once, as after a sleep.
    act(() => vi.advanceTimersByTime(5000));
    expect(onPhaseChange).toHaveBeenLastCalledWith(work, { round: 1, reason: "time" });
  });

  it("is done when the last phase is skipped", () => {
    const onEnd = vi.fn();
    render(<Made countIn={0} rounds={1} onEnd={onEnd} />);
    press("Next phase");
    expect(slot("next")).toHaveTextContent("The last phase");
    press("Next phase");
    expect(root()).toHaveAttribute("data-status", "done");
    expect(onEnd).toHaveBeenCalledTimes(1);
    press("Previous phase");
    expect([label(), face()]).toEqual(["Rest", "0:20"]);
    press("Continue");
    press("Next phase");
    expect(root()).toHaveAttribute("data-status", "done");
    expect(onEnd).toHaveBeenCalledTimes(2);
  });

  it("goes back to the start with Reset, which keeps the focus", () => {
    const onPhaseChange = vi.fn();
    render(<Made onPhaseChange={onPhaseChange} />);
    const reset = screen.getByRole("button", { name: "Reset" });
    expect(reset).toHaveAttribute("aria-disabled", "true");
    press("Start");
    wait(50);
    reset.focus();
    press("Reset");
    expect(root()).toHaveAttribute("data-status", "ready");
    expect([label(), face()]).toEqual(["Get ready", "0:05"]);
    expect(onPhaseChange).toHaveBeenLastCalledWith(null, { round: null, reason: "reset" });
    expect(reset).toHaveFocus();
  });

  it("follows running", () => {
    const onRunningChange = vi.fn();
    render(<Controlled onRunningChange={onRunningChange} />);
    press("Whistle");
    wait(6);
    expect(label()).toBe("Work");
    expect(onRunningChange).not.toHaveBeenCalled();
    press("Next phase");
    expect([label(), face()]).toEqual(["Rest", "0:20"]);
    press("Pause");
    expect(onRunningChange).toHaveBeenLastCalledWith(false, { reason: "pause" });
    wait(5);
    expect(face()).toBe("0:20");
  });

  it("goes on after a reload", () => {
    const onStateChange = vi.fn();
    const { unmount } = render(<Made onStateChange={onStateChange} />);
    press("Start");
    wait(30);
    press("Next phase");
    const kept = onStateChange.mock.lastCall?.[0];
    unmount();
    wait(12);
    render(<Made defaultState={kept} />);
    expect([label(), face()]).toEqual(["Rest", "0:08"]);
    expect(root()).toHaveAttribute("data-status", "running");
  });

  it("speaks and shakes only when that is wanted, and after a press", () => {
    const speak = vi.fn();
    const vibrate = vi.fn();
    vi.stubGlobal("speechSynthesis", { speak, cancel: vi.fn() });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        constructor(public text: string) {}
      },
    );
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    const activation = { hasBeenActive: false };
    Object.defineProperty(navigator, "userActivation", { value: activation, configurable: true });
    const cues = { speak: true, vibrate: true };
    const { rerender } = render(<Made defaultRunning cues={cues} />);
    wait(5);
    expect(speak).not.toHaveBeenCalled();
    expect(vibrate).not.toHaveBeenCalled();
    activation.hasBeenActive = true;
    wait(40);
    expect(speak).toHaveBeenCalledTimes(1);
    expect(speak.mock.lastCall?.[0]).toMatchObject({ text: "Rest", lang: "en-GB" });
    expect(vibrate.mock.calls).toEqual([[60], [60], [60], [300]]);
    expect(played).toEqual([]);
    rerender(<Made defaultRunning cues={{}} />);
    wait(20);
    expect(speak).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(navigator, "vibrate");
    Reflect.deleteProperty(navigator, "userActivation");
  });

  it("shows what to do, and phases that come once", () => {
    render(
      <Made
        countIn={0}
        rounds={2}
        phases={[
          { id: "warm-up", label: "Warm-up", seconds: 60, only: "first" },
          { ...work, description: "Squats" },
          { ...rest, only: "between" },
        ]}
      />,
    );
    expect(slot("round")).toBeEmptyDOMElement();
    press("Next phase");
    expect(slot("description")).toHaveTextContent("Squats");
    press("Next phase");
    press("Next phase");
    expect(slot("round")).toHaveTextContent("Round 2 of 2");
    expect(slot("next")).toHaveTextContent("The last phase");
  });

  it("stands still without phases", () => {
    render(<Made phases={[]} />);
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
    expect(face()).toBe("0:00");
    expect(root()).toHaveAttribute("data-status", "ready");
  });

  it("takes other words, a ref, a class and other props", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Made
        ref={ref}
        className="max-w-none"
        aria-label="Morning"
        labels={{ start: "Los", countIn: "Achtung" }}
      />,
    );
    expect(ref.current).toBe(root());
    expect(ref.current).toHaveClass("max-w-none");
    expect(ref.current).not.toHaveClass("max-w-sm");
    expect(screen.getByRole("group", { name: "Morning" })).toBe(root());
    expect(label()).toBe("Achtung");
    expect(screen.getByRole("button", { name: "Los" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next phase" })).toBeInTheDocument();
  });

  it("renders on a server, and in strict mode", () => {
    expect(renderToString(<Made />)).toContain("Get ready");
    render(
      <StrictMode>
        <Made countIn={0} />
      </StrictMode>,
    );
    press("Start");
    wait(41);
    expect([label(), face()]).toEqual(["Rest", "0:19"]);
  });

  it("has no accessibility violations", async () => {
    vi.useRealTimers();
    const { container } = render(<Made aria-label="Morning" />);
    await expectNoA11yViolations(container);
  });
});

describe("IntervalTimerPlan", () => {
  it("shows where it is, in words and in shape", () => {
    render(<IntervalTimerPlan locale="en-GB" phases={[work, rest]} rounds={2} elapsed={50} />);
    const plan = screen.getByRole("img", { name: "2 rounds, 2 minutes" });
    const states = [...plan.children].map((step) => step.getAttribute("data-state"));
    expect(states).toEqual(["over", "current", "ahead", "ahead"]);
    const fills = [...plan.children].map((step) => (step.firstElementChild as HTMLElement).style);
    expect(fills.map(({ width }) => width)).toEqual(["100%", "50%", "0%", "0%"]);
  });

  it("is filled where nothing runs", () => {
    render(<IntervalTimerPlan phases={[work, rest]} aria-label="Hill repeats" />);
    const plan = screen.getByRole("img", { name: "Hill repeats" });
    for (const step of plan.children) {
      expect(step).not.toHaveAttribute("data-state");
      expect(step.firstElementChild).toHaveStyle({ width: "100%" });
    }
  });
});
