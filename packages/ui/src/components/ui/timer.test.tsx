import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, Profiler, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Timer,
  TimerDisplay,
  TimerLap,
  TimerLaps,
  type TimerProps,
  TimerReset,
  TimerStart,
  type TimerState,
} from "./timer.js";

const NOON = Date.parse("2026-12-24T12:00:00Z");

beforeEach(() => {
  vi.useFakeTimers({ now: NOON });
});
afterEach(() => {
  vi.useRealTimers();
});

const wait = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000));
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const face = () => document.querySelector("[data-slot=timer-time]")?.textContent;
const words = () => document.querySelector("[data-slot=timer-words]")?.textContent;
const said = () => document.querySelector("[data-slot=timer-announcement]")?.textContent;

/** The computer sleeps or the tab is hidden: the clock goes on, and no timer comes. */
function sleep(seconds: number) {
  act(() => {
    vi.setSystemTime(Date.now() + seconds * 1000);
    window.dispatchEvent(new Event("focus"));
  });
}

function Stopwatch(props: TimerProps) {
  return (
    <Timer locale="en-GB" {...props}>
      <TimerDisplay />
      <TimerStart />
      <TimerLap />
      <TimerReset />
      <TimerLaps />
    </Timer>
  );
}

/** Its button is pressed, and the app decides. */
function Controlled({ onRunningChange, ...props }: TimerProps) {
  const [running, setRunning] = useState(false);
  return (
    <Timer
      {...props}
      running={running}
      onRunningChange={(next, details) => {
        setRunning(next);
        onRunningChange?.(next, details);
      }}
    />
  );
}

/** An app that keeps the state, and gives it back. */
function Tracker({ correction }: { correction?: string }) {
  const [state, setState] = useState<TimerState>();
  return (
    <Stopwatch
      startedAt={correction ?? state?.startedAt}
      elapsed={state?.elapsed}
      onStateChange={setState}
    />
  );
}

/** The same app, which also says whether it runs. */
function ControlledTracker() {
  const [state, setState] = useState<TimerState>();
  return (
    <Controlled startedAt={state?.startedAt} elapsed={state?.elapsed} onStateChange={setState} />
  );
}

