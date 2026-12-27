"use client";

import { useInsertionEffect, useRef } from "react";
import { attempt } from "../lib/send-with-progress.js";
import type { LoadStatus } from "./use-load.js";
import { useRemembered } from "./use-remembered.js";
import { type TaskRunContext, useTaskQueue } from "./use-task-queue.js";

export interface UseUploadOptions {
  /**
   * Opens an upload on your server, or finds the one that `id` names. `have` lists the pieces that
   * are there already.
   */
  begin: (
    file: File,
    context: { signal: AbortSignal; id?: string | undefined },
  ) => Promise<{ id: string; have?: readonly number[] | undefined }>;
  /** Sends one piece. Reject when the server didn't take it. `tag` is handed to `finish`. */
  send: (piece: {
    id: string;
    piece: Blob;
    index: number;
    signal: AbortSignal;
    onProgress: (percent: number) => void;
    // biome-ignore lint/suspicious/noConfusingVoidType: a sender may answer with nothing
  }) => Promise<{ tag?: string | undefined } | void>;
  /** Puts the pieces together. `tags` has one place for each piece. */
  finish: (upload: {
    id: string;
    tags: (string | undefined)[];
    signal: AbortSignal;
  }) => Promise<unknown>;
  /** The bytes of one piece. Default 8 MB (`8 * 1024 * 1024`). */
  pieceSize?: number | undefined;
  /** How many pieces go at a time. Default `3`. */
  atOnce?: number | undefined;
  /** How many more times to try a piece that failed, with growing pauses. Default `4`. */
  tries?: number | undefined;
  /**
   * Whether to try again after this error, such as not when the file is too large for the server. A
   * number is the pause in milliseconds. Default: after every error but an `AbortError`.
   */
  shouldRetry?: ((error: unknown, tried: number) => boolean | number) | undefined;
  /** Where the ids of unfinished uploads are stored, to go on after a new load. Default: nowhere. */
  rememberKey?: string | undefined;
}

export interface UploadedFile {
  /** Made of the name, the size and the date of the file. */
  id: string;
  file: { name: string; size: number };
  /** `idle` while it waits for its turn or is paused. */
  status: LoadStatus;
  paused: boolean;
  /** From 0 to 100. It never goes back. */
  progress: number;
  /** Bytes a second, while it is sent. */
  speed?: number | undefined;
  /** The seconds that are left, while it is sent. */
  left?: number | undefined;
  /** What failed, while `status` is `error`. */
  error?: unknown | undefined;
}

export interface UseUploadReturn {
  /** Takes a file. One that is on its way already isn't taken twice. */
  upload: (file: File) => void;
  files: UploadedFile[];
  /** Pauses one upload, or all. The pieces on their way are aborted. */
  pause: (id?: string) => void;
  /** Goes on with one upload, or all that were paused or failed. `file` reads the same file anew. */
  resume: (id?: string, file?: File) => void;
  /** Takes one upload out, or all, and forgets where it was. */
  cancel: (id?: string) => void;
}

interface Job {
  id: string;
  file: File;
  progress: number;
  speed?: number | undefined;
  left?: number | undefined;
}

/** What the server has of a file. */
interface Sent {
  id: string;
  pieceSize: number;
  tags: Record<number, string | null>;
}

const fingerprint = (file: File) => `${file.name}/${file.size}/${file.lastModified}`;
/**
 * Sends large files in pieces: progress, pause, another try, and going on after a cut or a new load
 * of the page. It works with any server that takes pieces: you give it `begin`, `send` and `finish`.
 * One file goes after the other. What is on its way is aborted when the component goes.
 */
