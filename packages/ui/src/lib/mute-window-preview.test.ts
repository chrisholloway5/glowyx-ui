import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { passTime } from "../../test/pass-time.js";
import { useMutePreview } from "./mute-window-preview.js";

describe("useMutePreview", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("asks when the fields rest, and drops the answer to an older question", async () => {
    const asked: { signal: AbortSignal; done: (found: { total: number }) => void }[] = [];
    const ask = (signal: AbortSignal) =>
      new Promise<{ total: number }>((done) => asked.push({ signal, done }));
    const onFound = vi.fn();
    const { result, rerender } = renderHook(({ about }) => useMutePreview(ask, about, onFound), {
      initialProps: { about: "1" },
    });
    await passTime(400);
    rerender({ about: "2" });
    await passTime(400);
    expect(asked).toHaveLength(0);
    await passTime(200);
    rerender({ about: "3" });
    await passTime(600);
    expect(asked.map(({ signal }) => signal.aborted)).toEqual([true, false]);
    await act(async () => asked[1]?.done({ total: 3 }));
    await act(async () => asked[0]?.done({ total: 2 }));
    expect(result.current).toEqual({ total: 3, isOld: false });
    expect(onFound.mock.calls).toEqual([[{ total: 3 }]]);
    rerender({ about: "4" });
    expect(result.current).toEqual({ total: 3, isOld: true });
  });

  it("shows nothing after a refusal, and asks nobody without a question", async () => {
    const ask = vi.fn().mockResolvedValueOnce({ total: 1 }).mockRejectedValueOnce(new Error());
    const { result, rerender } = renderHook(
      ({ about, mute }) => useMutePreview(mute ? undefined : ask, about, () => {}),
      { initialProps: { about: "1", mute: true } },
    );
    await passTime(600);
    expect(ask).not.toHaveBeenCalled();
    rerender({ about: "1", mute: false });
    await passTime(600);
    expect(result.current).toEqual({ total: 1, isOld: false });
    rerender({ about: "2", mute: false });
    await passTime(600);
    expect(result.current).toBeNull();
  });
});