describe("a stopwatch", () => {
  it("starts, pauses, goes on and is reset, with buttons that say so", () => {
    render(<Stopwatch />);
    expect(face()).toBe("0:00");
    expect(screen.getByRole("button", { name: "Reset" })).toHaveAttribute("aria-disabled", "true");
    press("Start");
    wait(61.5);
    expect(face()).toBe("1:01");
    press("Pause");
    wait(30);
    expect(face()).toBe("1:01");
    press("Continue");
    // The half second from before the pause counts.
    wait(0.5);
    expect(face()).toBe("1:02");
    press("Reset");
    expect(face()).toBe("0:00");
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
    wait(5);
    expect(face()).toBe("0:00");
  });

  it("is right after the clock jumped while hidden", () => {
    render(<Stopwatch defaultRunning />);
    wait(3);
    sleep(3600);
    expect(face()).toBe("1:00:03");
    wait(1);
    expect(face()).toBe("1:00:04");
  });

  it("doesn't go back when somebody sets the clock back", () => {
    render(<Stopwatch defaultRunning />);
    wait(10);
    act(() => {
      vi.setSystemTime(Date.now() - 3_600_000);
      window.dispatchEvent(new Event("focus"));
    });
    expect(face()).toBe("0:10");
    wait(2);
    expect(face()).toBe("0:12");
  });

  it("lists laps, newest first, and says in words which was best and worst", () => {
    render(<Stopwatch interval="tenth" />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const lap = screen.getByRole("button", { name: "Lap" });
    expect(lap).toHaveAttribute("aria-disabled", "true");
    press("Start");
    for (const seconds of [10.2, 8.5, 12]) {
      wait(seconds);
      press("Lap");
    }
    const rows = within(screen.getByRole("table", { name: "Laps" })).getAllByRole("row");
    expect(rows.slice(1).map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ["3Slowest", "0:12.0", "0:30.7"],
      ["2Fastest", "0:08.5", "0:18.7"],
      ["1", "0:10.2", "0:10.2"],
    ]);
    press("Reset");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("does not render the tree for tenths", () => {
    const onRender = vi.fn();
    render(
      <Profiler id="timer" onRender={onRender}>
        <Stopwatch interval="tenth" />
      </Profiler>,
    );
    expect(face()).toBe("0:00.0");
    press("Start");
    wait(0.02);
    onRender.mockClear();
    const seen = new Set<string | undefined>();
    for (let i = 0; i < 9; i++) {
      wait(0.1);
      seen.add(face());
    }
    expect(seen.size).toBe(9);
    expect(onRender).not.toHaveBeenCalled();
    wait(0.45);
    press("Pause");
    expect(face()).toBe("0:01.3");
  });
});

describe("a set time", () => {
  it("runs down, ends once and begins anew", () => {
    const onEnd = vi.fn();
    const onRunningChange = vi.fn();
    render(
      <Timer
        mode="down"
        duration={90}
        onEnd={onEnd}
        onRunningChange={onRunningChange}
        locale="en"
      />,
    );
    expect(face()).toBe("1:30");
    press("Start");
    wait(0.4);
    expect(face()).toBe("1:30");
    wait(89);
    expect(face()).toBe("0:01");
    wait(0.6);
    expect(face()).toBe("0:00");
    wait(60);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ overBy: 0 });
    expect(onRunningChange.mock.calls).toEqual([
      [true, { reason: "start" }],
      [false, { reason: "end" }],
    ]);
    press("Start");
    expect(face()).toBe("1:30");
    wait(1);
    expect(face()).toBe("1:29");
  });

  it("fires onEnd once with the time it is late", () => {
    const onEnd = vi.fn();
    render(<Timer mode="down" duration={60} defaultRunning onEnd={onEnd} />);
    wait(10);
    sleep(80);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ overBy: 30 });
    expect(face()).toBe("0:00");
    sleep(80);
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("goes on after the end when it may", () => {
    const onEnd = vi.fn();
    render(<Timer mode="down" duration={5} overrun defaultRunning onEnd={onEnd} locale="en" />);
    wait(17);
    expect(face()).toBe("+0:12");
    expect(words()).toBe("12 seconds over");
    expect(onEnd).toHaveBeenCalledOnce();
    press("Pause");
    press("Continue");
    wait(1);
    expect(face()).toBe("+0:13");
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("stops when it may no longer go on after the end, and can be started anew", () => {
    const onEnd = vi.fn();
    const onRunningChange = vi.fn();
    const timer = (overrun: boolean) => (
      <Timer
        mode="down"
        duration={5}
        overrun={overrun}
        defaultRunning
        onEnd={onEnd}
        onRunningChange={onRunningChange}
      />
    );
    const { rerender } = render(timer(true));
    wait(8);
    rerender(timer(false));
    expect(face()).toBe("0:00");
    expect(onEnd).toHaveBeenCalledOnce();
    expect(onRunningChange).toHaveBeenCalledExactlyOnceWith(false, { reason: "end" });
    press("Start");
    wait(1);
    expect(face()).toBe("0:04");
  });

  it("keeps what has passed when the duration changes", () => {
    const { rerender } = render(<Timer mode="down" duration={60} defaultRunning />);
    wait(20);
    rerender(<Timer mode="down" duration={300} defaultRunning />);
    expect(face()).toBe("4:40");
    wait(280);
    expect(face()).toBe("0:00");
    // Five minutes more, after the end.
    rerender(<Timer mode="down" duration={600} defaultRunning />);
    expect(face()).toBe("5:00");
    press("Continue");
    wait(1);
    expect(face()).toBe("4:59");
  });

  it("keeps the hours of a long one until the end, and has nothing to start without a duration", () => {
    const { unmount } = render(<Timer mode="down" duration={3600} defaultRunning />);
    expect(face()).toBe("1:00:00");
    wait(1);
    expect(face()).toBe("0:59:59");
    unmount();
    render(<Timer mode="down" />);
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
  });

  it("ends running up as well", () => {
    const onEnd = vi.fn();
    render(<Timer duration={3} defaultRunning onEnd={onEnd} />);
    wait(10);
    expect(face()).toBe("0:03");
    expect(onEnd).toHaveBeenCalledOnce();
  });
});

describe("what is kept", () => {
  it("lets it go on after mounting again", () => {
    let kept: TimerState | undefined;
    const keep = (state: TimerState) => {
      kept = state;
    };
    const { unmount } = render(<Stopwatch onStateChange={keep} />);
    press("Start");
    wait(5);
    press("Lap");
    press("Pause");
    expect(kept).toEqual({ startedAt: null, elapsed: 5, running: false, laps: [5] });
    press("Continue");
    expect(kept).toEqual({
      startedAt: "2026-12-24T12:00:05.000Z",
      elapsed: 5,
      running: true,
      laps: [5],
    });
    unmount();
    wait(600);
    render(
      <Stopwatch startedAt={kept?.startedAt} elapsed={kept?.elapsed} defaultLaps={kept?.laps} />,
    );
    expect(face()).toBe("10:05");
    expect(screen.getAllByRole("row")).toHaveLength(2);
    wait(1);
    expect(face()).toBe("10:06");
  });

  it("can come back at once, and be put right by the server", () => {
    const { rerender } = render(<Tracker />);
    press("Start");
    wait(4);
    press("Pause");
    press("Continue");
    wait(3);
    expect(face()).toBe("0:07");
    rerender(<Tracker correction="2026-12-24T11:00:00Z" />);
    expect(face()).toBe("1:00:11");
  });

  it("gives a start that is right by a clock that was set back", () => {
    const onStateChange = vi.fn();
    render(<Stopwatch defaultRunning onStateChange={onStateChange} />);
    wait(10);
    act(() => {
      vi.setSystemTime(Date.now() - 3_600_000);
      window.dispatchEvent(new Event("focus"));
    });
    press("Lap");
    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ startedAt: "2026-12-24T11:00:00.000Z", laps: [10] }),
    );
  });

  it("ends each of two times that are shown one after the other", () => {
    const onEnd = vi.fn();
    const timer = (startedAt: string) => (
      <Timer mode="down" duration={60} startedAt={startedAt} onEnd={onEnd} />
    );
    const { rerender } = render(timer("2026-12-24T11:58:00Z"));
    rerender(timer("2026-12-24T11:57:00Z"));
    expect(onEnd.mock.calls).toEqual([[{ overBy: 60 }], [{ overBy: 120 }]]);
  });

  it("says at once that time is up when it ended while nobody looked", () => {
    const onEnd = vi.fn();
    render(
      <StrictMode>
        <Timer mode="down" duration={60} startedAt="2026-12-24T11:58:00Z" onEnd={onEnd} />
      </StrictMode>,
    );
    expect(face()).toBe("0:00");
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ overBy: 60 });
  });
});