export function useUpload(options: UseUploadOptions): UseUploadReturn {
  const stored = useRemembered<Record<string, Sent>>(options.rememberKey, { defaultValue: {} });
  const latest = useRef({ options, stored });
  useInsertionEffect(() => {
    latest.current = { options, stored };
  });

  const forget = (id: string) => {
    latest.current.stored.setValue((all) =>
      Object.fromEntries(Object.entries(all).filter(([one]) => one !== id)),
    );
  };

  const run = async (job: Job, { signal, onProgress }: TaskRunContext) => {
    const { atOnce = 3, tries = 4, shouldRetry } = latest.current.options;
    // The functions are asked for anew each time: a token may run out while a large file is sent.
    const attempting = <T>(task: (now: UseUploadOptions) => Promise<T>, ending: AbortSignal) =>
      attempt(() => task(latest.current.options), tries, ending, shouldRetry);
    const { file, id } = job;
    const before = latest.current.stored.value[id];
    const begun = await attempting(({ begin }) => begin(file, { signal, id: before?.id }), signal);
    signal.throwIfAborted();
    const same = before?.id === begun.id ? before : undefined;
    const sent: Sent = {
      id: begun.id,
      pieceSize: same?.pieceSize ?? latest.current.options.pieceSize ?? 8 * 1024 * 1024,
      tags: { ...same?.tags },
    };
    const keep = () => {
      latest.current.stored.setValue((all) => ({ ...all, [id]: { ...sent } }));
    };
    keep();

    const size = sent.pieceSize;
    const count = Math.ceil(file.size / size);
    const bytes = (index: number) => Math.min(size, file.size - index * size);
    // The server's word counts. Without one, what this page or the one before has sent.
    const have = new Set(
      (begun.have ?? Object.keys(sent.tags).map(Number)).filter((i) => i < count),
    );
    const todo = Array.from({ length: count }, (_, i) => i).filter((i) => !have.has(i));
    let there = 0;
    for (const index of have) there += bytes(index);
    const flying = new Map<number, number>();
    const started = Date.now();
    const first = there;
    const tell = () => {
      let loaded = there;
      for (const part of flying.values()) loaded += part;
      const seconds = (Date.now() - started) / 1000;
      if (seconds >= 0.5 && loaded > first) {
        job.speed = (loaded - first) / seconds;
        job.left = (file.size - loaded) / job.speed;
      }
      // 100 is for when the server has put it together.
      job.progress = Math.max(job.progress, Math.min(99, (loaded / file.size) * 100 || 0));
      onProgress(job.progress);
    };
    job.speed = job.left = undefined;
    tell();

    // A piece that fails for good stops the others.
    const stop = new AbortController();
    const pass = () => stop.abort(signal.reason);
    signal.addEventListener("abort", pass, { once: true });
    const work = async () => {
      for (let index = todo.shift(); index !== undefined; index = todo.shift()) {
        const at = index;
        const answer = await attempting(({ send }) => {
          flying.set(at, 0);
          return send({
            id: sent.id,
            piece: file.slice(at * size, at * size + bytes(at)),
            index: at,
            signal: stop.signal,
            onProgress: (percent) => {
              if (stop.signal.aborted || !flying.has(at)) return;
              flying.set(at, (bytes(at) * Math.min(100, Math.max(0, percent))) / 100);
              tell();
            },
          });
        }, stop.signal);
        stop.signal.throwIfAborted();
        flying.delete(at);
        there += bytes(at);
        sent.tags[at] = answer?.tag ?? null;
        keep();
        tell();
      }
    };
    try {
      await Promise.all(Array.from({ length: Math.max(1, atOnce) }, work));
    } catch (error) {
      stop.abort();
      throw error;
    } finally {
      signal.removeEventListener("abort", pass);
    }
    const tags = Array.from({ length: count }, (_, i) => sent.tags[i] ?? undefined);
    const result = await attempting(({ finish }) => finish({ id: sent.id, tags, signal }), signal);
    forget(id);
    return result;
  };

  const queue = useTaskQueue<Job>(run, { getId: (job) => job.id });
  const { tasks } = queue;

  return {
    upload: (file) => queue.add({ id: fingerprint(file), file, progress: 0 }),
    files: tasks.map(({ id, job, status, error }) => ({
      id,
      file: { name: job.file.name, size: job.file.size },
      status:
        status === "done"
          ? "success"
          : status === "running"
            ? "loading"
            : status === "failed"
              ? "error"
              : "idle",
      paused: status === "stopped",
      progress: status === "done" ? 100 : job.progress,
      speed: status === "running" ? job.speed : undefined,
      left: status === "running" ? job.left : undefined,
      error,
    })),
    pause: queue.stop,
    resume(id, file) {
      const task = tasks.find((one) => one.id === id);
      // Only the very same file may take its place.
      if (task && file && fingerprint(file) === id) task.job.file = file;
      queue.retry(id);
    },
    cancel(id) {
      for (const task of tasks) if (id === undefined || task.id === id) forget(task.id);
      queue.clear(id);
    },
  };
}
