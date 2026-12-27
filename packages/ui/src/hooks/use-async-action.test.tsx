import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { type UseAsyncActionOptions, useAsyncAction } from "./use-async-action.js";

type Options = UseAsyncActionOptions<string, [string]>;

/** The hook with an action that settles when it is told to. */
function setup(options: Options = {}) {
  const calls: {
    name: string;
    signal: AbortSignal;
    resolve: (data: string) => void;
    reject: (error: unknown) => void;
  }[] = [];
  const action = ({ signal }: { signal: AbortSignal }, name: string) =>
    new Promise<string>((resolve, reject) => {
      calls.push({ name, signal, resolve, reject });
    });
  const hook = renderHook((props: Options) => useAsyncAction(action, props), {
    initialProps: options,
    wrapper: StrictMode,
  });
  const { result } = hook;
  return {
    ...hook,
    calls,
    names: () => calls.map(({ name }) => name),
    run: (name: string) => {
      let promise = Promise.resolve() as unknown as ReturnType<typeof result.current.run>;
      act(() => {
        promise = result.current.run(name);
      });
      return promise;
    },
    resolve: (index: number, data: string) => act(async () => calls[index]?.resolve(data)),
    reject: (index: number, error: unknown) => act(async () => calls[index]?.reject(error)),
  };
}

function Buy({ order }: { order: () => Promise<void> }) {
  const { run, pending } = useAsyncAction(order);
  return (
    <button type="button" disabled={pending} onClick={() => run()}>
      Buy
    </button>
  );
}

const cancelled = { ok: false, reason: "cancelled", error: { name: "AbortError" } };

