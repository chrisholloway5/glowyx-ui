import { act, render, renderHook, screen } from "@testing-library/react";
import * as React from "react";
import { type ComponentType, type ReactNode, StrictMode, useEffect } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WorkerReply } from "../lib/answer-calls.js";
import { type UseWorkerOptions, type UseWorkerReturn, useWorker } from "./use-worker.js";

// React 18 has no Activity.
const { Activity } = React as {
  Activity?: ComponentType<{ mode: "visible" | "hidden"; children: ReactNode }>;
};

/** Stands for the worker of a file: it takes what is sent and answers when a test says so. */
class FakeWorker {
  static made: FakeWorker[] = [];
  /** Set to make the next one fail to load, as a missing file does. */
  static broken = false;
  readonly address: string;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onmessageerror: ((event: object) => void) | null = null;
  onerror: ((event: { error?: unknown; message?: string }) => void) | null = null;
  sent: { data: unknown; transfer?: Transferable[] | undefined }[] = [];
  terminated = false;

  constructor(address: string) {
    if (FakeWorker.broken) {
      FakeWorker.broken = false;
      throw new Error("Failed to load the worker.");
    }
    this.address = address;
    FakeWorker.made.push(this);
  }

  postMessage(data: unknown, transfer?: Transferable[]) {
    if (JSON.stringify(data).includes("a function")) throw new DOMException("no", "DataCloneError");
    this.sent.push({ data, transfer });
  }

  terminate() {
    this.terminated = true;
  }

  reply(message: WorkerReply<number>) {
    this.onmessage?.({ data: message });
  }

  crash(error?: unknown, message?: string) {
    this.onerror?.({ error, ...(message !== undefined && { message }) });
  }
}

const asWorker = (worker: FakeWorker) => worker as unknown as Worker;

/** The hook with a worker that answers when a test says so. */
function setup(options: UseWorkerOptions = {}) {
  FakeWorker.made = [];
  FakeWorker.broken = false;
  vi.stubGlobal("Worker", FakeWorker);
  const hook = renderHook(
    (props: UseWorkerOptions) => {
      return useWorker<string, number>(() => asWorker(new FakeWorker("blob:worker")), props);
    },
    { initialProps: options, wrapper: StrictMode },
  );
  const { result } = hook;
  return {
    ...hook,
    workers: () => FakeWorker.made,
    worker: (index = 0) => FakeWorker.made[index],
    calls: (index = 0) => FakeWorker.made[index]?.sent.map(({ data }) => data),
    run: (input: string, transfer?: Transferable[]) => {
      let promise = Promise.resolve() as unknown as ReturnType<typeof result.current.run>;
      act(() => {
        promise = result.current.run(input, transfer);
      });
      return promise;
    },
    reply: (message: WorkerReply<number>, index = 0) =>
      act(() => FakeWorker.made[index]?.reply(message)),
    crash: (error?: unknown, index = 0) => act(() => FakeWorker.made[index]?.crash(error)),
  };
}

function Probe() {
  const { pending } = useWorker<string, number>(() => asWorker(new FakeWorker("blob:worker")));
  return <p>{pending ? "working" : "idle"}</p>;
}

const blob = () => asWorker(new FakeWorker("blob:a"));

const answers: unknown[] = [];
function Child({ run }: { run: (input: string) => Promise<unknown> }) {
  useEffect(() => {
    void run("a").then((answer) => answers.push(answer));
  }, [run]);
  return null;
}
function Parent() {
  const { run, pending } = useWorker<string, number>(blob);
  return (
    <>
      <Child run={run} />
      <output>{pending ? "working" : "idle"}</output>
    </>
  );
}

