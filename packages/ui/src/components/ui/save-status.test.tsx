import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  SaveStatus,
  type SaveStatusProps,
  type UseAutosaveOptions,
  useAutosave,
} from "./save-status.js";

/** The hook with a server that answers when it is told to. */
function setup<T>(value: T | undefined, initial: Partial<UseAutosaveOptions<T>> = {}) {
  const requests: { resolve: () => void; reject: (reason?: unknown) => void }[] = [];
  const save = vi.fn(
    (_value: T, _signal: AbortSignal) =>
      new Promise<void>((resolve, reject) => {
        requests.push({ resolve, reject });
      }),
  );
  let options: UseAutosaveOptions<T> = { value, save, ...initial };
  const hook = renderHook((props: UseAutosaveOptions<T>) => useAutosave(props), {
    initialProps: options,
    wrapper: StrictMode,
  });
  return {
    ...hook,
    save,
    state: () => hook.result.current,
    sent: () => save.mock.calls.map(([sent]) => sent),
    set: (next: Partial<UseAutosaveOptions<T>>) => {
      options = { ...options, ...next };
      hook.rerender(options);
    },
    answer: (index: number) => act(async () => requests[index]?.resolve()),
    refuse: (index: number, reason: unknown = new Error("500")) =>
      act(async () => requests[index]?.reject(reason)),
  };
}

const wait = (ms: number) => act(async () => vi.advanceTimersByTime(ms));

