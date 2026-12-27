import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSmsCode } from "./use-sms-code.js";

interface Question {
  signal: AbortSignal;
  give: (code?: string) => Promise<void>;
  refuse: (name?: string) => Promise<void>;
}
let asked: Question[];

beforeEach(() => {
  asked = [];
  Object.defineProperty(window, "OTPCredential", {
    value: function OTPCredential() {},
    configurable: true,
    writable: true,
  });
  Object.defineProperty(navigator, "credentials", {
    value: {
      get: (options: { signal?: AbortSignal }) =>
        new Promise<{ code: string }>((resolve, reject) => {
          asked.push({
            signal: options.signal ?? new AbortController().signal,
            give: (code = "123456") => act(async () => resolve({ code })),
            refuse: (name = "NotAllowedError") =>
              act(async () => reject(new DOMException("Not in a press.", name))),
          });
        }),
    },
    configurable: true,
    writable: true,
  });
});

afterEach(() => {
  delete (window as { OTPCredential?: unknown }).OTPCredential;
  delete (navigator as { credentials?: unknown }).credentials;
  vi.useRealTimers();
});

const question = (at: number) => asked[at] as Question;

function Probe() {
  const { waiting, supported } = useSmsCode(() => {});
  return <p>{`${waiting} ${supported}`}</p>;
}

describe("useSmsCode", () => {
  it("hands over the code once, and stops listening", async () => {
    const onCode = vi.fn();
    const { result, rerender } = renderHook(() => useSmsCode(onCode));
    expect(result.current).toEqual({ waiting: true, supported: true });

    await question(0).give("123456");
    expect(onCode).toHaveBeenCalledTimes(1);
    expect(onCode).toHaveBeenCalledWith("123456");
    expect(result.current.waiting).toBe(false);

    // Nothing changed, so nothing starts again.
    rerender();
    expect(asked).toHaveLength(1);
    expect(result.current.waiting).toBe(false);
  });

  it("listens only while enabled, and again after it was off", async () => {
    const onCode = vi.fn();
    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) => useSmsCode(onCode, { enabled }),
      { initialProps: { enabled: false } },
    );
    expect(result.current).toEqual({ waiting: false, supported: true });
    expect(asked).toHaveLength(0);

    rerender({ enabled: true });
    expect(result.current.waiting).toBe(true);
    await question(0).give();
    expect(result.current.waiting).toBe(false);

    rerender({ enabled: false });
    expect(question(0).signal.aborted).toBe(true);
    expect(result.current.waiting).toBe(false);

    rerender({ enabled: true });
    expect(asked).toHaveLength(2);
    await question(1).give("654321");
    expect(onCode).toHaveBeenCalledTimes(2);
    expect(onCode).toHaveBeenLastCalledWith("654321");
  });

  it("waits anew for another attempt, and not for the one before", async () => {
    const onCode = vi.fn();
    const { result, rerender } = renderHook(
      ({ attempt }: { attempt: number }) => useSmsCode(onCode, { attempt }),
      { initialProps: { attempt: 1 } },
    );
    await question(0).give("111111");
    expect(result.current.waiting).toBe(false);
    rerender({ attempt: 2 });
    expect(result.current.waiting).toBe(true);

    // Sent again while the first is still on its way.
    rerender({ attempt: 3 });
    expect(question(1).signal.aborted).toBe(true);
    await question(1).give("222222");
    expect(result.current.waiting).toBe(true);
    await question(2).give("333333");
    expect(onCode.mock.calls).toEqual([["111111"], ["333333"]]);
  });

  it("does nothing without WebOTP, nor on a server", () => {
    delete (window as { OTPCredential?: unknown }).OTPCredential;
    const { result, unmount } = renderHook(() => useSmsCode(vi.fn()));
    expect(result.current).toEqual({ waiting: false, supported: false });
    expect(asked).toHaveLength(0);
    unmount();

    expect(renderToString(<Probe />)).toBe("<p>false false</p>");
  });

  it("a refusal is silent and ends the waiting", async () => {
    const onCode = vi.fn();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) => useSmsCode(onCode, { enabled }),
      { initialProps: { enabled: true } },
    );

    await question(0).refuse("NotAllowedError");
    expect(result.current.waiting).toBe(false);
    expect(onCode).not.toHaveBeenCalled();
    expect(asked).toHaveLength(1);

    // Another kind of refusal ends it the same way.
    rerender({ enabled: false });
    rerender({ enabled: true });
    await question(1).refuse("InvalidStateError");
    expect(result.current.waiting).toBe(false);
    expect(onCode).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("a late code after unmounting is dropped, and the question is aborted", async () => {
    const onCode = vi.fn();
    const { unmount } = renderHook(() => useSmsCode(onCode));
    unmount();
    expect(question(0).signal.aborted).toBe(true);

    await question(0).give("123456");
    expect(onCode).not.toHaveBeenCalled();
  });

  it("stops after the timeout", async () => {
    vi.useFakeTimers();
    const onCode = vi.fn();
    const { result, unmount } = renderHook(() => useSmsCode(onCode));
    expect(result.current.waiting).toBe(true);

    await act(async () => {
      vi.advanceTimersByTime(300_000);
    });
    expect(question(0).signal.aborted).toBe(true);
    expect(result.current.waiting).toBe(false);
    expect(onCode).not.toHaveBeenCalled();

    // A timeout longer than 2 ** 31 - 1 is bounded, so it doesn't run out at once.
    const second = renderHook(() => useSmsCode(onCode, { timeout: 2 ** 32 }));
    expect(second.result.current.waiting).toBe(true);
    await act(async () => {
      vi.advanceTimersByTime(2 ** 31 - 2);
    });
    expect(second.result.current.waiting).toBe(true);
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(second.result.current.waiting).toBe(false);
    second.unmount();
    unmount();
  });

  it("StrictMode leaves one question open", async () => {
    const onCode = vi.fn();
    const { result, unmount } = renderHook(() => useSmsCode(onCode), { wrapper: StrictMode });
    expect(asked).toHaveLength(2);
    expect(question(0).signal.aborted).toBe(true);
    expect(question(1).signal.aborted).toBe(false);

    await question(1).give("123456");
    expect(onCode).toHaveBeenCalledTimes(1);
    expect(onCode).toHaveBeenCalledWith("123456");
    expect(result.current.waiting).toBe(false);
    unmount();
  });
});
