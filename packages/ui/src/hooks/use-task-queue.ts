"use client";

import { useEffect, useInsertionEffect, useState } from "react";
import { retry } from "../lib/retry.js";

export type QueuedTaskStatus = "waiting" | "running" | "done" | "failed" | "stopped";

export interface QueuedTask<Job, Result> {
  id: string;
  job: Job;
  status: QueuedTaskStatus;
  /** From 0 to 100, once the job has told. */
  progress?: number | undefined;
  /** What the job gave, when it is `done`. */
  result?: Result | undefined;
  /** What it threw, when it has `failed`. */
  error?: unknown;
}

export interface TaskRunContext {
  /** Aborted when the job is stopped or the component goes. */
  signal: AbortSignal;
  /** Tells how far the job is, from 0 to 100. */
  onProgress: (percent: number) => void;
}

export interface UseTaskQueueOptions<Job, Result> {
  /** How many jobs run at a time. Default `1`. */
  atOnce?: number | undefined;
  /** The milliseconds a place stays empty between two jobs. Default `0`. */
  pause?: number | undefined;
  /** How many more times to try a job after a failure, with growing pauses. Default `0`. */
  tries?: number | undefined;
  /** An id of your own for a job. One that waits or runs is not added again. Default: a number. */
  getId?: ((job: Job) => string) | undefined;
  /** Pauses the queue after a job has failed. Default `false`. */
  stopOnError?: boolean | undefined;
  /** Called when nothing waits or runs any more, with the jobs that have ended since the last call. */
  onDone?: ((results: QueuedTask<Job, Result>[]) => void) | undefined;
}

export interface UseTaskQueueReturn<Job, Result> {
  /** Puts one job, or a list of them, at the end. */
  add: (jobs: Job | Job[]) => void;
  tasks: QueuedTask<Job, Result>[];
  /** How far all of them are, from 0 to 100. Stopped ones don't count. */
  progress: number;
  /** Whether a job runs, or waits for its turn in a queue that isn't paused. */
  running: boolean;
  paused: boolean;
  /** Starts nothing new. What runs goes on to its end. */
  pause: () => void;
  resume: () => void;
  /** Stops one job, or all that wait and run. */
  stop: (id?: string) => void;
  /** Lets one failed or stopped job wait again, or all of them. */
  retry: (id?: string) => void;
  /** Moves a job to another place in the list, which is the order of the turns. */
  move: (id: string, to: number) => void;
  /** Takes one job out, or all of them. What runs is stopped. */
  clear: (id?: string) => void;
}

type Run<Job, Result> = (job: Job, context: TaskRunContext) => Promise<Result> | Result;

interface Shown<Job, Result> {
  tasks: QueuedTask<Job, Result>[];
  progress: number;
  running: boolean;
  paused: boolean;
}

/** A frame, or this long where no frames come, as in a hidden tab. */
const PATIENCE = 100;

function report(error: unknown) {
  if (typeof reportError === "function") reportError(error);
  else console.error(error);
}

