"use client";

import { useEffect, useState } from "react";
import type { ChatStatus } from "../lib/run-status.js";
import { useStableCallback } from "./use-stable-callback.js";

/** What a text can come from: an answer of a server, a stream, or anything that gives pieces in turn. */
export type TextStreamBody =
  Response | ReadableStream<Uint8Array | string> | AsyncIterable<Uint8Array | string>;

/** Begins the request. Pass `signal` on, so that stopping ends it. */
export type TextStreamSource = (signal: AbortSignal) => TextStreamBody | Promise<TextStreamBody>;

/**
 * How the text is packed. `text`: as it is. `events`: server-sent events, of which the data counts.
 * `lines`: one after the other, mostly with JSON in each. `auto` goes by the answer's Content-Type.
 */
export type TextStreamFormat = "auto" | "text" | "events" | "lines";

export interface ReadTextStreamOptions {
  /** Default `"auto"`, which is `"text"` for a stream that is no answer of a server. */
  format?: TextStreamFormat | undefined;
  /**
   * Picks the text out of the data of an event, or out of a line. `type` is the event's name, else
   * `"message"`. Nothing returned adds nothing, and an error ends it. Default: the data as it is.
   */
  select?: ((data: string, type: string) => string | null | undefined) | undefined;
  /** Ends the reading: it then throws the signal's reason. */
  signal?: AbortSignal | undefined;
}

export type UseTextStreamOptions = Omit<ReadTextStreamOptions, "signal">;

/** How it ended. `stopped`: by `stop`, by a newer start, or because the component went. */
export interface TextStreamResult {
  reason: "finished" | "stopped" | "failed";
  /** What had arrived until then. */
  text: string;
  /** Why it failed. */
  error?: unknown | undefined;
}

interface Answers {
  /** What has arrived so far. It stays after a stop and after an error. */
  text: string;
  /** `submitted` until the first piece, then `streaming`, and `idle` once it has ended. */
  status: ChatStatus;
  /** Why it failed, or `null`. */
  error: unknown;
}

export interface UseTextStreamReturn extends Answers {
  /** Begins, with an empty text. What still runs is stopped. The promise never rejects. */
  start: (source: TextStreamSource) => Promise<TextStreamResult>;
  /** Begins the last source anew. `null` when there was none. */
  retry: () => Promise<TextStreamResult> | null;
  /** Ends it, and keeps the text. */
  stop: () => void;
  /** Ends it, and forgets text and error. */
  reset: () => void;
}

/** The server said no. Its answer is in `response`, unread. */
export class TextStreamError extends Error {
  readonly response: Response;

  constructor(response: Response) {
    super(`The server answered with ${response.status}.`);
    this.name = "TextStreamError";
    this.response = response;
  }
}

/** Hands on whole lines and keeps the rest for the next piece. */
function createLines() {
  let rest = "";
  return {
    add(piece: string) {
      // A \r at the end may be the first half of \r\n.
      const lines = (rest + piece).split(/\r\n|\r(?!$)|\n/);
      rest = lines.pop() ?? "";
      return lines;
    },
    rest: () => rest,
  };
}

function formatOf(body: TextStreamBody) {
  const type = "headers" in body ? (body.headers.get("content-type") ?? "") : "";
  if (type.includes("text/event-stream")) return "events";
  return /ndjson|jsonl|json-seq/.test(type) ? "lines" : "text";
}

/** Reads a stream or an iterable piece by piece. */
function readerOf(body: TextStreamBody) {
  const source = "headers" in body ? body.body : body;
  if (!source) return null;
  if ("getReader" in source) {
    const reader = source.getReader();
    return { read: () => reader.read(), cancel: () => reader.cancel() };
  }
  const pieces = source[Symbol.asyncIterator]();
  return { read: () => pieces.next(), cancel: async () => pieces.return?.() };
}

/**
 * The text of an answer, piece by piece: `for await (const piece of readTextStream(answer))`. A letter
 * that was cut in two on its way arrives whole, and so does an event. It throws a `TextStreamError`
 * for an answer that isn't `ok`.
 */
