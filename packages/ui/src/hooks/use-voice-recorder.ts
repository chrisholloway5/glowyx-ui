"use client";

import { useEffect, useState } from "react";
import { createRecording, idle } from "../lib/media-recording.js";
import { useStableCallback } from "./use-stable-callback.js";

export type VoiceRecorderState = "idle" | "asking" | "recording" | "paused" | "error";

/**
 * Why it doesn't record. `"denied"`: the person or the browser said no. `"no-device"`: there is no
 * microphone, or the chosen one has gone. `"in-use"`: another program has it. `"unsupported"`: the
 * browser can't record, or the page has no HTTPS. `"failed"`: anything else.
 */
export type VoiceRecorderError = "denied" | "no-device" | "in-use" | "unsupported" | "failed";

export interface VoiceRecording {
  /** How long it is without its pauses, in milliseconds. */
  duration: number;
  /** What the browser made of it, such as `"audio/webm;codecs=opus"`. */
  type: string;
}

export interface UseVoiceRecorderOptions {
  /** Which microphone, by its id from `enumerateDevices`. Default: the one the browser takes. */
  deviceId?: string | undefined;
  /** Stops by itself after so many milliseconds, pauses not counted. Default: never. */
  maxDuration?: number | undefined;
  /** Gets the recording once it has ended. Not after `cancel`, and not when nothing was recorded. */
  onComplete?: ((recording: Blob, details: VoiceRecording) => void) | undefined;
  /** Gets the recording piece by piece while it goes on, for a service that listens live. */
  onData?: ((chunk: Blob) => void) | undefined;
  /** How many milliseconds of sound go into a piece for `onData`. Default `1000`. */
  timeslice?: number | undefined;
}

interface Answers {
  /** What it does now. */
  state: VoiceRecorderState;
  /** Why it is in the state `"error"`, else `null`. */
  error: VoiceRecorderError | null;
  /** The microphone's sound while it records, for `useAudioLevel`. */
  stream: MediaStream | null;
  /**
   * When it began, in milliseconds since 1970, moved on by the length of each pause: now less this is
   * the time recorded.
   */
  startedAt: number | null;
  /** When the pause began that it is in. */
  pausedAt: number | null;
}

export interface UseVoiceRecorderReturn extends Answers {
  /** Asks for the microphone and records. Does nothing while it asks or records. */
  start: () => void;
  /** Rests and keeps the microphone. */
  pause: () => void;
  /** Goes on after a pause. */
  resume: () => void;
  /** Ends the recording and hands it to `onComplete`. */
  stop: () => void;
  /** Ends it and throws it away. Also clears an error. */
  cancel: () => void;
}

/** The names a browser gives to what went wrong. */
const reasons: Record<string, VoiceRecorderError> = {
  NotAllowedError: "denied",
  SecurityError: "denied",
  NotFoundError: "no-device",
  OverconstrainedError: "no-device",
  NotReadableError: "in-use",
  AbortError: "in-use",
};

/**
 * Records the microphone. It asks for it when `start` is called, hands the sound to `onComplete`, and
 * gives a reason for everything that can go wrong. The microphone is off again after `stop`, `cancel`
 * and an error, and when the component goes, also when the permission only comes after that. A recording
 * that goes on then is thrown away, and one that was stopped before is still handed over.
 *
 * If the microphone is pulled out, the recording ends and what there is of it is handed over.
 */
export function useVoiceRecorder({
  deviceId,
  maxDuration = Number.POSITIVE_INFINITY,
  onComplete,
  onData,
  timeslice = 1000,
}: UseVoiceRecorderOptions = {}): UseVoiceRecorderReturn {
  const [answers, setAnswers] = useState<Answers>(idle);
  const [recorder] = useState(() => createRecording<VoiceRecorderError>(setAnswers));
  const complete = useStableCallback(onComplete);
  const data = useStableCallback(onData);
  const live = onData !== undefined;

  useEffect(() => {
    recorder.set({ maxDuration, timeslice, live, onComplete: complete, onData: data });
  }, [recorder, maxDuration, timeslice, live, complete, data]);

  useEffect(() => recorder.mount(), [recorder]);

  const start = useStableCallback(() => {
    if (recorder.isBusy()) return;
    // A page without HTTPS has no mediaDevices.
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      recorder.fail("unsupported");
      return;
    }
    recorder.ask(
      () =>
        navigator.mediaDevices.getUserMedia({
          audio: deviceId ? { deviceId: { exact: deviceId } } : true,
        }),
      (error) => reasons[(error as DOMException)?.name] ?? "failed",
    );
  });

  const { pause, resume, stop, cancel } = recorder;
  return { ...answers, start, pause, resume, stop, cancel };
}