function createQueue<Job, Result>(setShown: (shown: Shown<Job, Result>) => void) {
  type Task = QueuedTask<Job, Result>;
  let run: Run<Job, Result>;
  let options: UseTaskQueueOptions<Job, Result> = {};
  let tasks: Task[] = [];
  let paused = false;
  let gone = false;
  let count = 0;
  const running = new Map<string, AbortController>();
  /** Places that stay empty for the pause between two jobs. */
  const resting = new Set<ReturnType<typeof setTimeout>>();
  let ended: string[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let frame: number | undefined;

  const unschedule = () => {
    clearTimeout(timer);
    if (frame !== undefined) cancelAnimationFrame(frame);
    timer = frame = undefined;
  };

  const publish = () => {
    unschedule();
    if (gone) return;
    let sum = 0;
    let counted = 0;
    let waiting = false;
    for (const task of tasks) {
      if (task.status === "waiting") waiting = true;
      if (task.status === "stopped") continue;
      counted += 1;
      if (task.status === "running") sum += task.progress ?? 0;
      else if (task.status !== "waiting") sum += 100;
    }
    setShown({
      tasks: [...tasks],
      progress: counted ? sum / counted : 0,
      running: running.size > 0 || (waiting && !paused),
      paused,
    });
  };

  /** For what jobs tell, which may be often: at most once a frame. */
  const soon = () => {
    if (timer !== undefined) return;
    timer = setTimeout(publish, PATIENCE);
    if (typeof requestAnimationFrame === "function") frame = requestAnimationFrame(publish);
  };

  const change = (id: string, next: Partial<Task>) => {
    tasks = tasks.map((task) => (task.id === id ? { ...task, ...next } : task));
  };

  /** Calls `onDone` when all that was started has come to an end. */
  const settled = () => {
    if (running.size > 0 || ended.length === 0) return;
    if (tasks.some((task) => task.status === "waiting")) return;
    const ids = new Set(ended);
    ended = [];
    try {
      options.onDone?.(tasks.filter((task) => ids.has(task.id)));
    } catch (error) {
      report(error);
    }
  };

  const start = (task: Task) => {
    const controller = new AbortController();
    const { signal } = controller;
    const { id, job } = task;
    running.set(id, controller);
    change(id, { status: "running", progress: undefined, error: undefined, result: undefined });
    const end = (next: Partial<Task>) => {
      // It was stopped or taken out meanwhile.
      if (running.get(id) !== controller) return;
      running.delete(id);
      change(id, next);
      ended.push(id);
      if (next.status === "failed" && options.stopOnError) paused = true;
      if (options.pause) {
        const rest = setTimeout(() => {
          resting.delete(rest);
          pump();
          soon();
        }, options.pause);
        resting.add(rest);
      }
      pump();
      soon();
      settled();
    };
    retry(
      (attempt) =>
        run(job, {
          signal: attempt.signal,
          onProgress(percent) {
            if (running.get(id) !== controller || !Number.isFinite(percent)) return;
            change(id, { progress: Math.min(100, Math.max(0, percent)) });
            soon();
          },
        }),
      { signal, attempts: (options.tries ?? 0) + 1 },
    ).then(
      (result) => end({ status: "done", result, progress: 100 }),
      (error: unknown) => end({ status: "failed", error }),
    );
  };

  const pump = () => {
    if (gone || paused) return;
    const atOnce = Math.max(1, options.atOnce ?? 1);
    while (running.size + resting.size < atOnce) {
      const next = tasks.find((task) => task.status === "waiting");
      if (!next) return;
      start(next);
    }
  };

  /** Ends the run of a job, and says nothing of what it brings. */
  const abort = (id: string) => {
    const controller = running.get(id);
    running.delete(id);
    controller?.abort();
  };

  const go = () => {
    pump();
    publish();
  };

  return {
    use(nextRun: Run<Job, Result>, next: UseTaskQueueOptions<Job, Result>) {
      run = nextRun;
      options = next;
    },
    mount() {
      gone = false;
      go();
    },
    leave() {
      gone = true;
      unschedule();
      for (const rest of resting) clearTimeout(rest);
      resting.clear();
      // They wait again, for React may bring the component straight back.
      for (const id of [...running.keys()]) {
        abort(id);
        change(id, { status: "waiting" });
      }
    },
    more: () => go(),
    add(jobs: Job | Job[]) {
      for (const job of Array.isArray(jobs) ? jobs : [jobs]) {
        count += 1;
        const id = options.getId ? options.getId(job) : String(count);
        const old = tasks.find((task) => task.id === id);
        if (old?.status === "waiting" || old?.status === "running") continue;
        if (old) tasks = tasks.filter((task) => task !== old);
        tasks.push({ id, job, status: "waiting" });
      }
      go();
    },
    pause() {
      paused = true;
      publish();
    },
    resume() {
      paused = false;
      go();
    },
    stop(id?: string) {
      for (const task of tasks) {
        if (id !== undefined && task.id !== id) continue;
        if (task.status !== "waiting" && task.status !== "running") continue;
        abort(task.id);
        change(task.id, { status: "stopped" });
      }
      // Not to go on with the next one when all were stopped.
      if (id === undefined) ended = [];
      go();
      settled();
    },
    retry(id?: string) {
      for (const task of tasks) {
        if (id !== undefined && task.id !== id) continue;
        if (task.status !== "failed" && task.status !== "stopped") continue;
        change(task.id, { status: "waiting", progress: undefined, error: undefined });
      }
      go();
    },
    move(id: string, to: number) {
      const task = tasks.find((one) => one.id === id);
      if (!task) return;
      tasks = tasks.filter((one) => one !== task);
      tasks.splice(Math.max(0, to), 0, task);
      publish();
    },
    clear(id?: string) {
      for (const task of tasks) if (id === undefined || task.id === id) abort(task.id);
      tasks = id === undefined ? [] : tasks.filter((task) => task.id !== id);
      if (id === undefined) {
        paused = false;
        ended = [];
      }
      go();
      settled();
    },
  };
}

/**
 * Works through many jobs, one after the other or a few at a time: the state of each and of all of
 * them, pause, order, stop and another try. It shows nothing, and it keeps nothing over a new load of
 * the page. What runs is aborted when the component goes.
 */
export function useTaskQueue<Job, Result = unknown>(
  run: (job: Job, context: TaskRunContext) => Promise<Result> | Result,
  options: UseTaskQueueOptions<Job, Result> = {},
): UseTaskQueueReturn<Job, Result> {
  const [shown, setShown] = useState<Shown<Job, Result>>({
    tasks: [],
    progress: 0,
    running: false,
    paused: false,
  });
  const [queue] = useState(() => createQueue<Job, Result>(setShown));
  useInsertionEffect(() => queue.use(run, options));
  useEffect(() => {
    queue.mount();
    return queue.leave;
  }, [queue]);

  const { atOnce } = options;
  // A larger number starts more at once.
  useEffect(() => {
    if (atOnce !== undefined) queue.more();
  }, [queue, atOnce]);

  const { add, pause, resume, stop, move, clear } = queue;
  return { ...shown, add, pause, resume, stop, retry: queue.retry, move, clear };
}