describe("useAsyncAction", () => {
  it("tells of a run and gives its answer", async () => {
    const onSuccess = vi.fn();
    const { result, run, resolve } = setup({ onSuccess });
    expect(result.current).toMatchObject({ pending: false, error: null, data: undefined });
    expectTypeOf(result.current.data).toEqualTypeOf<string | undefined>();
    const { run: first, reset, cancel } = result.current;
    const promise = run("a");
    expect(result.current.pending).toBe(true);
    await resolve(0, "done");
    expect(result.current).toMatchObject({ pending: false, data: "done", run: first });
    expect(result.current).toMatchObject({ reset, cancel });
    expect(await promise).toEqual({ ok: true, data: "done" });
    expect(onSuccess.mock.calls).toEqual([["done", "a"]]);
  });

  it("runs once for two clicks in one frame", async () => {
    const order = vi.fn(() => new Promise<void>(() => {}));
    render(<Buy order={order} />);
    const button = screen.getByRole("button");
    act(() => {
      fireEvent.click(button);
      fireEvent.click(button);
    });
    expect(order).toHaveBeenCalledTimes(1);
  });

  it("says that a run was ignored, and leaves the first alone", async () => {
    const { result, run, resolve, names } = setup();
    run("a");
    expect(await run("b")).toMatchObject({
      ok: false,
      reason: "ignored",
      error: expect.any(Error),
    });
    expect(result.current).toMatchObject({ pending: true, error: null });
    await resolve(0, "A");
    expect(result.current.data).toBe("A");
    run("c");
    expect(names()).toEqual(["a", "c"]);
  });

  it("replaces the first, and drops its late answer", async () => {
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const { result, run, resolve, calls } = setup({ overlap: "replace", onSuccess, onError });
    const first = run("a");
    run("ab");
    expect(calls[0]?.signal.aborted).toBe(true);
    expect(await first).toMatchObject(cancelled);
    expect(result.current.pending).toBe(true);
    await resolve(1, "AB");
    await resolve(0, "A");
    expect(result.current).toMatchObject({ pending: false, data: "AB", error: null });
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });

  it("queues in order, also past a failure", async () => {
    const onError = vi.fn();
    const { result, run, resolve, reject, names } = setup({ overlap: "queue", onError });
    const promises = [run("a"), run("b"), run("c")];
    expect(names()).toEqual(["a"]);
    await reject(0, "no");
    expect(names()).toEqual(["a", "b"]);
    expect(result.current).toMatchObject({ pending: true, error: null });
    await resolve(1, "B");
    expect(result.current).toMatchObject({ pending: true, data: "B" });
    await resolve(2, "C");
    expect(result.current).toMatchObject({ pending: false, data: "C" });
    expect(await Promise.all(promises)).toMatchObject([
      { reason: "failed", error: "no" },
      { data: "B" },
      { data: "C" },
    ]);
    expect(onError.mock.calls).toEqual([["no", "a"]]);
  });

  it("never rejects: what is thrown is kept as it is, until the next run", async () => {
    const { result, run, resolve, reject } = setup();
    run("a");
    await resolve(0, "A");
    const promise = run("b");
    await reject(1, 404);
    expect(await promise).toEqual({ ok: false, error: 404, reason: "failed" });
    expect(result.current).toMatchObject({ pending: false, error: 404, data: "A" });
    run("c");
    expect(result.current).toMatchObject({ pending: true, error: null, data: "A" });
    await reject(2, undefined);
    expect(result.current.error).toBeInstanceOf(Error);
  });

  it("says in the app's words that an action failed which gave no reason", async () => {
    let failedMessage: string | undefined;
    const { result, rerender } = renderHook(() =>
      useAsyncAction((_, reason: unknown) => Promise.reject(reason), { failedMessage }),
    );
    const tryWith = (reason: unknown) =>
      act(async () => {
        await result.current.run(reason);
      });
    await tryWith(undefined);
    expect(result.current.error).toEqual(new Error("The action failed."));
    failedMessage = "Das hat nicht geklappt.";
    rerender();
    await tryWith(null);
    expect(result.current.error).toEqual(new Error("Das hat nicht geklappt."));
    const own = new Error("Offline");
    await tryWith(own);
    expect(result.current.error).toBe(own);
  });

  it("counts an action that throws at once as failed", async () => {
    const failure = new Error("offline");
    const { result } = renderHook(() =>
      useAsyncAction((): Promise<void> => {
        throw failure;
      }),
    );
    let answer: unknown;
    await act(async () => {
      answer = await result.current.run();
    });
    expect(answer).toEqual({ ok: false, error: failure, reason: "failed" });
    expect(result.current).toMatchObject({ pending: false, error: failure });
  });

  it("cancels what runs and what waits", async () => {
    const { result, run, resolve, calls, names } = setup({ overlap: "queue" });
    const promises = [run("a"), run("b")];
    act(() => result.current.cancel());
    expect(result.current).toMatchObject({ pending: false, error: null });
    expect(calls[0]?.signal.aborted).toBe(true);
    expect(await Promise.all(promises)).toMatchObject([cancelled, cancelled]);
    await resolve(0, "A");
    expect(names()).toEqual(["a"]);
    expect(result.current.data).toBeUndefined();
    run("c");
    await resolve(1, "C");
    expect(result.current.data).toBe("C");
  });

  it("forgets data and error with reset, and lets a run go on", async () => {
    const { result, run, resolve } = setup();
    run("a");
    await resolve(0, "A");
    run("b");
    act(() => result.current.reset());
    expect(result.current).toMatchObject({ pending: true, data: undefined, error: null });
    await resolve(1, "B");
    expect(result.current.data).toBe("B");
  });

  it("finishes an order after unmounting, the queue too, and sets nothing", async () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    const onSuccess = vi.fn();
    const { result, run, resolve, unmount, calls } = setup({ overlap: "queue", onSuccess });
    run("a");
    run("b");
    unmount();
    await resolve(0, "A");
    await resolve(1, "B");
    expect(calls.some(({ signal }) => signal.aborted)).toBe(false);
    expect(onSuccess.mock.calls).toEqual([
      ["A", "a"],
      ["B", "b"],
    ]);
    expect(result.current.data).toBeUndefined();
    expect(complain).not.toHaveBeenCalled();
    complain.mockRestore();
  });

  it("cancels a search when it is unmounted", async () => {
    const { run, unmount, calls } = setup({ overlap: "replace" });
    const promise = run("a");
    unmount();
    expect(calls[0]?.signal.aborted).toBe(true);
    expect(await promise).toMatchObject(cancelled);
  });

  it("reports an error in onSuccess, and goes on", async () => {
    const reported = vi.fn();
    vi.stubGlobal("reportError", reported);
    const { result, run, resolve, names } = setup({
      overlap: "queue",
      onSuccess: () => {
        throw new Error("a typo");
      },
    });
    const promise = run("a");
    run("b");
    await resolve(0, "A");
    expect(await promise).toEqual({ ok: true, data: "A" });
    expect(reported).toHaveBeenCalledTimes(1);
    expect(names()).toEqual(["a", "b"]);
    expect(result.current.error).toBeNull();
    vi.unstubAllGlobals();
  });

  it("can run again from onSuccess, whatever overlap says", async () => {
    for (const overlap of ["ignore", "replace", "queue"] as const) {
      const again: { run?: (name: string) => unknown } = {};
      const { result, run, resolve, names } = setup({
        overlap,
        onSuccess: (_, name) => name === "a" && again.run?.("b"),
      });
      again.run = result.current.run;
      run("a");
      await resolve(0, "A");
      expect(names(), overlap).toEqual(["a", "b"]);
      expect(result.current).toMatchObject({ pending: true, data: "A" });
      await resolve(1, "B");
      expect(result.current).toMatchObject({ pending: false, data: "B" });
    }
  });
});