export async function* readTextStream(
  body: TextStreamBody,
  { format = "auto", select = (data) => data, signal }: ReadTextStreamOptions = {},
): AsyncGenerator<string, void, undefined> {
  if ("headers" in body && !body.ok) throw new TextStreamError(body);
  const packed = format === "auto" ? formatOf(body) : format;
  const reader = readerOf(body);
  if (!reader) return;

  let end = () => {};
  const aborted = new Promise<never>((_, reject) => {
    end = () => reject(signal?.reason);
  });
  // Nobody may be waiting when it comes.
  aborted.catch(() => {});
  signal?.addEventListener("abort", end);
  if (signal?.aborted) end();

  const decoder = new TextDecoder();
  const lines = createLines();
  let data: string[] = [];
  let type = "message";

  /** What a whole line adds to the text. */
  const take = (line: string) => {
    // Each record of application/json-seq begins with a sign of its own.
    if (packed === "lines") return line.trim() ? select(line.replace("\u001e", ""), type) : "";
    if (line) {
      const [, field, value = ""] = /^([^:]*):? ?([\s\S]*)$/.exec(line) ?? [];
      if (field === "data") data.push(value);
      else if (field === "event") type = value;
      return "";
    }
    // An empty line ends an event.
    const event = [data, type] as const;
    data = [];
    type = "message";
    return event[0].length > 0 ? select(event[0].join("\n"), event[1] || type) : "";
  };

  try {
    for (let isDone = false; !isDone; ) {
      const next = await Promise.race([aborted, reader.read()]);
      isDone = next.done === true;
      const piece =
        typeof next.value === "string"
          ? next.value
          : decoder.decode(next.value || undefined, { stream: !isDone });
      if (packed === "text") {
        if (piece) yield piece;
        continue;
      }
      const whole = lines.add(piece);
      const rest = lines.rest();
      // The last line may lack its end. An event that does was cut off, and isn't one.
      if (isDone && (packed === "lines" || rest.endsWith("\r")))
        whole.push(rest.replace(/\r$/, ""));
      for (const line of whole) {
        // One piece may hold many lines, and the signal come between two of them.
        signal?.throwIfAborted();
        const text = take(line);
        if (text) yield text;
      }
    }
  } finally {
    signal?.removeEventListener("abort", end);
    // Lets go of the connection when the reading ended before the text did.
    reader.cancel().catch(() => {});
  }
}

const nothing: Answers = { text: "", status: "idle", error: null };

type Read = (body: TextStreamBody, signal: AbortSignal) => AsyncIterable<string>;

function createStream(publish: (answers: Answers) => void) {
  let answers = nothing;
  let last: TextStreamSource | undefined;
  let isGone = false;
  /** Stops what runs now. */
  let halt: (() => void) | undefined;

  const say = (change: Partial<Answers>) => {
    answers = { ...answers, ...change };
    publish(answers);
  };

  return {
    start(source: TextStreamSource, read: Read) {
      halt?.();
      return new Promise<TextStreamResult>((resolve) => {
        let text = "";
        if (isGone) return resolve({ reason: "stopped", text });
        last = source;
        say({ ...nothing, status: "submitted" });
        const controller = new AbortController();
        let isOver = false;
        let frame = 0;

        const show = () => {
          frame = 0;
          say({ text, status: "streaming" });
        };
        const end = (reason: TextStreamResult["reason"], error?: unknown) => {
          if (isOver) return;
          isOver = true;
          halt = undefined;
          cancelAnimationFrame(frame);
          // Not after a fault: the app may want to read what the server says about it.
          if (reason === "stopped") controller.abort();
          const isFailed = reason === "failed";
          say({ text, status: isFailed ? "error" : "idle", error: isFailed ? error : null });
          resolve(isFailed ? { reason, text, error } : { reason, text });
        };
        halt = () => end("stopped");

        const run = async () => {
          const { signal } = controller;
          for await (const piece of read(await source(signal), signal)) {
            // Stopped by the app's own select, which had this piece in its hands.
            if (isOver) return;
            text += piece;
            // Once a frame, however many pieces come. A hidden tab has no frames, and shows it at the end.
            frame ||= requestAnimationFrame(show);
          }
        };
        run().then(
          () => end("finished"),
          (error) => end("failed", error),
        );
      });
    },
    last: () => last,
    stop: () => halt?.(),
    reset() {
      halt?.();
      say(nothing);
    },
    mount() {
      isGone = false;
      return () => {
        isGone = true;
        halt?.();
      };
    },
  };
}

/**
 * Reads an answer while your server is still writing it, such as that of a language model. It holds one
 * answer: a chat with a history and tools wants an SDK, or a store of your own.
 */
export function useTextStream({ format, select }: UseTextStreamOptions = {}): UseTextStreamReturn {
  const [answers, setAnswers] = useState(nothing);
  const [stream] = useState(() => createStream(setAnswers));
  const read = useStableCallback((body: TextStreamBody, signal: AbortSignal) =>
    readTextStream(body, { format, select, signal }),
  );
  const start = useStableCallback((source: TextStreamSource) => stream.start(source, read));
  const retry = useStableCallback(() => {
    const last = stream.last();
    return last ? stream.start(last, read) : null;
  });

  useEffect(() => stream.mount(), [stream]);

  return { ...answers, start, retry, stop: stream.stop, reset: stream.reset };
}