it("does what the app says when it is controlled", () => {
  const onRunningChange = vi.fn();
  const { unmount } = render(<Timer running={false} onRunningChange={onRunningChange} />);
  press("Start");
  wait(5);
  expect(onRunningChange).toHaveBeenCalledExactlyOnceWith(true, { reason: "start" });
  expect(face()).toBe("0:00");
  unmount();
  onRunningChange.mockClear();
  render(<Controlled mode="down" duration={10} onRunningChange={onRunningChange} />);
  press("Start");
  wait(4);
  expect(face()).toBe("0:06");
  press("Reset");
  expect(face()).toBe("0:10");
  press("Start");
  wait(11);
  press("Start");
  wait(1);
  expect(face()).toBe("0:09");
  expect(onRunningChange.mock.calls.map(([, { reason }]) => reason)).toEqual([
    "start",
    "reset",
    "start",
    "end",
    "start",
  ]);
});

it("keeps its time when an app controls it and gives the state back as well", () => {
  render(<ControlledTracker />);
  press("Start");
  wait(7);
  press("Pause");
  expect(face()).toBe("0:07");
  wait(20);
  press("Continue");
  wait(2);
  expect(face()).toBe("0:09");
});

describe("for screen readers", () => {
  it("says when it starts, pauses, has a minute left and ends, and never the seconds", () => {
    render(<Timer mode="down" duration={90} locale="en" />);
    expect(said()).toBe("");
    expect(screen.getByRole("timer")).not.toHaveAttribute("aria-live");
    press("Start");
    expect(said()).toBe("Started, 1 minute 30 seconds");
    wait(10);
    expect(said()).toBe("Started, 1 minute 30 seconds");
    expect(words()).toBe("1 minute 20 seconds");
    press("Pause");
    expect(said()).toBe("Paused, 1 minute 20 seconds");
    press("Continue");
    wait(20);
    expect(said()).toBe("1 minute left");
    wait(60);
    expect(said()).toBe("Time is up");
    press("Reset");
    expect(said()).toBe("");
  });

  it("says that it starts when it was reset and has a minute from the start", () => {
    const { rerender } = render(<Timer mode="down" duration={90} locale="en" />);
    press("Start");
    wait(10);
    press("Reset");
    rerender(<Timer mode="down" duration={60} locale="en" />);
    press("Start");
    wait(1);
    expect(said()).toBe("Started, 1 minute");
  });

  it("has words of the app's own", () => {
    render(<Timer labels={{ start: "Los", paused: (time) => `Halt bei ${time}` }} locale="de" />);
    press("Los");
    wait(2);
    press("Pause");
    expect(said()).toBe("Halt bei 2 Sekunden");
  });

  it("has no accessibility violations in any variant", async () => {
    vi.useRealTimers();
    const { container } = render(
      <>
        <Stopwatch aria-label="Run" defaultLaps={[4, 9, 12]} elapsed={14} />
        <Timer aria-label="Focus" variant="ring" mode="down" duration={1500} />
        <Timer aria-label="Work" variant="compact" elapsed={300} />
      </>,
    );
    expect(screen.getAllByRole("button", { name: "Reset" })).toHaveLength(3);
    await expectNoA11yViolations(container);
  });
});