function hide(state: "hidden" | "visible") {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-24T10:42:00Z"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useAutosave", () => {
  it("saves once after a pause, and not what it began with", async () => {
    const { set, sent, state, answer } = setup("Ada");
    await wait(5000);
    expect(state()).toMatchObject({ status: "idle", savedAt: null, error: null });
    for (const value of ["Ada L", "Ada Lo", "Ada Lov"]) {
      set({ value });
      expect(state().status).toBe("pending");
      await wait(799);
    }
    expect(sent()).toEqual([]);
    await wait(1);
    expect(sent()).toEqual(["Ada Lov"]);
    expect(state().status).toBe("saving");
    await answer(0);
    expect(state()).toMatchObject({ status: "saved", savedAt: Date.now() });
    await wait(60_000);
    expect(sent()).toHaveLength(1);
  });

  it("never has two saves at once, and the newest value comes last", async () => {
    const { set, sent, state, answer } = setup("a");
    set({ value: "b" });
    await wait(800);
    set({ value: "c" });
    await wait(800);
    set({ value: "d" });
    await wait(800);
    expect(sent()).toEqual(["b"]);
    await answer(0);
    expect(sent()).toEqual(["b", "d"]);
    expect(state().status).toBe("saving");
    await answer(1);
    expect(state().status).toBe("saved");
  });

  it("saves nothing when a value is put back, but does after a save of another", async () => {
    const { set, sent, state, answer } = setup("a");
    set({ value: "b" });
    set({ value: "a" });
    expect(state().status).toBe("idle");
    await wait(800);
    expect(sent()).toEqual([]);

    set({ value: "b" });
    await wait(800);
    // The server is getting "b", so "a" is a change now.
    set({ value: "a" });
    await wait(800);
    await answer(0);
    expect(sent()).toEqual(["b", "a"]);
  });

  it("compares objects and lists by what is in them", async () => {
    const { set, sent } = setup<object>({ name: "Ada", tags: ["x"] });
    set({ value: { name: "Ada", tags: ["x"] } });
    await wait(800);
    expect(sent()).toEqual([]);
    set({ value: { name: "Ada", tags: ["x", "y"] } });
    await wait(800);
    expect(sent()).toHaveLength(1);
  });

  it("saves at least every ten seconds while somebody types on", async () => {
    const { set, sent } = setup(0);
    for (let key = 1; key <= 21; key += 1) {
      set({ value: key });
      await wait(500);
    }
    expect(sent()).toHaveLength(1);
  });

  it("saves on blur, when hidden, when left and on unmount", async () => {
    const { set, sent, answer, unmount, save } = setup("a");
    set({ value: "b" });
    act(() => {
      document.body.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    });
    await wait(0);
    expect(sent()).toEqual(["b"]);
    await answer(0);

    set({ value: "c" });
    hide("hidden");
    expect(sent()).toEqual(["b", "c"]);
    set({ value: "d" });
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    // No answer to "c" will come, so it doesn't wait for one.
    expect(sent()).toEqual(["b", "c", "d"]);
    expect(save.mock.calls[1]?.[1].aborted).toBe(true);
    await answer(2);

    set({ value: "e" });
    unmount();
    expect(sent()).toEqual(["b", "c", "d", "e"]);
  });

  it("flush waits for what was typed while it ran", async () => {
    const { set, sent, state, answer } = setup("a");
    set({ value: "b" });
    await wait(800);
    set({ value: "c" });
    const said = vi.fn();
    act(() => {
      state().flush().then(said);
    });
    set({ value: "d" });
    await answer(0);
    expect(said).not.toHaveBeenCalled();
    expect(sent()).toEqual(["b", "d"]);
    await answer(1);
    expect(said).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("saves a new change at once on blur and when hidden, also after a failure", async () => {
    const { set, sent, refuse } = setup("a");
    set({ value: "b" });
    await wait(800);
    await refuse(0);
    // Nothing new: the failed save keeps its own time.
    hide("hidden");
    expect(sent()).toEqual(["b"]);
    set({ value: "c" });
    hide("hidden");
    expect(sent()).toEqual(["b", "c"]);
    await refuse(1);
    set({ value: "d" });
    act(() => {
      document.body.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    });
    await wait(0);
    expect(sent()).toEqual(["b", "c", "d"]);
  });

  it("waits for a pause also after changes were held back for long", async () => {
    const { set, sent } = setup("a");
    set({ value: "ada@", enabled: false });
    await wait(20_000);
    set({ value: "ada@b.co", enabled: true });
    await wait(300);
    set({ value: "ada@b.com" });
    await wait(799);
    expect(sent()).toEqual([]);
    await wait(1);
    expect(sent()).toEqual(["ada@b.com"]);
  });

  it("tries again after 2, 8 and 30 seconds, and then waits for somebody", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { set, sent, state, refuse, answer } = setup("a");
    set({ value: "b" });
    await wait(800);
    await refuse(0, "no");
    expect(state()).toMatchObject({ status: "error", error: "no" });
    for (const [index, pause] of [2000, 8000, 30_000].entries()) {
      await wait(pause - 1);
      expect(sent()).toHaveLength(index + 1);
      await wait(1);
      expect(sent()).toHaveLength(index + 2);
      await refuse(index + 1);
    }
    await wait(120_000);
    expect(sent()).toHaveLength(4);
    let saved: boolean | undefined;
    act(() => {
      state()
        .retry()
        .then((all) => {
          saved = all;
        });
    });
    await answer(4);
    expect(saved).toBe(true);
    expect(sent()).toEqual(["b", "b", "b", "b", "b"]);
    expect(state()).toMatchObject({ status: "saved", error: null });
  });

  it("doesn't repeat what shouldRetry gives up, and sends the next change", async () => {
    const { set, sent, state, refuse } = setup("a", { shouldRetry: (error) => error !== 422 });
    set({ value: "" });
    await wait(800);
    await refuse(0, 422);
    await wait(60_000);
    expect(sent()).toEqual([""]);
    // Nobody knows what the server has made of it, so also the old value goes out.
    set({ value: "a" });
    expect(state().status).toBe("error");
    await wait(800);
    expect(sent()).toEqual(["", "a"]);
  });

  it("waits for the network", async () => {
    const { set, sent, state } = setup("a");
    act(() => {
      vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
      window.dispatchEvent(new Event("offline"));
    });
    expect(state().status).toBe("idle");
    set({ value: "b" });
    await wait(5000);
    expect(state().status).toBe("offline");
    expect(sent()).toEqual([]);
    act(() => {
      vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
      window.dispatchEvent(new Event("online"));
    });
    expect(sent()).toEqual(["b"]);
  });

  it("holds changes back while it isn't enabled, and takes a loaded value for a saved one", async () => {
    const { set, sent } = setup<string>(undefined);
    set({ value: "loaded" });
    await wait(800);
    expect(sent()).toEqual([]);
    set({ value: "x", enabled: false });
    await wait(5000);
    expect(sent()).toEqual([]);
    set({ enabled: true });
    await wait(800);
    expect(sent()).toEqual(["x"]);
  });

  it("begins with the time of the record, also when that comes later", async () => {
    const savedAt = "2026-12-23T09:00:00Z";
    expect(setup("a", { savedAt }).state()).toMatchObject({
      status: "saved",
      savedAt: Date.parse(savedAt),
    });
    const { set, state } = setup<string>(undefined);
    set({ value: "a", savedAt });
    expect(state().status).toBe("saved");
  });

  it("gives up a request without an answer, and goes on", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { set, save, state } = setup("a");
    set({ value: "b" });
    await wait(800);
    await wait(60_000);
    expect(save.mock.calls[0]?.[1].aborted).toBe(true);
    expect(state().status).toBe("error");
    await wait(2000);
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("lets the browser ask while something isn't saved", async () => {
    const { set, answer } = setup("a");
    const leave = () => {
      const event = new Event("beforeunload", { cancelable: true });
      act(() => {
        window.dispatchEvent(event);
      });
      return event.defaultPrevented;
    };
    expect(leave()).toBe(false);
    set({ value: "b" });
    expect(leave()).toBe(true);
    // It was sent while the browser asked.
    await answer(0);
    expect(leave()).toBe(false);
  });
});

const root = () => document.querySelector("[data-slot=save-status]") as HTMLElement;
const seen = () => document.querySelector("[data-slot=save-status-text]")?.textContent ?? "";
const heard = () => screen.getByRole("status", { hidden: true }).textContent;

function Sign(props: SaveStatusProps) {
  return <SaveStatus locale="en-GB" timeZone="UTC" {...props} />;
}

function Name({ save }: { save: (name: string) => Promise<void> }) {
  const [name, setName] = useState("Ada");
  const { status, savedAt, retry } = useAutosave({ value: name, save });
  return (
    <>
      <input aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} />
      <Sign status={status} savedAt={savedAt} onRetry={retry} />
    </>
  );
}

describe("SaveStatus", () => {
  it("shows no spinner for a quick save, and one for a slow one", async () => {
    const { rerender } = render(<Sign status="idle" />);
    expect(seen()).toBe("");
    rerender(<Sign status="pending" />);
    expect(seen()).toBe("Not saved yet");
    rerender(<Sign status="saving" />);
    await wait(399);
    expect(seen()).toBe("Not saved yet");
    await wait(1);
    expect(seen()).toBe("Saving…");
  });

  it("says Saved for two seconds, then the time, and keeps that while somebody types", async () => {
    const savedAt = Date.now();
    const { rerender } = render(<Sign status="pending" />);
    rerender(<Sign status="saved" savedAt={savedAt} />);
    expect(seen()).toBe("Saved");
    await wait(2000);
    expect(seen()).toBe("Saved 10:42");
    rerender(<Sign status="pending" savedAt={savedAt} />);
    expect(seen()).toBe("Saved 10:42");
    expect(root()).toHaveAttribute("data-status", "pending");
  });

  it("writes the day of a save from before today", () => {
    render(<Sign status="saved" savedAt="2026-12-22T18:05:00Z" />);
    expect(seen()).toBe("Saved 22 Dec 2026, 18:05");
  });

  it("writes no time on a server, which has another clock", () => {
    const html = renderToString(<Sign status="saved" savedAt={Date.now()} />);
    expect(html).toContain(">Saved<");
  });

  it("speaks the first Saved and each new trouble, and not every save", async () => {
    const { rerender } = render(<Sign status="idle" />);
    const say = async (props: SaveStatusProps) => {
      rerender(<Sign {...props} />);
      await wait(500);
      const text = heard();
      await wait(6000);
      return text;
    };
    expect(await say({ status: "pending" })).toBe("");
    expect(await say({ status: "saving" })).toBe("");
    expect(await say({ status: "saved", savedAt: 1 })).toBe("Saved");
    expect(await say({ status: "saving", savedAt: 1 })).toBe("");
    expect(await say({ status: "saved", savedAt: 2 })).toBe("");
    expect(await say({ status: "error", savedAt: 2 })).toBe("Not saved");
    expect(await say({ status: "saving", savedAt: 2 })).toBe("");
    // The same trouble again, from a try that nobody asked for.
    expect(await say({ status: "error", savedAt: 2 })).toBe("");
    expect(await say({ status: "saved", savedAt: 3 })).toBe("Saved");
  });

  it("keeps the button and its focus while it tries, and the focus when it has helped", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<Sign status="error" onRetry={onRetry} />);
    const button = screen.getByRole("button", { name: "Try again" });
    act(() => button.focus());
    fireEvent.click(button);
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(<Sign status="saving" onRetry={onRetry} />);
    await wait(500);
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("aria-busy", "true");
    // Pressed by somebody, so the same trouble is said again.
    rerender(<Sign status="error" onRetry={onRetry} />);
    await wait(700);
    expect(heard()).toBe("Not saved");
    rerender(<Sign status="saved" onRetry={onRetry} />);
    expect(root()).toHaveFocus();
  });

  it("names the icon alone, also as a button", async () => {
    const { rerender, container } = render(<Sign variant="icon" status="saved" />);
    expect(root()).toHaveTextContent("Saved");
    rerender(<Sign variant="icon" status="error" onRetry={() => {}} />);
    expect(screen.getByRole("button")).toHaveAccessibleName("Not saved. Try again");
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("takes other words", () => {
    render(<Sign status="error" labels={{ error: "Der Name ist vergeben" }} />);
    expect(seen()).toBe("Der Name ist vergeben");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("goes with the hook", async () => {
    const save = vi.fn(async () => {});
    render(<Name save={save} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Ada Lovelace" } });
    await wait(800);
    expect(save).toHaveBeenCalledWith("Ada Lovelace", expect.any(AbortSignal));
    expect(seen()).toBe("Saved");
  });
});