const seen: { current?: UseWorkerReturn<string, number> } = {};
function Piece() {
  const worker = useWorker<string, number>(blob);
  useEffect(() => {
    seen.current = worker;
  });
  return null;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("useWorker", () => {
  it("starts the worker at the first run and not at mounting", () => {
    const { workers, run } = setup();
    expect(workers()).toHaveLength(0);
    run("a");
    expect(workers()).toHaveLength(1);
    expect(workers()[0]?.address).toBe("blob:worker");
    expect(workers()[0]?.terminated).toBe(false);
  });

  it("sends the input as a call with a number, and the buffers to hand over", () => {
    const { run, workers } = setup();
    const buffer = new ArrayBuffer(8);
    run("a", [buffer]);
    expect(workers()[0]?.sent).toEqual([
      { data: { glowyx: "call", id: 0, input: "a" }, transfer: [buffer] },
    ]);
    run("b");
    expect(workers()[1]?.sent).toEqual([
      { data: { glowyx: "call", id: 1, input: "b" }, transfer: [] },
    ]);
  });

  it("gives the answer of the worker and ends the run", async () => {
    const { result, run, reply } = setup();
    const promise = run("a");
    expect(result.current).toMatchObject({ pending: true, progress: 0, error: null });
    reply({ glowyx: "answer", id: 0, output: 7 });
    expect(await promise).toEqual({ ok: true, data: 7 });
    expect(result.current).toMatchObject({ pending: false, progress: 0, error: null });
  });

  it("replaces the first, gives it cancelled, and drops its late answer", async () => {
    const { result, run, reply, workers } = setup();
    const first = run("a");
    const second = run("ab");
    expect(workers()).toHaveLength(2);
    expect(workers()[0]?.terminated).toBe(true);
    expect(await first).toMatchObject({ ok: false, reason: "cancelled" });
    expect(result.current.pending).toBe(true);
    // The old worker is gone, but a message already on its way must not count either.
    reply({ glowyx: "answer", id: 0, output: 1 }, 0);
    reply({ glowyx: "answer", id: 1, output: 2 }, 1);
    expect(await second).toEqual({ ok: true, data: 2 });
    expect(result.current).toMatchObject({ pending: false, error: null });
  });

  it("cancels what runs and what waits, and ends the worker", async () => {
    const { result, run, workers } = setup({ overlap: "queue" });
    const promises = [run("a"), run("b")];
    act(() => result.current.cancel());
    expect(await Promise.all(promises)).toMatchObject([
      { ok: false, reason: "cancelled" },
      { ok: false, reason: "cancelled" },
    ]);
    expect(result.current).toMatchObject({ pending: false, progress: 0 });
    expect(workers()[0]?.terminated).toBe(true);
  });

  it("lets each in queue finish in its turn, on the one worker", async () => {
    const { result, run, reply, calls, workers } = setup({ overlap: "queue" });
    const promises = [run("a"), run("b")];
    expect(workers()).toHaveLength(1);
    expect(calls()).toEqual([{ glowyx: "call", id: 0, input: "a" }]);
    reply({ glowyx: "answer", id: 0, output: 1 });
    expect(await promises[0]).toEqual({ ok: true, data: 1 });
    expect(calls()).toEqual([
      { glowyx: "call", id: 0, input: "a" },
      { glowyx: "call", id: 1, input: "b" },
    ]);
    reply({ glowyx: "answer", id: 1, output: 2 });
    expect(await promises[1]).toEqual({ ok: true, data: 2 });
    expect(result.current).toMatchObject({ pending: false });
  });

  it("takes an error of the worker as it is, and clears it at the next run", async () => {
    const { result, run, reply } = setup();
    const promise = run("a");
    reply({ glowyx: "error", id: 0, error: { name: "TypeError", message: "no such row" } });
    const answer = await promise;
    expect(answer).toMatchObject({ ok: false, reason: "failed" });
    const error = answer.ok ? undefined : answer.error;
    expect(error).toBeInstanceOf(Error);
    expect(error).toHaveProperty("message", "no such row");
    expect(error).toHaveProperty("name", "TypeError");
    expect(result.current).toMatchObject({ pending: false, error: expect.any(Error) });
    const next = run("b");
    expect(result.current).toMatchObject({ pending: true, error: null });
    reply({ glowyx: "answer", id: 1, output: 3 });
    expect(await next).toEqual({ ok: true, data: 3 });
  });

  it("gives an error when the file can't be loaded, and the next run works", async () => {
    const { result, run, reply, workers } = setup();
    FakeWorker.broken = true;
    const promise = run("a");
    expect(workers()).toHaveLength(0);
    expect(await promise).toMatchObject({ ok: false, reason: "failed" });
    expect(result.current).toMatchObject({ pending: false, error: expect.any(Error) });
    const next = run("b");
    expect(workers()).toHaveLength(1);
    reply({ glowyx: "answer", id: 1, output: 4 });
    expect(await next).toEqual({ ok: true, data: 4 });
  });

  it("gives errors to all who wait when the worker crashes, and the next run works", async () => {
    const { result, run, reply, crash, workers } = setup({ overlap: "queue" });
    const promises = [run("a"), run("b")];
    crash(new Error("the worker went"));
    expect(await Promise.all(promises)).toMatchObject([
      { ok: false, reason: "failed", error: expect.any(Error) },
      { ok: false, reason: "failed", error: expect.any(Error) },
    ]);
    expect(result.current).toMatchObject({ pending: false, error: expect.any(Error) });
    expect(workers()[0]?.terminated).toBe(true);
    const next = run("c");
    expect(workers()).toHaveLength(2);
    reply({ glowyx: "answer", id: 2, output: 5 }, 1);
    expect(await next).toEqual({ ok: true, data: 5 });
  });

  it("shows how far the run is, tells onProgress, and begins at 0 for the next", () => {
    const onProgress = vi.fn();
    const { result, run, reply } = setup({ onProgress });
    run("a");
    reply({ glowyx: "progress", id: 0, value: 0.25 });
    reply({ glowyx: "progress", id: 0, value: 0.5 });
    expect(result.current.progress).toBe(0.5);
    expect(onProgress.mock.calls).toEqual([[0.25], [0.5]]);
    reply({ glowyx: "answer", id: 0, output: 1 });
    expect(result.current.progress).toBe(0);
    run("b");
    expect(result.current).toMatchObject({ pending: true, progress: 0 });
    // Late, and of a run that has ended.
    reply({ glowyx: "progress", id: 0, value: 0.9 });
    expect(result.current.progress).toBe(0);
  });

  it("doesn't end the worker for want of work while a later run is on its way", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { run, reply, workers } = setup({ keepAlive: 1000 });
    run("a");
    reply({ glowyx: "answer", id: 0, output: 1 });
    vi.advanceTimersByTime(900);
    const long = run("b");
    vi.advanceTimersByTime(5000);
    expect(workers()).toHaveLength(1);
    expect(workers()[0]?.terminated).toBe(false);
    reply({ glowyx: "answer", id: 1, output: 2 });
    expect(await long).toEqual({ ok: true, data: 2 });
  });

  it("fails only the run whose input can't be sent", async () => {
    const { result, run, reply, workers } = setup({ overlap: "queue" });
    const promises = [run("a"), run("a function"), run("c")];
    reply({ glowyx: "answer", id: 0, output: 1 });
    expect(await promises[1]).toMatchObject({ ok: false, reason: "failed" });
    expect(result.current).toMatchObject({ pending: true, error: null });
    reply({ glowyx: "answer", id: 2, output: 3 });
    expect(await promises[2]).toEqual({ ok: true, data: 3 });
    expect(workers()).toHaveLength(1);
  });

  it("settles a run whose answer can't be read", async () => {
    const { result, run, workers } = setup();
    const promise = run("a");
    act(() => workers()[0]?.onmessageerror?.({}));
    expect(await promise).toMatchObject({ ok: false, reason: "failed" });
    expect(result.current.pending).toBe(false);
  });

  it("has words for a file that can't be loaded, for which browsers have none", async () => {
    const { result, run, crash } = setup();
    const promise = run("a");
    crash();
    expect(await promise).toMatchObject({ ok: false, reason: "failed" });
    expect(String(result.current.error)).toContain("can't be loaded");
  });

  it("starts nothing when the component is gone", async () => {
    const { result, unmount, workers } = setup();
    const { run } = result.current;
    unmount();
    expect(await run("a")).toMatchObject({ ok: false, reason: "cancelled" });
    expect(workers()).toHaveLength(0);
  });

  it("keeps the worker for the next run and ends it after keepAlive", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { result, run, reply, workers } = setup({ keepAlive: 1000 });
    run("a");
    reply({ glowyx: "answer", id: 0, output: 1 });
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(workers()[0]?.terminated).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(workers()[0]?.terminated).toBe(true);
    run("b");
    expect(workers()).toHaveLength(2);
    expect(result.current.pending).toBe(true);
  });

  it("keeps the worker for good with a keepAlive without an end", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { run, reply, workers } = setup({ keepAlive: Number.POSITIVE_INFINITY });
    run("a");
    reply({ glowyx: "answer", id: 0, output: 1 });
    act(() => {
      vi.advanceTimersByTime(3_600_000);
    });
    expect(workers()[0]?.terminated).toBe(false);
  });

  it("isn't put out by a message that nobody asked for", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { result, run, reply, workers } = setup({ keepAlive: 1000 });
    run("a");
    reply({ glowyx: "answer", id: 0, output: 1 });
    act(() => workers()[0]?.onmessageerror?.({}));
    expect(result.current.error).toBeNull();
    // Only one time runs until its end, and the next run stops it.
    run("b");
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(workers()[0]?.terminated).toBe(false);
  });

  it("runs for a child that asks as soon as it is there", async () => {
    FakeWorker.made = [];
    vi.stubGlobal("Worker", FakeWorker);
    answers.length = 0;
    render(<Parent />, { wrapper: StrictMode });
    expect(screen.getByRole("status")).toHaveTextContent("working");
    const worker = FakeWorker.made.at(-1) as FakeWorker;
    // The one of StrictMode's first try has ended.
    expect(worker.terminated).toBe(false);
    act(() => worker.reply({ glowyx: "answer", id: 1, output: 7 }));
    await act(async () => {});
    expect(answers.at(-1)).toEqual({ ok: true, data: 7 });
  });

  it.runIf(Activity)("is idle again after it was hidden in the middle of a run", async () => {
    if (!Activity) return;
    FakeWorker.made = [];
    vi.stubGlobal("Worker", FakeWorker);
    const at = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Piece />
      </Activity>
    );
    const { rerender } = render(at("visible"));
    let answer: unknown;
    act(() => void seen.current?.run("a").then((result) => (answer = result)));
    expect(seen.current?.pending).toBe(true);
    rerender(at("hidden"));
    await act(async () => {});
    expect(answer).toMatchObject({ ok: false, reason: "cancelled" });
    expect(FakeWorker.made[0]?.terminated).toBe(true);
    rerender(at("visible"));
    expect(seen.current?.pending).toBe(false);
  });

  it("ends the worker when the component goes, and tells whoever waits", async () => {
    const { run, unmount, workers } = setup({ overlap: "queue" });
    const promises = [run("a"), run("b")];
    unmount();
    expect(workers()[0]?.terminated).toBe(true);
    expect(await Promise.all(promises)).toMatchObject([
      { ok: false, reason: "cancelled" },
      { ok: false, reason: "cancelled" },
    ]);
  });

  it("keeps run and cancel the same in every render, whatever the parent passes", () => {
    const { result, rerender } = setup({ keepAlive: 1000 });
    const { run, cancel } = result.current;
    rerender({ keepAlive: 2000 });
    rerender({ keepAlive: 2000, overlap: "queue" });
    expect(result.current.run).toBe(run);
    expect(result.current.cancel).toBe(cancel);
  });

  it("takes a new onProgress and a new overlap at the next run", async () => {
    const first = vi.fn();
    const second = vi.fn();
    const { run, reply, rerender } = setup({ onProgress: first });
    run("a");
    reply({ glowyx: "progress", id: 0, value: 0.5 });
    reply({ glowyx: "answer", id: 0, output: 1 });
    expect(first).toHaveBeenCalledTimes(1);
    rerender({ onProgress: second, overlap: "queue" });
    const promises = [run("b"), run("c")];
    reply({ glowyx: "progress", id: 1, value: 0.5 });
    expect(second).toHaveBeenCalledTimes(1);
    reply({ glowyx: "answer", id: 1, output: 2 });
    reply({ glowyx: "answer", id: 2, output: 3 });
    expect(await Promise.all(promises)).toMatchObject([{ data: 2 }, { data: 3 }]);
  });

  it("is idle on a server, doesn't throw, and says so when run", async () => {
    vi.stubGlobal("Worker", undefined);
    expect(renderToString(<Probe />)).toContain("idle");
    const { result } = renderHook(() => useWorker<string, number>(() => new Worker("/sum.js")));
    expect(result.current).toMatchObject({ pending: false, progress: 0, error: null });
    let answer: unknown;
    await act(async () => {
      answer = await result.current.run("a");
    });
    expect(answer).toMatchObject({ ok: false, reason: "failed", error: expect.any(Error) });
    expect(result.current).toMatchObject({ pending: false, error: expect.any(Error) });
  });
});
