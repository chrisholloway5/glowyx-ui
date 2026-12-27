"use client";

import { useEffect, useState } from "react";
import { downloadFile } from "../lib/download-file.js";
import { fileNameOf, fromAddress, plain } from "../lib/file-name-of.js";
import { refusalOf } from "../lib/refusal-of.js";
import type { LoadStatus } from "./use-load.js";

export interface DownloadOptions {
  /** The file's name. Default: what the answer says, then the end of the address. */
  name?: string | undefined;
  /**
   * `"ask"` lets people choose where it goes and writes it there as it comes, where the browser can.
   * Default `"downloads"`.
   */
  as?: "ask" | "downloads" | undefined;
}

/** An address, a request, or what makes one of your own. `signal` is aborted by `stop`. */
export type DownloadRequest =
  string | Request | ((request: { signal: AbortSignal }) => Promise<Response>);

export interface DownloadState {
  status: LoadStatus;
  /** The bytes that have come. */
  loaded: number;
  /** The bytes of the file, when the answer says so. */
  total?: number | undefined;
  /** From 0 to 100, when `total` is known. */
  progress?: number | undefined;
  /** Bytes a second, while it comes. */
  speed?: number | undefined;
  /**
   * What failed. For an answer that refuses, its `message` is the first line of a plain text, or the
   * sentence in a JSON, and else the number: anything more could hold what nobody should read.
   */
  error?: unknown | undefined;
}

export interface UseDownloadReturn extends DownloadState {
  /**
   * Fetches and saves. Resolves when that has ended, well or not: `status` says which. While one is on
   * its way, another call gets the same promise.
   */
  download: (request: DownloadRequest, options?: DownloadOptions) => Promise<void>;
  /** Ends it, and leaves no file behind. */
  stop: () => void;
}

interface Writable {
  write: (chunk: Uint8Array) => Promise<void>;
  close: () => Promise<void>;
  /** Throws away what was written. */
  abort: () => Promise<void>;
}

/** Where the person chose. Only some browsers can take a file away again. */
interface Handle {
  createWritable: () => Promise<Writable>;
  remove?: () => Promise<void>;
}

type SavePicker = (options: { suggestedName: string }) => Promise<Handle>;

