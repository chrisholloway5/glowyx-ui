import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEyeDropper } from "./use-eye-dropper.js";

interface Pending {
  signal: AbortSignal | undefined;
  settle: (colour: string) => void;
  fail: (error: unknown) => void;
}
interface Page extends Window {
  EyeDropper?: unknown;
}

const page = window as Page;

let pending: Pending[] = [];
let opened = 0;

/** Stands in for the browser's dropper: it stays open until a test says what happened. */
class FakeEyeDropper {
  open(options?: { signal?: AbortSignal | undefined }) {
    opened += 1;
    return new Promise<{ sRGBHex: string }>((resolve, reject) => {
      const now: Pending = {
        signal: options?.signal,
        settle: (sRGBHex) => resolve({ sRGBHex }),
        fail: (error) => reject(error),
      };
      pending.push(now);
      options?.signal?.addEventListener("abort", () => {
        reject(new DOMException("The operation was aborted.", "AbortError"));
      });
    });
  }
}

let api: ReturnType<typeof useEyeDropper>;

function Probe() {
  const dropper = useEyeDropper();
  api = dropper;
  return <output>{`${dropper.supported} ${dropper.picking}`}</output>;
}

const says = () => screen.getByRole("status").textContent;

/** The dropper that is open now. A test that finds none has a fault of its own. */
function openNow(): Pending {
  const now = pending[0];
  if (!now) throw new Error("No dropper was opened.");
  return now;
}

beforeEach(() => {
  pending = [];
  opened = 0;
  Object.defineProperty(page, "EyeDropper", {
    configurable: true,
    writable: true,
    value: FakeEyeDropper,
  });
});

afterEach(() => {
  delete page.EyeDropper;
});

describe("useEyeDropper", () => {
  it("isn't supported on a server nor without a dropper, and pick() gives null", async () => {
    expect(renderToString(<Probe />)).toContain(">false false<");
    delete page.EyeDropper;
    render(<Probe />);
    expect(says()).toBe("false false");
    let answer: string | null | undefined;
    await act(async () => {
      answer = await api.pick();
    });
    expect(answer).toBe(null);
    expect(opened).toBe(0);
    expect(says()).toBe("false false");
  });

  it("gives the colour as the browser writes it", async () => {
    render(<Probe />, { wrapper: StrictMode });
    expect(says()).toBe("true false");
    let answer: string | null | undefined;
    act(() => {
      void api.pick().then((colour) => {
        answer = colour;
      });
    });
    expect(says()).toBe("true true");
    expect(opened).toBe(1);
    await act(async () => {
      openNow().settle("#1e90ff");
    });
    expect(answer).toBe("#1e90ff");
    expect(says()).toBe("true false");
  });

  it("gives null when Escape ends it, and picking is false again", async () => {
    render(<Probe />);
    let promise: Promise<string | null> | undefined;
    act(() => {
      promise = api.pick();
    });
    expect(says()).toBe("true true");
    let answer: string | null | undefined;
    await act(async () => {
      openNow().fail(new DOMException("The user ended it.", "AbortError"));
      answer = await promise;
    });
    expect(answer).toBe(null);
    expect(says()).toBe("true false");
  });

  it("opens one dropper for two picks", async () => {
    render(<Probe />);
    let first: Promise<string | null> | undefined;
    let second: Promise<string | null> | undefined;
    act(() => {
      first = api.pick();
      second = api.pick();
    });
    expect(second).toBe(first);
    expect(opened).toBe(1);
    let answer: string | null | undefined;
    await act(async () => {
      openNow().settle("#ff0000");
      answer = await first;
    });
    expect(answer).toBe("#ff0000");
    expect(says()).toBe("true false");
  });

  it("ends the open one when cancel() is called, and its promise gives null", async () => {
    render(<Probe />);
    const promise = api.pick();
    act(() => api.cancel());
    expect(openNow().signal?.aborted).toBe(true);
    let answer: string | null | undefined;
    await act(async () => {
      answer = await promise;
    });
    expect(answer).toBe(null);
    expect(says()).toBe("true false");
    // An answer that comes after it changes nothing.
    await act(async () => {
      openNow().settle("#00ff00");
    });
    expect(answer).toBe(null);
  });

  it("ends the open one when the component goes, and its promise gives null", async () => {
    const { unmount } = render(<Probe />);
    const promise = api.pick();
    unmount();
    expect(openNow().signal?.aborted).toBe(true);
    let answer: string | null | undefined;
    await act(async () => {
      answer = await promise;
    });
    expect(answer).toBe(null);
  });

  it("opens none for a component that has gone, but does in StrictMode", async () => {
    const { unmount } = render(<Probe />, { wrapper: StrictMode });
    act(() => void api.pick());
    expect(opened).toBe(1);
    unmount();
    expect(await api.pick()).toBe(null);
    expect(opened).toBe(1);
  });

  it("keeps a dropper that is opened right after cancel()", async () => {
    render(<Probe />);
    let second: Promise<string | null> | undefined;
    act(() => {
      void api.pick();
      api.cancel();
      second = api.pick();
    });
    expect(opened).toBe(2);
    // By now the first one has said that it was ended.
    await act(async () => {});
    expect(says()).toBe("true true");
    expect(pending[1]?.signal?.aborted).toBe(false);
    await act(async () => pending[1]?.settle("#00ff00"));
    await expect(second).resolves.toBe("#00ff00");
    expect(says()).toBe("true false");
  });

  it("does nothing when cancel() is called with nothing open", () => {
    render(<Probe />);
    act(() => api.cancel());
    expect(opened).toBe(0);
    expect(says()).toBe("true false");
  });

  it("passes another error on, and lets another pick begin after it", async () => {
    render(<Probe />);
    const promise = api.pick();
    const caught = vi.fn();
    promise.catch(caught);
    await act(async () => {
      openNow().fail(new DOMException("Not from a press.", "NotAllowedError"));
    });
    expect(caught).toHaveBeenCalledTimes(1);
    const error: unknown = caught.mock.calls[0]?.[0];
    expect(error).toBeInstanceOf(DOMException);
    expect((error as DOMException).name).toBe("NotAllowedError");
    expect(says()).toBe("true false");
    act(() => {
      void api.pick();
    });
    expect(opened).toBe(2);
  });

  it("keeps the same functions on every render", () => {
    const { result, rerender } = renderHook(() => useEyeDropper());
    const first = result.current;
    rerender();
    expect(result.current.pick).toBe(first.pick);
    expect(result.current.cancel).toBe(first.cancel);
  });
});
