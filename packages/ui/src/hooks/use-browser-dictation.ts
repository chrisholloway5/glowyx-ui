"use client";

import { useEffect, useState } from "react";
import { useStore } from "../lib/use-store.js";
import { useStableCallback } from "./use-stable-callback.js";
import type { VoiceRecorderError } from "./use-voice-recorder.js";

export type BrowserDictationState = "idle" | "asking" | "recording" | "transcribing" | "error";

export interface UseBrowserDictationOptions {
  /** The language that is spoken, such as `"nl-NL"`. Default: that of the page. */
  lang?: string | undefined;
  /** Gets the words that may still change, each time they do, and `""` once they are final. */
  onInterim?: ((words: string) => void) | undefined;
  /** Gets each piece that is final, while the person goes on speaking. */
  onFinal?: ((words: string) => void) | undefined;
  /** Gets all the words once, at the end. Not after `cancel`, and not when nothing was said. */
  onComplete?: ((transcript: string) => void) | undefined;
}

interface Answers {
  /** What it does now. While it is `"transcribing"` the last words are on their way. */
  state: BrowserDictationState;
  /** Why it is in the state `"error"`, else `null`. */
  error: VoiceRecorderError | null;
  /** When it began to listen, in milliseconds since 1970. */
  startedAt: number | null;
  /** The words that are final. */
  transcript: string;
  /** The words after them that may still change. */
  interim: string;
  /** Whether it has listened for five seconds and heard nothing at all. */
  silent: boolean;
}

export interface UseBrowserDictationReturn extends Answers {
  /** Whether this browser can do it. `false` on a server and until the page is hydrated. */
  supported: boolean;
  /** Always `null`: the browser keeps the sound to itself. As in `useVoiceRecorder`. */
  stream: null;
  /** Always `null`: it can't pause. As in `useVoiceRecorder`. */
  pausedAt: null;
  /** Asks for the microphone and listens. Does nothing while it asks, listens or ends. */
  start: () => void;
  /** Ends it and hands the words to `onComplete`. */
  stop: () => void;
  /** Ends it and throws the words away. Also clears an error. */
  cancel: () => void;
}

