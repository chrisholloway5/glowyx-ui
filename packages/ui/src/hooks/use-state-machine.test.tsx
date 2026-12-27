import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { type StateMachine, useStateMachine } from "./use-state-machine.js";

/** A form that is sent. A new object each time, as one that is written in a component. */
const machine = () =>
  ({
    initial: "idle",
    states: {
      idle: { on: { SUBMIT: "sending" } },
      sending: { on: { DONE: "sent", FAIL: "failed" } },
      failed: { on: { SUBMIT: "sending" } },
      sent: {},
    },
  }) as const;

/** A machine whose events are open strings, to send a name no state knows. */
const open: StateMachine = {
  initial: "idle",
  states: { idle: { on: { SUBMIT: "sending" } }, sending: { on: { DONE: "sent" } }, sent: {} },
};

const start = () => renderHook(() => useStateMachine(machine()));

const entered: string[] = [];

function Entering() {
  const { state, can } = useStateMachine({
    initial: "idle",
    states: {
      idle: {
        on: { SUBMIT: "sending" },
        enter: () => {
          entered.push("idle");
        },
      },
      sending: { on: { DONE: "sent" } },
      sent: {},
    },
  });
  return <p>{`${state} ${String(can("SUBMIT"))}`}</p>;
}

function Waiting() {
  const { state, can } = useStateMachine(machine());
  return <p>{`${state} ${String(can("SUBMIT"))}`}</p>;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("useStateMachine", () => {
  it("begins in the first state and goes where the event leads", () => {
    const { result } = start();
    expect(result.current.state).toBe("idle");
    act(() => result.current.send("SUBMIT"));
    expect(result.current.state).toBe("sending");
    act(() => result.current.send("FAIL"));
    expect(result.current.state).toBe("failed");
    act(() => result.current.send("SUBMIT"));
    expect(result.current.state).toBe("sending");
    act(() => result.current.send("DONE"));
    expect(result.current.state).toBe("sent");
  });

  it("stays where it is for an event the state doesn't know, also one every object has", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useStateMachine(open, { onChange }));
    act(() => result.current.send("DONE"));
    expect(result.current.state).toBe("idle");
    act(() => result.current.send("constructor"));
    act(() => result.current.send("__proto__"));
    expect(result.current.state).toBe("idle");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("takes two events in one go one after the other, each from where the one before led", () => {
    const { result } = renderHook(() => useStateMachine(open));
    act(() => {
      // The first knows no DONE, so it is lost; the second and the third go on one after the other.
      result.current.send("DONE");
      result.current.send("SUBMIT");
      result.current.send("DONE");
    });
    expect(result.current.state).toBe("sent");
  });

  it("says whether the present state knows the event, and changes its mind with the state", () => {
    const { result } = start();
    expect(result.current.can("SUBMIT")).toBe(true);
    expect(result.current.can("DONE")).toBe(false);
    const before = result.current.can;
    act(() => result.current.send("SUBMIT"));
    expect(result.current.can("SUBMIT")).toBe(false);
    expect(result.current.can("DONE")).toBe(true);
    expect(result.current.can).not.toBe(before);
  });

  it("runs enter on entry, its cleanup on leaving and on unmounting, and aborts the signal", () => {
    const entries: string[] = [];
    const cleanups: string[] = [];
    const signals: AbortSignal[] = [];
    const { result, unmount } = renderHook(() =>
      useStateMachine({
        initial: "idle",
        states: {
          idle: {
            on: { SUBMIT: "sending" },
            enter: () => {
              entries.push("idle");
              return () => {
                cleanups.push("idle");
              };
            },
          },
          sending: {
            on: { DONE: "sent" },
            enter: (context) => {
              entries.push("sending");
              signals.push(context.signal);
              return () => {
                cleanups.push("sending");
              };
            },
          },
          sent: {},
        },
      }),
    );
    expect(entries).toEqual(["idle"]);
    expect(signals).toHaveLength(0);
    act(() => result.current.send("SUBMIT"));
    expect(entries).toEqual(["idle", "sending"]);
    expect(cleanups).toEqual(["idle"]);
    expect(signals[0]?.aborted).toBe(false);
    act(() => result.current.send("DONE"));
    expect(entries).toEqual(["idle", "sending"]);
    expect(cleanups).toEqual(["idle", "sending"]);
    expect(signals[0]?.aborted).toBe(true);
    unmount();
    expect(cleanups).toEqual(["idle", "sending"]);
  });

  it("leaves a late answer of a state that is over alone", () => {
    const sends: ((event: "DONE") => void)[] = [];
    const { result } = renderHook(() =>
      useStateMachine({
        initial: "idle",
        states: {
          idle: { on: { SUBMIT: "sending" } },
          sending: {
            on: { FAIL: "failed", DONE: "sent" },
            enter: (context) => {
              sends.push(context.send);
            },
          },
          failed: { on: { SUBMIT: "sending" } },
          sent: {},
        },
      }),
    );
    act(() => result.current.send("SUBMIT"));
    const first = sends[0];
    act(() => result.current.send("FAIL"));
    act(() => result.current.send("SUBMIT"));
    expect(result.current.state).toBe("sending");
    expect(sends).toHaveLength(2);
    // The end of the first request comes after the second has begun: it closes nothing.
    act(() => first?.("DONE"));
    expect(result.current.state).toBe("sending");
    act(() => sends[1]?.("DONE"));
    expect(result.current.state).toBe("sent");
  });

  it("goes on by itself after, and not when it was left before", () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() =>
      useStateMachine({
        initial: "idle",
        states: {
          idle: { on: { SUBMIT: "sending" } },
          sending: { on: { DONE: "sent" }, after: { 1000: "failed" } },
          failed: { on: { SUBMIT: "sending" } },
          sent: { on: { SUBMIT: "sending" } },
        },
      }),
    );
    act(() => result.current.send("SUBMIT"));
    expect(vi.getTimerCount()).toBe(1);
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(result.current.state).toBe("sending");
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.state).toBe("failed");
    expect(vi.getTimerCount()).toBe(0);
    // Left before its time comes: the timer is gone with the state.
    act(() => result.current.send("SUBMIT"));
    act(() => result.current.send("DONE"));
    expect(result.current.state).toBe("sent");
    expect(vi.getTimerCount()).toBe(0);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.state).toBe("sent");
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("waits without an end for a time that no timer can wait", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useStateMachine({
        initial: "open",
        states: {
          open: { after: { 2592000000: "late", [Infinity]: "never" } },
          late: {},
          never: {},
        },
      }),
    );
    expect(vi.getTimerCount()).toBe(0);
    expect(result.current.state).toBe("open");
  });

  it("enters no state that is left again before it is drawn", () => {
    const entries: string[] = [];
    const enter = (name: string) => () => {
      entries.push(name);
    };
    const { result } = renderHook(() =>
      useStateMachine({
        initial: "idle",
        states: {
          idle: { on: { SUBMIT: "sending" } },
          sending: { on: { DONE: "sent" }, enter: enter("sending") },
          sent: { enter: enter("sent") },
        },
      }),
    );
    act(() => {
      result.current.send("SUBMIT");
      result.current.send("DONE");
    });
    expect(entries).toEqual(["sent"]);
  });

  it("begins the same state anew when an event names it", () => {
    vi.useFakeTimers();
    const entries: number[] = [];
    const { result } = renderHook(() =>
      useStateMachine({
        initial: "idle",
        states: {
          idle: { on: { SUBMIT: "sending" } },
          sending: {
            on: { RETRY: "sending", DONE: "sent" },
            after: { 1000: "failed" },
            enter: () => {
              entries.push(entries.length + 1);
              return () => undefined;
            },
          },
          failed: {},
          sent: {},
        },
      }),
    );
    act(() => result.current.send("SUBMIT"));
    expect(entries).toEqual([1]);
    act(() => result.current.send("RETRY"));
    expect(result.current.state).toBe("sending");
    expect(entries).toEqual([1, 2]);
    // The new entry has its own time, begun anew.
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(result.current.state).toBe("sending");
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.state).toBe("failed");
  });

  it("calls onChange once for each change, and says null after", () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useStateMachine(
        {
          initial: "idle",
          states: {
            idle: { on: { SUBMIT: "sending" } },
            sending: { on: { DONE: "sent" }, after: { 1000: "failed" } },
            failed: { on: { SUBMIT: "sending" } },
            sent: { on: { SUBMIT: "sending" } },
          },
        },
        { onChange },
      ),
    );
    act(() => result.current.send("SUBMIT"));
    act(() => result.current.send("DONE"));
    expect(onChange.mock.calls).toEqual([
      ["sending", "idle", "SUBMIT"],
      ["sent", "sending", "DONE"],
    ]);
    act(() => result.current.send("SUBMIT"));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onChange.mock.calls).toEqual([
      ["sending", "idle", "SUBMIT"],
      ["sent", "sending", "DONE"],
      ["sending", "sent", "SUBMIT"],
      ["failed", "sending", null],
    ]);
  });

  it("starts nothing anew when the machine is a new object at each render", () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(() => useStateMachine(machine(), { onChange }));
    act(() => result.current.send("SUBMIT"));
    rerender();
    rerender();
    expect(result.current.state).toBe("sending");
    expect(onChange).toHaveBeenCalledTimes(1);
    act(() => result.current.send("DONE"));
    expect(result.current.state).toBe("sent");
  });

  it("sees the newest machine, whose functions know the newest props", () => {
    const { result, rerender } = renderHook(
      ({ target }: { target: "left" | "right" }) =>
        useStateMachine({
          initial: "middle",
          states: { middle: { on: { GO: target } }, left: {}, right: {} },
        }),
      { initialProps: { target: "left" } },
    );
    rerender({ target: "right" });
    act(() => result.current.send("GO"));
    expect(result.current.state).toBe("right");
  });

  it("does nothing when the time of a state is up that an event has just ended", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useStateMachine({
        initial: "open",
        states: {
          open: { on: { CLOSE: "closed" }, after: { 1000: "late" } },
          closed: {},
          late: {},
        },
      }),
    );
    act(() => {
      result.current.send("CLOSE");
      // React hasn't drawn it yet, so the timer is still there.
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.state).toBe("closed");
  });

  it("knows the names", () => {
    renderHook(() => {
      const { state, send } = useStateMachine({
        initial: "idle",
        states: { idle: { on: { SUBMIT: "sending" } }, sending: { on: { DONE: "idle" } } },
      });
      expectTypeOf(state).toEqualTypeOf<"idle" | "sending">();
      expectTypeOf(send).toEqualTypeOf<(event: "SUBMIT" | "DONE") => void>();
      // @ts-expect-error no such state
      useStateMachine({ initial: "idle", states: { idle: { on: { SUBMIT: "sendin" } } } });
      // @ts-expect-error no such state to begin in
      useStateMachine({ initial: "idel", states: { idle: {} } });
    });
  });

  it("enters, leaves and enters again in StrictMode, and cleans up on unmounting", () => {
    const entries: string[] = [];
    const cleanups: string[] = [];
    const { result, unmount } = renderHook(
      () =>
        useStateMachine({
          initial: "idle",
          states: {
            idle: {
              on: { SUBMIT: "sending" },
              enter: () => {
                entries.push("idle");
                return () => {
                  cleanups.push("idle");
                };
              },
            },
            sending: {
              on: { DONE: "sent" },
              enter: () => {
                entries.push("sending");
                return () => {
                  cleanups.push("sending");
                };
              },
            },
            sent: {},
          },
        }),
      { wrapper: StrictMode },
    );
    expect(entries).toEqual(["idle", "idle"]);
    expect(cleanups).toEqual(["idle"]);
    act(() => result.current.send("SUBMIT"));
    expect(entries).toEqual(["idle", "idle", "sending"]);
    expect(cleanups).toEqual(["idle", "idle"]);
    unmount();
    expect(cleanups).toEqual(["idle", "idle", "sending"]);
  });

  it("is in its first state on a server, and runs no enter", () => {
    expect(renderToString(<Entering />)).toBe("<p>idle true</p>");
    expect(entered).toEqual([]);
    expect(renderToString(<Waiting />)).toBe("<p>idle true</p>");
  });
});