/** Where the person chose, or `undefined` where the browser can't ask. */
async function chosen(name: string) {
  const pick = (window as unknown as { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
  try {
    return await pick?.call(window, { suggestedName: name });
  } catch (error) {
    // Closed by the person. Anything else means that it can't be asked here.
    if ((error as Error).name === "AbortError") throw error;
    return undefined;
  }
}

const quietly = (task: (() => unknown) | undefined) =>
  Promise.resolve()
    .then(task)
    .catch(() => {});

const idle: DownloadState = { status: "idle", loaded: 0 };

function createDownload(setState: (state: DownloadState) => void) {
  let current: { controller: AbortController; done: Promise<void> } | undefined;
  let gone = false;
  let leaving = false;

  async function fetched(
    request: DownloadRequest,
    { name, as = "downloads" }: DownloadOptions,
    signal: AbortSignal,
    show: (state: DownloadState) => void,
  ) {
    const address =
      typeof request === "string" ? request : typeof request === "function" ? "" : request.url;
    const own = plain((name ?? "").replace(/[/\\]/g, "-"));
    // Asked before anything is waited for, as the browser wants it in the press itself.
    let handle = as === "ask" ? await chosen(own ?? fromAddress(address) ?? "download") : undefined;
    let file: Writable | undefined;
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    const drop = async () => {
      // Once, and as soon as it is stopped: later the person may have saved another one there.
      const made = handle;
      handle = undefined;
      void quietly(() => reader?.cancel());
      await quietly(() => file?.abort());
      // The browser made it when it was chosen, and an empty file looks like a saved one.
      await quietly(() => made?.remove?.());
    };
    signal.addEventListener("abort", drop, { once: true });
    try {
      signal.throwIfAborted();
      const response = await (typeof request === "function"
        ? request({ signal })
        : fetch(request, { signal }));
      if (signal.aborted) {
        // A function of the app needn't heed the signal: what it brings is let go.
        void quietly(() => response.body?.cancel());
        signal.throwIfAborted();
      }
      if (!response.ok) throw await refusalOf(response);

      const length = Number(response.headers.get("content-length") ?? "");
      // Packed, the length is that of the packet, and not of what is counted.
      const packed = response.headers.get("content-encoding");
      let total = length > 0 && (!packed || packed === "identity") ? length : undefined;
      reader = response.body?.getReader();
      file = await handle?.createWritable();
      signal.throwIfAborted();
      const chunks: Uint8Array[] = [];
      const started = Date.now();
      let loaded = 0;
      let shown = 0;
      const state = (): DownloadState => {
        // More came than was said: the length was of something else.
        if (total !== undefined && loaded > total) total = undefined;
        const seconds = (Date.now() - started) / 1000;
        return {
          status: "loading",
          loaded,
          total,
          progress: total ? (loaded / total) * 100 : undefined,
          speed: seconds >= 0.5 ? loaded / seconds : undefined,
        };
      };
      show(state());
      while (reader) {
        const { done, value } = await reader.read();
        signal.throwIfAborted();
        if (done) break;
        if (file) await file.write(value);
        else chunks.push(value);
        signal.throwIfAborted();
        loaded += value.byteLength;
        // Ten times a second is as much as anybody reads.
        if (Date.now() - shown >= 100) {
          shown = Date.now();
          show(state());
        }
      }
      if (total !== undefined && loaded < total) {
        // Another site doesn't tell that its answer is packed, and a packed zip is longer.
        if (response.type !== "cors") throw new TypeError("The download was cut off");
        total = loaded;
      }
      if (file) {
        await file.close().catch((cause: Error) => {
          // An AbortError here is the browser's own refusal, and nobody has stopped anything.
          throw new Error(cause.message, { cause });
        });
      } else {
        const type = response.headers.get("content-type") ?? "application/octet-stream";
        downloadFile(
          new Blob(chunks as BlobPart[], { type }),
          own ?? fileNameOf(response) ?? fromAddress(response.url || address) ?? "download",
        );
      }
      show({ ...state(), status: "success", speed: undefined });
    } catch (error) {
      await drop();
      throw error;
    } finally {
      signal.removeEventListener("abort", drop);
    }
  }

  function stop() {
    if (!current) return;
    current.controller.abort();
    current = undefined;
    setState(idle);
  }

  return {
    download(request: DownloadRequest, options: DownloadOptions = {}): Promise<void> {
      if (gone) return Promise.resolve();
      if (current) return current.done;
      const controller = new AbortController();
      const { signal } = controller;
      const mine = { controller, done: Promise.resolve() };
      current = mine;
      let last = idle;
      const show = (state: DownloadState) => {
        if (current !== mine) return;
        last = state;
        setState(state);
      };
      show({ status: "loading", loaded: 0 });
      mine.done = fetched(request, options, signal, show).then(
        () => {
          if (current === mine) current = undefined;
        },
        (error: unknown) => {
          if (current !== mine) return;
          // The person closed the window that asks where to save.
          const closed = (error as Error)?.name === "AbortError";
          show(closed ? idle : { ...last, status: "error", speed: undefined, error });
          current = undefined;
        },
      );
      return mine.done;
    },
    stop,
    mount() {
      gone = leaving = false;
    },
    leave() {
      leaving = true;
      // Later: React's strict mode takes an effect away and brings it straight back, and a child's
      // effect may start a download in between.
      queueMicrotask(() => {
        if (!leaving) return;
        gone = true;
        // It may only be hidden, and must not say that it loads when it comes back.
        stop();
      });
    },
  };
}

/**
 * Fetches a file with its progress, a stop and a proper name, for an address that needs a header or
 * a file that takes long. For any other, a link with `download` is better: the browser shows how far
 * it is. What is on its way is aborted when the component goes.
 */
export function useDownload(): UseDownloadReturn {
  const [state, setState] = useState<DownloadState>(idle);
  const [runner] = useState(() => createDownload(setState));
  useEffect(() => {
    runner.mount();
    return runner.leave;
  }, [runner]);
  return { ...state, download: runner.download, stop: runner.stop };
}