/** What we use of the browser's recognition, which TypeScript has no types for. */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onsoundstart: (() => void) | null;
  onresult: ((event: { results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
interface RecognitionResult extends ArrayLike<{ transcript: string }> {
  isFinal: boolean;
}

const recognition = () => {
  if (typeof window === "undefined") return undefined;
  const { SpeechRecognition, webkitSpeechRecognition } = window as unknown as Record<
    string,
    (new () => Recognition) | undefined
  >;
  return SpeechRecognition ?? webkitSpeechRecognition;
};

const never = () => () => {};
const isSupported = () => recognition() !== undefined;
const isNotOnServer = () => false;

/** The names a browser gives to what went wrong. */
const reasons: Record<string, VoiceRecorderError | null> = {
  "not-allowed": "denied",
  "service-not-allowed": "denied",
  "audio-capture": "no-device",
  "language-not-supported": "unsupported",
  // Nobody spoke for a while, or we ended it. It begins anew if it is still wanted.
  "no-speech": null,
  aborted: null,
};

/** How long nothing may be heard before it is `silent`, in ms. */
const SILENCE = 5000;
/** How long the last words may take after `stop`, in ms. Some browsers never say that they ended. */
const LAST_WORDS = 3000;
/** One that ends sooner than this after it began has not worked, in ms. */
const TOO_SOON = 1000;
/** How many times in a row it may end too soon. */
const TRIES = 4;

const idle: Answers = {
  state: "idle",
  error: null,
  startedAt: null,
  transcript: "",
  interim: "",
  silent: false,
};

/** Scripts that are written without spaces between the words. */
const spaceless =
  "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Thai}\\p{Script=Lao}\\p{Script=Khmer}\\p{Script=Myanmar}";
/** Marks that stand right after a word. Others that Unicode has in the same class begin one: ¿ @ & #. */
const closing = "\\p{Pe}.,:;!?%…،؛؟।。、，．！？：；";
const noSpaceBetween = new RegExp(
  `[${spaceless}。、，！？：；]\\n[${spaceless}]|\\n[${closing}]`,
  "u",
);

const join = (before: string, after: string) => {
  if (!before || !after) return before + after;
  return before + (noSpaceBetween.test(`${before.slice(-2)}\n${after}`) ? "" : " ") + after;
};

/** One dictation, over all the times the browser has to begin anew for it. */
interface Session {
  dropped?: boolean | undefined;
  /** Told to end: the last words are on their way. */
  ending?: boolean | undefined;
  heard?: boolean | undefined;
  listener?: Recognition | undefined;
  error?: VoiceRecorderError | null | undefined;
  /** How many times in a row it ended too soon. */
  short: number;
}

type Options = Required<
  Pick<UseBrowserDictationOptions, "onInterim" | "onFinal" | "onComplete">
> & {
  lang: string | undefined;
};

function createDictation(publish: (answers: Answers) => void) {
  let options: Options;
  let session: Session | null = null;
  let gone = false;
  let answers = idle;
  let again: ReturnType<typeof setTimeout> | undefined;
  let last: ReturnType<typeof setTimeout> | undefined;
  let quiet: ReturnType<typeof setTimeout> | undefined;

  const say = (change: Partial<Answers>) => {
    answers = { ...answers, ...change };
    publish(answers);
  };
  const clear = () => {
    for (const timer of [again, last, quiet]) clearTimeout(timer);
  };

  const hear = (own: Session, words: string, interim: string) => {
    const before = answers.interim;
    const transcript = join(answers.transcript, words);
    own.heard ||= Boolean(words || interim);
    say({ transcript, interim, silent: answers.silent && !own.heard });
    if (words) options.onFinal?.(words);
    if (interim !== before) options.onInterim?.(interim);
  };

  const finish = (own: Session) => {
    clear();
    own.dropped = true;
    // What was still open when it ended is all there will be.
    if (answers.interim) hear(own, answers.interim, "");
    session = null;
    const { transcript } = answers;
    say(own.error ? { ...idle, state: "error", error: own.error } : idle);
    if (transcript) options.onComplete?.(transcript);
  };

  const drop = () => {
    clear();
    if (!session) return;
    session.dropped = true;
    session.listener?.abort();
    session = null;
  };

  const listen = (own: Session, Listener: new () => Recognition) => {
    const listener = new Listener();
    const began = performance.now();
    /** How many of its results are final and handed over: some browsers tell of them twice. */
    let taken = 0;
    own.listener = listener;
    // In Chrome on Android each result would hold all the ones before it again.
    listener.continuous = !/android/i.test(navigator.userAgent);
    listener.interimResults = true;
    if (options.lang) listener.lang = options.lang;

    listener.onstart = () => {
      if (own.dropped || own.ending || answers.state === "recording") return;
      say({ state: "recording", startedAt: Date.now() });
      quiet = setTimeout(() => {
        if (!own.heard) say({ silent: true });
      }, SILENCE);
    };
    listener.onsoundstart = () => {
      own.heard = true;
      if (!own.dropped && answers.silent) say({ silent: false });
    };
    listener.onresult = ({ results }) => {
      if (own.dropped) return;
      let words = "";
      let interim = "";
      for (let i = taken; i < results.length; i++) {
        const result = results[i];
        const text = result?.[0]?.transcript.trim() ?? "";
        if (result?.isFinal && !interim) {
          taken = i + 1;
          words = join(words, text);
        } else interim = join(interim, text);
      }
      hear(own, words, interim);
    };
    listener.onerror = ({ error }) => {
      const reason = error in reasons ? reasons[error] : "failed";
      if (reason) own.error = reason;
    };
    listener.onend = () => {
      if (own.dropped) return;
      own.listener = undefined;
      own.short = performance.now() - began < TOO_SOON ? own.short + 1 : 0;
      if (own.short >= TRIES) own.error ??= "failed";
      if (own.error || own.ending) {
        finish(own);
        return;
      }
      // Browsers end by themselves after a silence, or a minute, while the person goes on.
      if (answers.interim) hear(own, answers.interim, "");
      again = setTimeout(() => attempt(own, Listener), own.short * 250);
    };
    listener.start();
  };

  const attempt = (own: Session, Listener: new () => Recognition) => {
    try {
      listen(own, Listener);
    } catch {
      own.error = "failed";
      finish(own);
    }
  };

  const api = {
    set(next: Options) {
      options = next;
    },
    start() {
      if (gone || session) return;
      const Listener = recognition();
      if (!Listener) {
        say({ ...idle, state: "error", error: "unsupported" });
        return;
      }
      session = { short: 0 };
      say({ ...idle, state: "asking" });
      attempt(session, Listener);
    },
    stop() {
      const own = session;
      if (!own || own.ending) return;
      if (answers.state === "asking") {
        api.cancel();
        return;
      }
      own.ending = true;
      clear();
      if (!own.listener) {
        finish(own);
        return;
      }
      say({ state: "transcribing", silent: false });
      last = setTimeout(() => {
        const { listener } = own;
        finish(own);
        listener?.abort();
      }, LAST_WORDS);
      own.listener.stop();
    },
    cancel() {
      drop();
      if (answers !== idle) say(idle);
    },
    /** The component is there. Returns what ends everything without a word to anybody. */
    mount() {
      gone = false;
      // React keeps the state of what it only hides, and the dictation is gone by then.
      publish(answers);
      return () => {
        gone = true;
        drop();
        answers = idle;
      };
    },
  };
  return api;
}

/**
 * Turns speech into text with what the browser has for it, in the shape of `useVoiceRecorder`, so that
 * the one can take the place of the other. It listens until `stop`, also where a browser ends after each
 * sentence. Not every browser can: `supported` says so, and `start` then gives the error `"unsupported"`.
 *
 * Some browsers send the sound to a service of their maker to recognise it. Tell people so.
 */
export function useBrowserDictation({
  lang,
  onInterim,
  onFinal,
  onComplete,
}: UseBrowserDictationOptions = {}): UseBrowserDictationReturn {
  const supported = useStore(never, isSupported, isNotOnServer);
  const [answers, setAnswers] = useState<Answers>(idle);
  const [dictation] = useState(() => createDictation(setAnswers));
  const interim = useStableCallback(onInterim);
  const final = useStableCallback(onFinal);
  const complete = useStableCallback(onComplete);

  useEffect(() => {
    dictation.set({ lang, onInterim: interim, onFinal: final, onComplete: complete });
  }, [dictation, lang, interim, final, complete]);

  useEffect(() => dictation.mount(), [dictation]);

  const { start, stop, cancel } = dictation;
  return { ...answers, supported, stream: null, pausedAt: null, start, stop, cancel };
}