describe("on a server", () => {
  const hydrate = async (page: React.ReactElement) => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => errors.mockRestore());
    const box = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => box.remove());
    box.innerHTML = renderToString(page);
    const before = face();
    vi.setSystemTime(NOON + 5000);
    const root = await act(async () => hydrateRoot(box, page));
    onTestFinished(() => act(() => root.unmount()));
    expect(errors).not.toHaveBeenCalled();
    return [before, face()];
  };

  it("shows no running time it can't know", async () => {
    const startedAt = "2026-12-24T11:50:00Z";
    expect(await hydrate(<Timer startedAt={startedAt} />)).toEqual(["-:--", "10:05"]);
  });

  it("shows it when it is told the time", async () => {
    const startedAt = "2026-12-24T11:50:00Z";
    expect(await hydrate(<Timer startedAt={startedAt} now={NOON} />)).toEqual(["10:00", "10:05"]);
  });

  it("shows the start of one that starts by itself", async () => {
    expect(await hydrate(<Timer mode="down" duration={60} defaultRunning />)).toEqual([
      "1:00",
      "1:00",
    ]);
  });
});

it("passes refs, classes and handlers on", () => {
  const root = createRef<HTMLDivElement>();
  const display = createRef<HTMLDivElement>();
  render(
    <Timer ref={root} className="gap-9" id="own">
      <TimerDisplay ref={display} className="text-primary" />
      <TimerStart onClick={(event) => event.preventDefault()}>Go</TimerStart>
    </Timer>,
  );
  expect(root.current).toHaveClass("gap-9");
  expect(root.current).toHaveAttribute("id", "own");
  expect(display.current).toBe(screen.getByRole("timer"));
  press("Go");
  wait(3);
  expect(face()).toBe("0:00");
});
