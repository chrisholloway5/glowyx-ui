"use client";

import { useEffect, useState } from "react";
import { downloadFile } from "../lib/download-file.js";
import { fileNameOf, fromAddress, plain } from "../lib/file-name-of.js";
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

export type DownloadRequest = string | Request | (() => Promise<Response>);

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
  /** What failed. For an answer that refuses, its `message` is what the server wrote. */
  error?: unknown | undefined;
}

export interface UseDownloadReturn extends DownloadState {
  /** Fetches and saves. While one is on its way, another call gets the same promise. */
  download: (request: DownloadRequest, options?: DownloadOptions) => Promise<void>;
  /** Ends it, and leaves no half file. */
  stop: () => void;
}

interface Sink {
  write: (chunk: Uint8Array) => Promise<void> | void;
  close: () => Promise<void>;
  /** Throws away what was written. */
  drop: () => Promise<void> | void;
}

type SavePicker = (options: { suggestedName: string }) => Promise<{
  createWritable: () => Promise<{
    write: (chunk: Uint8Array) => Promise<void>;
    close: () => Promise<void>;
    abort: () => Promise<void>;
  }>;
}>;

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

async function refused(response: Response): Promise<Error> {
  const type = response.headers.get("content-type") ?? "";
  // A page of HTML says nothing that can be shown.
  const text = type.includes("html") ? "" : (await response.text().catch(() => "")).trim();
  const error = new Error(text.slice(0, 500) || `${response.status} ${response.statusText}`.trim());
  return Object.assign(error, { status: response.status });
}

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
    // Asked before anything is waited for, as the browser wants it in the press itself.
    const handle =
      as === "ask" ? await chosen(plain(name ?? "") ?? fromAddress(address) ?? "download") : null;
    signal.throwIfAborted();
    const response =
      typeof request === "function" ? await request() : await fetch(request, { signal });
    if (signal.aborted) {
      // A function of the app has no signal: what it brings is let go.
      void response.body?.cancel().catch(() => {});
      signal.throwIfAborted();
    }
    if (!response.ok) throw await refused(response);

    const length = Number(response.headers.get("content-length") ?? "");
    // Packed, the length is that of the packet, and not of what is counted.
    const packed = response.headers.get("content-encoding");
    let total = length > 0 && (!packed || packed === "identity") ? length : undefined;
    const chunks: Uint8Array[] = [];
    let sink: Sink;
    if (handle) {
      const file = await handle.createWritable();
      sink = {
        write: (chunk) => file.write(chunk),
        close: file.close.bind(file),
        drop: () => file.abort(),
      };
    } else {
      sink = {
        write: (chunk) => {
          chunks.push(chunk);
        },
        close: async () => {
          const type = response.headers.get("content-type") ?? "application/octet-stream";
          const saved = plain(name ?? "") ?? fileNameOf(response);
          downloadFile(
            new Blob(chunks as BlobPart[], { type }),
            saved ?? fromAddress(response.url || address) ?? "download",
          );
        },
        drop: () => {},
      };
    }

    const reader = response.body?.getReader();
    const stop = () => void reader?.cancel().catch(() => {});
    signal.addEventListener("abort", stop, { once: true });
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
    try {
      while (reader) {
        const { done, value } = await reader.read();
        signal.throwIfAborted();
        if (done) break;
        await sink.write(value);
        signal.throwIfAborted();
        loaded += value.byteLength;
        // Ten times a second is as much as anybody reads.
        if (Date.now() - shown >= 100) {
          shown = Date.now();
          show(state());
        }
      }
      if (total !== undefined && loaded < total) throw new TypeError("The download was cut off");
      await sink.close();
      show({ ...state(), status: "success", speed: undefined });
    } catch (error) {
      await Promise.resolve(sink.drop()).catch(() => {});
      throw error;
    } finally {
      signal.removeEventListener("abort", stop);
    }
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
    stop() {
      if (!current) return;
      current.controller.abort();
      current = undefined;
      setState(idle);
    },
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
        current?.controller.abort();
        current = undefined;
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
