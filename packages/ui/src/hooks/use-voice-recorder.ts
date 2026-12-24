"use client";

import { useEffect, useState } from "react";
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

const idle: Answers = {
  state: "idle",
  error: null,
  stream: null,
  startedAt: null,
  pausedAt: null,
};

/** The first that the browser can record: Chrome and Firefox take WebM, Safari MP4. */
const types = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
];

/** The names a browser gives to what went wrong. */
const reasons: Record<string, VoiceRecorderError> = {
  NotAllowedError: "denied",
  SecurityError: "denied",
  NotFoundError: "no-device",
  OverconstrainedError: "no-device",
  NotReadableError: "in-use",
  AbortError: "in-use",
};

/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

const turnOff = (stream: MediaStream | null) => {
  for (const track of stream?.getTracks() ?? []) track.stop();
};

/** One recording, from the question for the microphone to its end. */
interface Session {
  /** No longer wanted. */
  dropped?: boolean | undefined;
  /** Told to end: what is left of the sound is on its way. */
  ending?: boolean | undefined;
  recorder?: MediaRecorder | undefined;
  end?: (() => void) | undefined;
}

type Options = Pick<UseVoiceRecorderOptions, "deviceId" | "timeslice"> & {
  maxDuration: number;
  /** Whether anybody wants the pieces. */
  live: boolean;
  onComplete: (recording: Blob, details: VoiceRecording) => void;
  onData: (chunk: Blob) => void;
};

function createRecorder(publish: (answers: Answers) => void) {
  let options: Options;
  let session: Session | null = null;
  let gone = false;
  let answers = idle;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** What was recorded up to the last pause, and since when it has gone on, by a clock nobody can set. */
  let recorded = 0;
  let since: number | null = null;

  const say = (change: Partial<Answers>) => {
    answers = { ...answers, ...change };
    publish(answers);
  };
  const fail = (error: VoiceRecorderError) => {
    session = null;
    say({ ...idle, state: "error", error });
  };
  const soFar = () => recorded + (since === null ? 0 : performance.now() - since);

  const setTimer = () => {
    clearTimeout(timer);
    if (since === null || !(options.maxDuration < Number.POSITIVE_INFINITY)) return;
    const rest = Math.max(0, options.maxDuration - soFar());
    // Looks again after a wait that was cut short, and when a timer runs out a moment early.
    timer = setTimeout(
      () => {
        if (soFar() >= options.maxDuration) api.stop();
        else setTimer();
      },
      Math.min(LONGEST, Math.ceil(rest)),
    );
  };
  /** Stops the clock and returns the length. */
  const halt = () => {
    recorded = soFar();
    since = null;
    clearTimeout(timer);
    return recorded;
  };

  /** What is recorded now is no longer wanted. */
  const drop = () => {
    if (session) session.dropped = true;
    session?.end?.();
    session = null;
  };

  /** Records what comes from the microphone. */
  const record = (own: Session, stream: MediaStream) => {
    const type = types.find((one) => MediaRecorder.isTypeSupported?.(one));
    const recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    let duration = 0;
    let error: VoiceRecorderError | null = null;

    own.recorder = recorder;
    own.end = () => {
      if (own.ending) return;
      own.ending = true;
      duration = halt();
      if (recorder.state !== "inactive") recorder.stop();
      turnOff(stream);
    };
    recorder.onstart = () => {
      if (own.dropped || own.ending) return;
      since = performance.now();
      setTimer();
      say({ state: "recording", stream, startedAt: Date.now() });
    };
    recorder.ondataavailable = ({ data }) => {
      if (own.dropped || data.size === 0) return;
      chunks.push(data);
      if (options.live) options.onData(data);
    };
    recorder.onerror = () => {
      error = "failed";
      own.end?.();
    };
    recorder.onstop = () => {
      // Without a word from us when the microphone was pulled out.
      own.end?.();
      if (own.dropped) return;
      // Somebody may have begun anew while the last piece was on its way.
      if (session === own) {
        if (error) fail(error);
        else {
          session = null;
          say(idle);
        }
      }
      if (chunks.length === 0) return;
      const made = recorder.mimeType || type || chunks[0]?.type || "";
      options.onComplete(new Blob(chunks, { type: made }), { duration, type: made });
    };
    for (const track of stream.getTracks()) track.addEventListener("ended", () => own.end?.());
    recorder.start(options.live ? options.timeslice : undefined);
  };

  const ask = async (own: Session) => {
    const { deviceId } = options;
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: deviceId ? { deviceId: { exact: deviceId } } : true,
      });
      // Nobody else would turn it off when the answer comes too late.
      if (own.dropped) turnOff(stream);
      else record(own, stream);
    } catch (error) {
      turnOff(stream);
      if (!own.dropped) fail(reasons[(error as DOMException)?.name] ?? "failed");
    }
  };

  const api = {
    set(next: Options) {
      options = next;
      setTimer();
    },
    start() {
      if (gone || (session && !session.ending)) return;
      // A page without HTTPS has no mediaDevices.
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        fail("unsupported");
        return;
      }
      session = {};
      recorded = 0;
      say({ ...idle, state: "asking" });
      ask(session);
    },
    pause() {
      if (answers.state !== "recording" || session?.recorder?.state !== "recording") return;
      session.recorder.pause();
      halt();
      say({ state: "paused", pausedAt: Date.now() });
    },
    resume() {
      if (answers.state !== "paused" || session?.recorder?.state !== "paused") return;
      session.recorder.resume();
      since = performance.now();
      setTimer();
      const { startedAt, pausedAt } = answers;
      say({
        state: "recording",
        startedAt: (startedAt ?? 0) + Date.now() - (pausedAt ?? 0),
        pausedAt: null,
      });
    },
    stop() {
      // While it still asks there is nothing to hand over.
      if (answers.state === "asking") api.cancel();
      else session?.end?.();
    },
    cancel() {
      drop();
      if (answers !== idle) say(idle);
    },
    /** The component is there. Returns what ends everything without a word to anybody. */
    mount() {
      gone = false;
      // React keeps the state of what it only hides (Activity), and of a file that is saved while one works
      // on it. The recording is gone by then.
      publish(answers);
      return () => {
        gone = true;
        // stop() and closing the panel in one press: that recording is still wanted.
        if (!session?.ending) drop();
        // StrictMode takes the component away and brings it back with its state.
        answers = idle;
      };
    },
  };
  return api;
}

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
  const [recorder] = useState(() => createRecorder(setAnswers));
  const complete = useStableCallback(onComplete);
  const data = useStableCallback(onData);
  const live = onData !== undefined;

  useEffect(() => {
    recorder.set({ deviceId, maxDuration, timeslice, live, onComplete: complete, onData: data });
  }, [recorder, deviceId, maxDuration, timeslice, live, complete, data]);

  useEffect(() => recorder.mount(), [recorder]);

  const { start, pause, resume, stop, cancel } = recorder;
  return { ...answers, start, pause, resume, stop, cancel };
}
