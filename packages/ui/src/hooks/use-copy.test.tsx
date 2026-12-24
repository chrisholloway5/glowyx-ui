import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type CopySource, copyText } from "../lib/copy-text.js";
import { type UseCopyOptions, useCopy } from "./use-copy.js";

vi.mock("../lib/copy-text.js", () => ({ copyText: vi.fn() }));

/** What stands on the made-up clipboard, and whether it takes anything. */
let clipboard = "";
let refuses = false;

/** A text that arrives when it is told to. */
function slow(text: string) {
  let arrive = () => {};
  const promise = new Promise<string>((resolve) => {
    arrive = () => resolve(text);
  });
  return { source: () => promise, arrive: () => act(async () => arrive()) };
}

const start = (options?: UseCopyOptions) =>
  renderHook((props: UseCopyOptions | undefined) => useCopy(props), {
    initialProps: options,
    wrapper: StrictMode,
  });
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

function Probe() {
  return useCopy().status;
}

describe("useCopy", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clipboard = "";
    refuses = false;
    vi.mocked(copyText)
      .mockReset()
      .mockImplementation(async (source: CopySource) => {
        try {
          const found = typeof source === "function" ? await source() : source;
          if (refuses) return false;
          clipboard = typeof found === "string" ? found : found.text;
          return true;
        } catch {
          return false;
        }
      });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("says copied only once the text is there, for two seconds", async () => {
    const { result } = start();
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = result.current.copy("a line");
    });
    expect(result.current).toMatchObject({ status: "idle", copied: false });
    await act(async () => expect(await answer).toBe(true));
    expect(result.current).toMatchObject({ status: "copied", copied: true });
    expect(clipboard).toBe("a line");
    pass(1999);
    expect(result.current.copied).toBe(true);
    pass(1);
    expect(result.current.status).toBe("idle");
  });

  it("says failed when it is refused, for as long", async () => {
    refuses = true;
    const { result } = start();
    await act(async () => expect(await result.current.copy("a line")).toBe(false));
    expect(result.current).toMatchObject({ status: "failed", copied: false });
    pass(2000);
    expect(result.current.status).toBe("idle");
  });

  it("starts the time anew with a second copy, and keeps the tick meanwhile", async () => {
    const { result } = start();
    await act(() => result.current.copy("one"));
    pass(1500);
    act(() => void result.current.copy("two"));
    expect(result.current.copied).toBe(true);
    await act(async () => {});
    pass(1999);
    expect(result.current.copied).toBe(true);
    pass(1);
    expect(result.current.copied).toBe(false);
  });

  it("says copying while text is fetched, and failed when there is none", async () => {
    const { result } = start();
    const link = slow("a link");
    act(() => void result.current.copy(link.source));
    expect(result.current.status).toBe("copying");
    pass(10_000);
    expect(result.current.status).toBe("copying");
    await link.arrive();
    expect(result.current.status).toBe("copied");
    await act(() => result.current.copy(() => Promise.reject(new Error("offline"))));
    expect(result.current.status).toBe("failed");
  });

  it("lets the later of two slow copies decide, on the clipboard too", async () => {
    const { result } = start();
    const first = slow("first");
    const second = slow("second");
    let firstAnswer: Promise<boolean> | undefined;
    act(() => {
      firstAnswer = result.current.copy(first.source);
      void result.current.copy(second.source);
    });
    await second.arrive();
    pass(2000);
    await first.arrive();
    expect(await firstAnswer).toBe(false);
    expect(result.current.status).toBe("idle");
    expect(clipboard).toBe("second");
  });

  it("keeps the answer until reset with Infinity", async () => {
    const { result } = start({ resetAfter: Number.POSITIVE_INFINITY });
    await act(() => result.current.copy("one"));
    expect(vi.getTimerCount()).toBe(0);
    act(() => result.current.reset());
    expect(result.current.status).toBe("idle");
  });

  it("says nothing of a copy that was reset, which still ends", async () => {
    const { result } = start();
    const link = slow("a link");
    act(() => void result.current.copy(link.source));
    act(() => result.current.reset());
    expect(result.current.status).toBe("idle");
    await link.arrive();
    expect(result.current.status).toBe("idle");
    expect(clipboard).toBe("a link");
  });

  it("copies to the end although the component is gone, and leaves no timer", async () => {
    const { result, unmount } = start();
    await act(() => result.current.copy("one"));
    const link = slow("a link");
    act(() => void result.current.copy(link.source));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    await link.arrive();
    expect(clipboard).toBe("a link");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("copies an empty text, hands on the button, and keeps its functions", async () => {
    const { result, rerender } = start({ resetAfter: 10 });
    const { copy, reset } = result.current;
    const near = document.createElement("button");
    await act(async () => expect(await copy("", { near })).toBe(true));
    expect(copyText).toHaveBeenCalledWith("", { near });
    rerender({ resetAfter: 20 });
    expect(result.current.copy).toBe(copy);
    expect(result.current.reset).toBe(reset);
  });

  it("is idle on a server", () => {
    expect(renderToString(<Probe />)).toBe("idle");
  });
});
