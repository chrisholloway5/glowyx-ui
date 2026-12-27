"use client";

import { useEffect, useState } from "react";
import { createRecording, idle } from "../lib/media-recording.js";
import { useStableCallback } from "./use-stable-callback.js";

export type MediaRecorderState = "idle" | "recording" | "paused" | "error";

/**
 * Why it doesn't record. `"unsupported"`: the browser can't record. `"no-track"`: nothing in the stream
 * is on any more. `"failed"`: anything else.
 */
export type MediaRecorderError = "unsupported" | "no-track" | "failed";

export interface MediaRecordingDetails {
  /** How long it is without its pauses, in milliseconds. */
  duration: number;
  /** What the browser made of it, such as `"video/webm;codecs=vp9,opus"`. */
  type: string;
}

export interface UseMediaRecorderOptions {
  /**
   * What to record, such as `"video/mp4"`. The browser takes its own choice when it can't, which is WebM
   * in Chrome and Firefox and MP4 in Safari.
   */
  type?: string | undefined;
  /** Stops by itself after so many milliseconds, pauses not counted. Default: never. */
  maxDuration?: number | undefined;
  /** Gets the recording once it has ended. Not after `cancel`, and not when nothing was recorded. */
  onComplete?: ((recording: Blob, details: MediaRecordingDetails) => void) | undefined;
  /** Gets the recording piece by piece while it goes on, for a service that takes it live. */
  onData?: ((chunk: Blob) => void) | undefined;
  /** How many milliseconds go into a piece for `onData`. Default `1000`. */
  timeslice?: number | undefined;
  /** How much the picture may take, in bits per second. Default: the browser's choice. */
  videoBitsPerSecond?: number | undefined;
  /** How much the sound may take, in bits per second. Default: the browser's choice. */
  audioBitsPerSecond?: number | undefined;
}

interface Answers {
  /** What it does now. */
  state: MediaRecorderState;
  /** Why it is in the state `"error"`, else `null`. */
  error: MediaRecorderError | null;
  /** The stream while it records. */
  stream: MediaStream | null;
  /**
   * When it began, in milliseconds since 1970, moved on by the length of each pause: now less this is
   * the time recorded.
   */
  startedAt: number | null;
  /** When the pause began that it is in. */
  pausedAt: number | null;
}

export interface UseMediaRecorderReturn extends Answers {
  /** Records the stream, and says whether it does. Not while a recording goes on. */
  start: (stream: MediaStream) => boolean;
  /** Rests. */
  pause: () => void;
  /** Goes on after a pause. */
  resume: () => void;
  /** Ends the recording and hands it to `onComplete`. */
  stop: () => void;
  /** Ends it and throws it away. Also clears an error. */
  cancel: () => void;
}

/**
 * Records a stream that the page has, such as a camera, a shared screen or a canvas, and hands the file
 * to `onComplete`. The stream stays yours: end its tracks yourself when you are done with it. A
 * recording that goes on when the component goes is thrown away, and one that was stopped before is
 * still handed over.
 *
 * When every track ends from outside, the recording ends and what there is of it is handed over.
 */
export function useMediaRecorder({
  type,
  maxDuration = Number.POSITIVE_INFINITY,
  onComplete,
  onData,
  timeslice = 1000,
  videoBitsPerSecond,
  audioBitsPerSecond,
}: UseMediaRecorderOptions = {}): UseMediaRecorderReturn {
  const [answers, setAnswers] = useState<Answers>(idle as Answers);
  // The state "asking" is for a recorder that fetches its stream itself, which this one never does.
  const [recorder] = useState(() =>
    createRecording<MediaRecorderError>((next) => setAnswers(next as Answers)),
  );
  const complete = useStableCallback(onComplete);
  const data = useStableCallback(onData);
  const live = onData !== undefined;

  useEffect(() => {
    recorder.set({
      type,
      maxDuration,
      timeslice,
      live,
      videoBitsPerSecond,
      audioBitsPerSecond,
      onComplete: complete,
      onData: data,
    });
  }, [
    recorder,
    type,
    maxDuration,
    timeslice,
    live,
    videoBitsPerSecond,
    audioBitsPerSecond,
    complete,
    data,
  ]);

  useEffect(() => recorder.mount(), [recorder]);

  const start = useStableCallback((stream: MediaStream) => {
    if (recorder.isBusy()) return false;
    if (typeof MediaRecorder === "undefined") {
      recorder.fail("unsupported");
      return false;
    }
    if (!stream.getTracks().some((track) => track.readyState === "live")) {
      recorder.fail("no-track");
      return false;
    }
    return recorder.start(stream);
  });

  const { pause, resume, stop, cancel } = recorder;
  return { ...answers, start, pause, resume, stop, cancel };
}
