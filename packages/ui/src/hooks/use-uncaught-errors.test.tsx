import { act, render } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type UncaughtError,
  type UseUncaughtErrorsOptions,
  useUncaughtErrors,
} from "./use-uncaught-errors.js";

const fireError = (init: ErrorEventInit): void => {
  const event = new ErrorEvent("error", { bubbles: true, cancelable: true, ...init });
  act(() => void window.dispatchEvent(event));
};

/**
 * The test environment reports an error event that no listener heard as a fault of the test. A
 * listener that only takes note keeps that out, and runs after the hook, so it changes nothing the
 * hook decides.
 */
const quiet = (): (() => void) => {
  const note = (event: ErrorEvent) => {
    event.preventDefault();
  };
  window.addEventListener("error", note);
  return () => window.removeEventListener("error", note);
};

const fireRejection = (reason: unknown): void => {
  const event = new Event("unhandledrejection", { bubbles: true, cancelable: true });
  Object.assign(event, { reason, promise: Promise.resolve() });
  act(() => void window.dispatchEvent(event));
};

function Collector({
  onError,
  ...options
}: { onError: (error: UncaughtError) => unknown } & UseUncaughtErrorsOptions) {
  useUncaughtErrors(onError, options);
  return null;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("useUncaughtErrors", () => {
  it("says what kind of thing was thrown when that has no words of its own", () => {
    const said: string[] = [];
    render(<Collector onError={({ message }) => said.push(message)} />);
    // As code often does with an answer that isn't ok.
    fireRejection(new Response(null, { status: 500 }));
    fireRejection(new Event("closed"));
    fireRejection({ status: 500 });
    fireRejection(Object.create(null));
    expect(said).toEqual(["[object Response]", "[object Event]", '{"status":500}', "{}"]);
  });

  it("tells an error and a rejection, with the message and the kind", () => {
    const heard: UncaughtError[] = [];
    render(<Collector onError={(error) => heard.push(error)} />);

    fireError({
      message: "Uncaught TypeError: basket is not a function",
      error: new TypeError("basket is not a function"),
      filename: "/app/basket.ts",
      lineno: 12,
      colno: 4,
    });
    fireRejection(new Error("The save failed."));

    expect(heard).toHaveLength(2);
    expect(heard[0]).toMatchObject({
      kind: "error",
      message: "basket is not a function",
      source: "/app/basket.ts",
      line: 12,
      column: 4,
      count: 1,
    });
    expect(heard[0]?.error).toBeInstanceOf(TypeError);
    expect(heard[1]).toMatchObject({ kind: "promise", message: "The save failed.", count: 1 });
  });

  it("tells the same error once, and once more with its count after a minute", () => {
    vi.useFakeTimers();
    const heard: UncaughtError[] = [];
    render(<Collector onError={(error) => heard.push(error)} />);

    const once = () =>
      fireError({
        message: "Same error",
        error: new Error("Same error"),
        filename: "/app/frame.ts",
        lineno: 3,
        colno: 1,
      });
    for (let i = 0; i < 100; i += 1) once();

    expect(heard).toHaveLength(1);
    expect(heard[0]?.count).toBe(1);

    vi.advanceTimersByTime(60_000);
    once();

    expect(heard).toHaveLength(2);
    expect(heard[1]?.count).toBe(100);
  });

  it("tells at most ten different errors in a minute", () => {
    const heard: UncaughtError[] = [];
    render(<Collector onError={(error) => heard.push(error)} />);

    for (let i = 0; i < 15; i += 1) {
      fireError({ message: `Broken ${i}`, error: new Error(`Broken ${i}`) });
    }

    expect(heard).toHaveLength(10);
    expect(heard.map((error) => error.message)).toEqual(
      Array.from({ length: 10 }, (_, i) => `Broken ${i}`),
    );
  });

  it("leaves out ResizeObserver, an AbortError, what ignore names and what was dealt with", () => {
    const heard: UncaughtError[] = [];
    const ignore = [/^chrome-extension:/];
    render(<Collector onError={(error) => heard.push(error)} ignore={ignore} />);

    fireError({
      message: "ResizeObserver loop completed with undelivered notifications.",
      error: new Error("ResizeObserver loop completed with undelivered notifications."),
    });
    fireError({ message: "ResizeObserver loop limit exceeded" });
    fireRejection(Object.assign(new Error("Aborted"), { name: "AbortError" }));
    fireError({
      message: "The extension broke.",
      error: new Error("The extension broke."),
      filename: "chrome-extension://abcdefg/content.js",
    });

    const dealt = new ErrorEvent("error", {
      bubbles: true,
      cancelable: true,
      message: "Somebody dealt with it",
      error: new Error("Somebody dealt with it"),
    });
    dealt.preventDefault();
    act(() => void window.dispatchEvent(dealt));

    expect(heard).toHaveLength(0);

    fireError({ message: "A real error", error: new Error("A real error") });
    expect(heard).toHaveLength(1);
  });

  it("gives a message to read for a rejection with no reason or with an object", () => {
    const heard: UncaughtError[] = [];
    render(<Collector onError={(error) => heard.push(error)} />);

    fireRejection(undefined);
    fireRejection({ code: "E_FULL" });
    fireRejection({ name: "DiskFull" });

    expect(heard.map((error) => error.message)).toEqual([
      "Rejected without a reason",
      '{"code":"E_FULL"}',
      "DiskFull",
    ]);
  });

  it("reads a pattern with the flag g from its beginning each time", () => {
    const onError = vi.fn();
    render(<Collector onError={onError} ignore={[/extension/g, "Harmless"]} />);
    for (let i = 0; i < 3; i += 1) fireError({ message: "An extension broke" });
    fireError({ message: "Harmless thing" });
    expect(onError).not.toHaveBeenCalled();
  });

  it("counts what came while there were too many reports", () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    render(<Collector onError={onError} limit={1} />);
    fireError({ message: "First" });
    fireError({ message: "Second" });
    fireError({ message: "Second" });
    expect(onError).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    fireError({ message: "Second" });
    expect(onError).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: "Second", count: 3 }),
    );
  });

  it("tells an error of a script of another site once", () => {
    const heard: UncaughtError[] = [];
    render(<Collector onError={(error) => heard.push(error)} />);

    fireError({ message: "Script error." });
    fireError({ message: "Script error." });

    expect(heard).toHaveLength(1);
    expect(heard[0]?.message).toBe("Script error.");
    expect(heard[0]?.source).toBeUndefined();
  });

  it("does not tell an error of onError to onError again", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const onError = vi.fn(() => {
      throw new Error("The handler broke.");
    });
    render(<Collector onError={onError} />);

    fireError({ message: "First", error: new Error("First") });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledTimes(1);

    fireError({ message: "Second", error: new Error("Second") });
    expect(onError).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("takes a report that fails later for its own business", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const cause = new Error("The service is down.");
    const onError = vi.fn(() => Promise.reject(cause));
    render(<Collector onError={onError} />);
    fireError({ message: "First", error: new Error("First") });
    await act(async () => {});
    // An unhandled rejection would fail this test.
    expect(onError).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(expect.any(String), cause);
  });

  it("hears nothing after unmounting", () => {
    const heard: UncaughtError[] = [];
    const view = render(<Collector onError={(error) => heard.push(error)} />);
    const stop = quiet();

    fireError({ message: "Before", error: new Error("Before") });
    expect(heard).toHaveLength(1);

    view.unmount();
    fireError({ message: "After", error: new Error("After") });
    fireRejection(new Error("After"));

    expect(heard).toHaveLength(1);
    stop();
  });

  it("hears nothing while enabled is false, and hears again when it is true", () => {
    const heard: UncaughtError[] = [];
    const { rerender } = render(
      <Collector onError={(error) => heard.push(error)} enabled={false} />,
    );
    const stop = quiet();

    fireError({ message: "Asleep", error: new Error("Asleep") });
    expect(heard).toHaveLength(0);

    stop();
    rerender(<Collector onError={(error) => heard.push(error)} />);
    fireError({ message: "Awake", error: new Error("Awake") });
    expect(heard).toHaveLength(1);
    expect(heard[0]?.message).toBe("Awake");
  });

  it("runs the newest function without adding it again", () => {
    const first = vi.fn();
    const second = vi.fn();
    const add = vi.spyOn(window, "addEventListener");
    const { rerender } = render(<Collector onError={first} />);

    rerender(<Collector onError={second} />);
    fireError({ message: "Once", error: new Error("Once") });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    expect(add.mock.calls.filter(([type]) => type === "error")).toHaveLength(1);
  });

  it("listens once in StrictMode, and leaves nothing", () => {
    const heard: UncaughtError[] = [];
    const view = render(<Collector onError={(error) => heard.push(error)} />, {
      wrapper: StrictMode,
    });
    const stop = quiet();

    fireError({ message: "Once", error: new Error("Once") });
    expect(heard).toHaveLength(1);

    view.unmount();
    fireError({ message: "Gone", error: new Error("Gone") });
    expect(heard).toHaveLength(1);
    stop();
  });

  it("renders on a server", () => {
    expect(renderToString(<Collector onError={() => {}} />)).toBe("");
  });
});
