import { act, renderHook } from "@testing-library/react";
import { StrictMode, useLayoutEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { passTime } from "../../test/pass-time.js";
import { type TaskRunContext, type UseTaskQueueOptions, useTaskQueue } from "./use-task-queue.js";

function jobs() {
  const calls: (TaskRunContext & {
    job: string;
    give: (result?: string) => Promise<void>;
    fail: () => Promise<void>;
  })[] = [];
  const run = vi.fn(
    (job: string, context: TaskRunContext) =>
      new Promise<string>((resolve, reject) => {
        calls.push({
          ...context,
          job,
          give: (result = job) => act(async () => resolve(result)),
          fail: () => act(async () => reject(new Error("broken"))),
        });
      }),
  );
  const call = (index: number) => calls[index] as (typeof calls)[number];
  const started = () => calls.map((one) => one.job);
  return { run, call, started };
}

function queue(
  run: ReturnType<typeof jobs>["run"],
  options: UseTaskQueueOptions<string, string> = {},
) {
  return renderHook(
    (props: UseTaskQueueOptions<string, string>) => useTaskQueue<string, string>(run, props),
    { initialProps: options, wrapper: StrictMode },
  );
}

type Queue = ReturnType<typeof queue>;
const states = (hook: Queue) => hook.result.current.tasks.map((task) => task.status);
const order = (hook: Queue) => hook.result.current.tasks.map((task) => task.job);
const frame = () => act(() => new Promise((next) => setTimeout(next, 150)));

afterEach(() => {
  vi.useRealTimers();
});

describe("useTaskQueue", () => {
  it("works through the jobs in order, so many at once", async () => {
    const { run, call, started } = jobs();
    const onDone = vi.fn();
    const hook = queue(run, { atOnce: 2, onDone });
    act(() => hook.result.current.add(["a", "b", "c"]));
    expect(started()).toEqual(["a", "b"]);
    expect(states(hook)).toEqual(["running", "running", "waiting"]);
    expect(hook.result.current).toMatchObject({ running: true, progress: 0 });
    await call(1).give("B");
    await frame();
    expect(started()).toEqual(["a", "b", "c"]);
    expect(hook.result.current.tasks[1]).toMatchObject({ status: "done", result: "B" });
    await call(0).give();
    await call(2).give();
    await frame();
    expect(hook.result.current).toMatchObject({ running: false, progress: 100 });
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone.mock.calls[0]?.[0].map((task: { job: string }) => task.job)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("tells how far one job and all of them are", async () => {
    const { run, call } = jobs();
    const hook = queue(run, { atOnce: 2 });
    act(() => hook.result.current.add(["a", "b"]));
    act(() => {
      call(0).onProgress(50);
      call(1).onProgress(500);
      call(1).onProgress(Number.NaN);
    });
    await frame();
    expect(hook.result.current.tasks.map((task) => task.progress)).toEqual([50, 100]);
    expect(hook.result.current.progress).toBe(75);
    act(() => call(0).onProgress(-3));
    await frame();
    expect(hook.result.current.tasks[0]?.progress).toBe(0);
  });

  it("pauses the start of new ones, stops, tries again and moves", async () => {
    const { run, call, started } = jobs();
    const onDone = vi.fn();
    const hook = queue(run, { onDone });
    act(() => hook.result.current.pause());
    act(() => hook.result.current.add(["a", "b", "c"]));
    expect(run).not.toHaveBeenCalled();
    expect(hook.result.current).toMatchObject({ paused: true, running: false });
    act(() => hook.result.current.move("3", 0));
    act(() => hook.result.current.move("9", 0));
    act(() => hook.result.current.move("1", -4));
    expect(order(hook)).toEqual(["a", "c", "b"]);
    act(() => hook.result.current.resume());
    expect(started()).toEqual(["a"]);
    act(() => hook.result.current.pause());
    await call(0).give();
    await frame();
    expect(started()).toEqual(["a"]);
    act(() => hook.result.current.resume());
    expect(started()).toEqual(["a", "c"]);
    act(() => hook.result.current.stop("3"));
    expect(call(1).signal.aborted).toBe(true);
    expect(states(hook)).toEqual(["done", "stopped", "running"]);
    await call(1).give();
    expect(states(hook)[1]).toBe("stopped");
    act(() => hook.result.current.stop("1"));
    expect(states(hook)[0]).toBe("done");
    await call(2).fail();
    await frame();
    expect(hook.result.current.tasks[2]).toMatchObject({ status: "failed" });
    expect(hook.result.current.progress).toBe(100);
    act(() => hook.result.current.retry("2"));
    expect(states(hook)).toEqual(["done", "stopped", "running"]);
    act(() => hook.result.current.retry());
    expect(states(hook)).toEqual(["done", "waiting", "running"]);
  });

  it("stops all, and calls nothing done for it", async () => {
    const { run, call } = jobs();
    const onDone = vi.fn();
    const hook = queue(run, { onDone });
    act(() => hook.result.current.add(["a", "b"]));
    await call(0).give();
    act(() => hook.result.current.stop());
    expect(states(hook)).toEqual(["done", "stopped"]);
    expect(onDone).not.toHaveBeenCalled();
  });

  it("says done when the last one left is stopped or taken out", async () => {
    const { run, call } = jobs();
    const onDone = vi.fn();
    const hook = queue(run, { onDone, atOnce: 2 });
    act(() => hook.result.current.add(["a", "b"]));
    await call(0).give();
    act(() => hook.result.current.stop("2"));
    expect(onDone).toHaveBeenCalledTimes(1);
    act(() => hook.result.current.add(["c", "d"]));
    await call(2).give();
    act(() => hook.result.current.clear("4"));
    expect(onDone).toHaveBeenCalledTimes(2);
    expect(order(hook)).toEqual(["a", "b", "c"]);
  });

  it("takes all out, and is as new", async () => {
    const { run, call, started } = jobs();
    const onDone = vi.fn();
    const hook = queue(run, { onDone, atOnce: 2 });
    act(() => hook.result.current.add(["a", "b", "c"]));
    await call(0).give();
    act(() => hook.result.current.pause());
    act(() => hook.result.current.clear());
    expect(call(1).signal.aborted).toBe(true);
    expect(hook.result.current).toMatchObject({ tasks: [], paused: false, running: false });
    act(() => hook.result.current.add("d"));
    expect(started().at(-1)).toBe("d");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("follows atOnce while it runs", () => {
    const { run, started } = jobs();
    const hook = queue(run, { atOnce: 0 });
    act(() => hook.result.current.add(["a", "b", "c"]));
    expect(started()).toEqual(["a"]);
    hook.rerender({ atOnce: 3 });
    expect(started()).toEqual(["a", "b", "c"]);
  });

  it("leaves a place empty for the pause between two jobs", async () => {
    vi.useFakeTimers();
    const { run, call, started } = jobs();
    const hook = queue(run, { pause: 1000 });
    act(() => hook.result.current.add(["a", "b"]));
    await call(0).give();
    await passTime(500);
    expect(started()).toEqual(["a"]);
    await passTime(600);
    expect(started()).toEqual(["a", "b"]);
  });

  it("tries a job as often as it is told to, and pauses after a failure", async () => {
    vi.useFakeTimers();
    let fails = 3;
    const run = vi.fn(async (job: string) => {
      if (fails-- > 0) throw new Error("not yet");
      return job;
    });
    const hook = queue(run, { tries: 2, stopOnError: true });
    act(() => hook.result.current.add(["a", "b"]));
    await passTime(5000);
    expect(run).toHaveBeenCalledTimes(3);
    expect(states(hook)).toEqual(["failed", "waiting"]);
    expect(hook.result.current.paused).toBe(true);
  });

  it("adds no job twice that waits or runs, and takes a finished one anew", async () => {
    const { run, call, started } = jobs();
    const hook = queue(run, { getId: (job) => job });
    act(() => hook.result.current.add(["a", "b"]));
    act(() => hook.result.current.add(["a", "b"]));
    expect(order(hook)).toEqual(["a", "b"]);
    await call(0).give();
    act(() => hook.result.current.add("a"));
    expect(order(hook)).toEqual(["b", "a"]);
    expect(started()).toEqual(["a", "b"]);
  });

  it("lets onDone add jobs, and reports what it throws", async () => {
    const { run, call, started } = jobs();
    const reported = vi.fn();
    vi.stubGlobal("reportError", reported);
    let hook: Queue;
    const onDone = vi.fn(() => {
      if (onDone.mock.calls.length === 1) hook.result.current.add("next");
      else throw new Error("mine");
    });
    hook = queue(run, { onDone });
    act(() => hook.result.current.add("a"));
    await call(0).give();
    expect(started()).toEqual(["a", "next"]);
    await call(1).give();
    expect(onDone).toHaveBeenCalledTimes(2);
    expect(reported).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("draws few times for a thousand jobs", async () => {
    let draws = 0;
    const run = async (job: number) => job;
    const hook = renderHook(() => {
      draws += 1;
      return useTaskQueue<number, number>(run, { atOnce: 10 });
    });
    act(() => hook.result.current.add(Array.from({ length: 1000 }, (_, i) => i)));
    for (let i = 0; i < 20; i += 1) await frame();
    expect(hook.result.current.progress).toBe(100);
    expect(draws).toBeLessThan(40);
  }, 30_000);

  it("draws progress once a frame", async () => {
    let draws = 0;
    const { run, call } = jobs();
    const hook = renderHook(() => {
      draws += 1;
      return useTaskQueue<string, string>(run);
    });
    act(() => hook.result.current.add("a"));
    const before = draws;
    act(() => {
      for (let i = 0; i <= 60; i += 1) call(0).onProgress(i);
    });
    await frame();
    await frame();
    expect(draws - before).toBe(1);
  });

  it("still hands on what waits where no frames come", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 1);
    const { run, call } = jobs();
    const hook = queue(run);
    act(() => hook.result.current.add("a"));
    act(() => call(0).onProgress(20));
    await frame();
    expect(hook.result.current.tasks[0]?.progress).toBe(20);
    vi.unstubAllGlobals();
  });

  it("counts only what isn't stopped, and runs while a job does or waits", async () => {
    const { run, call } = jobs();
    const hook = queue(run);
    act(() => hook.result.current.add(["a", "b", "c"]));
    act(() => hook.result.current.stop("2"));
    await call(0).give();
    await frame();
    expect(hook.result.current.progress).toBe(50);
    act(() => hook.result.current.pause());
    // One runs still.
    expect(hook.result.current).toMatchObject({ paused: true, running: true });
    act(() => hook.result.current.stop());
    act(() => hook.result.current.clear("1"));
    expect(hook.result.current).toMatchObject({ progress: 0, running: false });
  });

  it("runs while the next one only waits out the pause, and calls done after the last", async () => {
    vi.useFakeTimers();
    const { run, call } = jobs();
    const onDone = vi.fn();
    const hook = queue(run, { pause: 1000, onDone });
    act(() => hook.result.current.add(["a", "b"]));
    await call(0).give();
    await passTime(200);
    expect(hook.result.current.running).toBe(true);
    expect(onDone).not.toHaveBeenCalled();
    await passTime(1000);
    expect(states(hook)).toEqual(["done", "running"]);
    await call(1).give();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("tells each job's end once to onDone", async () => {
    const { run, call } = jobs();
    const onDone = vi.fn();
    const hook = queue(run, { onDone, stopOnError: true });
    act(() => hook.result.current.add("a"));
    await call(0).give();
    act(() => hook.result.current.add("b"));
    await call(1).give();
    expect(onDone.mock.calls[1]?.[0]).toHaveLength(1);
    // A job that goes well pauses nothing.
    expect(hook.result.current.paused).toBe(false);
  });

  it("takes no progress from a job that was stopped", async () => {
    const { run, call } = jobs();
    const hook = queue(run);
    act(() => hook.result.current.add("a"));
    act(() => hook.result.current.stop("1"));
    act(() => call(0).onProgress(70));
    await frame();
    expect(hook.result.current.tasks[0]?.progress).toBeUndefined();
  });

  it("takes out one that runs and leaves the others at it", () => {
    const { run, call } = jobs();
    const hook = queue(run, { atOnce: 2 });
    act(() => hook.result.current.add(["a", "b"]));
    act(() => hook.result.current.clear("1"));
    expect([call(0).signal.aborted, call(1).signal.aborted]).toEqual([true, false]);
  });

  it("adds no job twice that only waits", () => {
    const { run } = jobs();
    const hook = queue(run, { getId: (job) => job });
    act(() => hook.result.current.add(["a", "b", "c"]));
    act(() => hook.result.current.add("b"));
    expect(order(hook)).toEqual(["a", "b", "c"]);
  });

  it("runs a job again that was added as the page came, under StrictMode", () => {
    const { run } = jobs();
    const hook = renderHook(
      () => {
        const tasks = useTaskQueue<string, string>(run, { getId: (job) => job });
        const { add } = tasks;
        useLayoutEffect(() => add("a"), [add]);
        return tasks;
      },
      { wrapper: StrictMode },
    );
    expect(hook.result.current.tasks.map((task) => task.status)).toEqual(["running"]);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("leaves no timer behind", async () => {
    vi.useFakeTimers();
    const { run, call } = jobs();
    const hook = queue(run, { pause: 60_000 });
    act(() => hook.result.current.add(["a", "b"]));
    await call(0).give();
    hook.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("aborts all on unmount and starts nothing after", async () => {
    const { run, call } = jobs();
    const onDone = vi.fn();
    const hook = queue(run, { onDone });
    act(() => hook.result.current.add(["a", "b"]));
    const { add } = hook.result.current;
    hook.unmount();
    expect(call(0).signal.aborted).toBe(true);
    act(() => add("c"));
    await call(0).give();
    expect(run).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });
});
