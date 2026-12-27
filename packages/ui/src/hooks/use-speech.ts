"use client";

import { useEffect, useInsertionEffect, useState } from "react";
import { useStore } from "../lib/use-store.js";

/** `"unavailable"` in a browser that can't speak. `"idle"` on a server. */
export type SpeechStatus = "idle" | "speaking" | "paused" | "unavailable" | "failed";

export interface UseSpeechOptions {
  /** The language of the text, such as `"en-GB"`. Default: that of the page. */
  lang?: string | undefined;
  /** The `voiceURI` of a voice, as `VoicePicker` gives it. Default: the browser's own for `lang`. */
  voice?: string | undefined;
  /** How fast, from 0.1 to 10. Default `1`. */
  rate?: number | undefined;
  /** Called when all has been said, and not after `stop` or a failure. */
  onEnd?: (() => void) | undefined;
}

export interface UseSpeechReturn {
  status: SpeechStatus;
  /** Where the word that is spoken stands in the text. `null` with a voice that doesn't tell. */
  word: { start: number; end: number } | null;
  /** Reads a text aloud, and ends what is spoken now. Call it in a press. */
  speak: (text: string) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

type Answer = Pick<UseSpeechReturn, "status" | "word">;
const idle: Answer = { status: "idle", word: null };
const unavailable: Answer = { status: "unavailable", word: null };

/** Chrome falls silent after some 15 seconds of one text, so a long one is spoken in pieces. */
const LONGEST = 200;
/** As long to say in Chinese, Japanese and Korean, where a sign is a syllable or a word. */
const LONGEST_IN_SIGNS = 60;
const SIGNS = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const SENTENCE_ENDS = /[.!?\u2026]["'\u201d\u2019)]*\s+|[\u3002\uff01\uff1f]|\n/g;
/** How long a voice may take to begin, one from the network too. On a device without any nothing ever happens. */
const PATIENCE = 10_000;

function cut(text: string, rate: number) {
  const slowness = Math.min(1, Math.max(0.1, rate));
  const longest = Math.floor((SIGNS.test(text) ? LONGEST_IN_SIGNS : LONGEST) * slowness);
  const pieces: { text: string; start: number }[] = [];
  let start = 0;
  while (start < text.length) {
    let piece = text.slice(start, start + longest);
    if (piece.length < text.length - start) {
      // After a sentence, or between two words.
      const end = [...piece.matchAll(SENTENCE_ENDS)].at(-1) ?? [...piece.matchAll(/\s+/g)].at(-1);
      if (end) piece = piece.slice(0, end.index + end[0].length);
    }
    if (piece.trim()) pieces.push({ text: piece, start });
    start += piece.length;
  }
  return pieces;
}

/**
 * What the browser speaks now. All pieces of a page share one voice. It is held here as well because
 * Chrome forgets one that nobody holds, and never says that it has ended.
 */
let spoken: SpeechSynthesisUtterance | undefined;

/** Ends what is spoken, also what is paused: a browser that stays paused says nothing more. */
function silence() {
  window.speechSynthesis.cancel();
  window.speechSynthesis.resume();
}

/** The speaking of one component, which React only reads. */
function createSpeech() {
  let options: UseSpeechOptions = {};
  let answer = idle;
  let isHere = false;
  let pieces: ReturnType<typeof cut> = [];
  let at = 0;
  let own: SpeechSynthesisUtterance | undefined;
  /** Android ends what is paused. */
  let isBroken = false;
  let patience: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  const say = (status: SpeechStatus, word: Answer["word"] = null) => {
    answer = status === "idle" ? idle : { status, word };
    for (const listener of [...listeners]) listener();
  };

  /** Ours has ended. The browser may speak for somebody else by now, so it is left alone. */
  const end = (status: SpeechStatus) => {
    if (own === spoken) spoken = undefined;
    own = undefined;
    clearTimeout(patience);
    if (status !== answer.status) say(status);
  };

  const stop = (status: SpeechStatus) => {
    const isOurs = own !== undefined && own === spoken;
    end(status);
    if (isOurs) silence();
  };

  const next = () => {
    const piece = pieces[at];
    if (!piece) {
      end("idle");
      options.onEnd?.();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(piece.text);
    const { speechSynthesis } = window;
    const voice = speechSynthesis.getVoices().find((one) => one.voiceURI === options.voice);
    if (voice) utterance.voice = voice;
    // Android goes by the language and not by the voice.
    utterance.lang = voice?.lang ?? options.lang ?? document.documentElement.lang;
    utterance.rate = options.rate ?? 1;
    // What an older one says isn't heard any more.
    function heard<E>(act: (event: E) => void) {
      return (event: E) => {
        if (own === utterance) act(event);
      };
    }
    utterance.onboundary = heard(({ name, charIndex, charLength }: SpeechSynthesisEvent) => {
      if (name !== "word") return;
      const rest = piece.text.slice(charIndex);
      const length = charLength || rest.search(/\s|$/);
      const start = piece.start + charIndex;
      say(answer.status, { start, end: start + length });
    });
    utterance.onstart = heard(() => clearTimeout(patience));
    utterance.onend = heard(() => {
      // Somebody else speaks now. Chrome calls that an error, Firefox an end like any other.
      if (spoken !== utterance || speechSynthesis.pending) {
        end("idle");
      } else if (answer.status === "paused") {
        isBroken = true;
      } else {
        at += 1;
        next();
      }
    });
    utterance.onerror = heard(({ error }: SpeechSynthesisErrorEvent) => {
      const isEnded = error === "canceled" || error === "interrupted";
      if (isEnded && answer.status === "paused" && spoken === utterance) isBroken = true;
      else end(isEnded ? "idle" : "failed");
    });
    own = utterance;
    spoken = utterance;
    isBroken = false;
    clearTimeout(patience);
    patience = setTimeout(() => stop("failed"), PATIENCE);
    speechSynthesis.speak(utterance);
  };

  return {
    read: () => ("speechSynthesis" in window ? answer : unavailable),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    use(nextOptions: UseSpeechOptions) {
      options = nextOptions;
    },
    arrive() {
      isHere = true;
      // Chrome begins to look for the voices at the first question, and has none until then.
      window.speechSynthesis?.getVoices();
      const leave = () => stop("idle");
      // Chrome goes on speaking when somebody has left the page.
      window.addEventListener("pagehide", leave);
      return () => {
        isHere = false;
        window.removeEventListener("pagehide", leave);
        leave();
      };
    },
    actions: {
      speak(text: string) {
        if (!isHere || !("speechSynthesis" in window)) return;
        if (!text.trim()) return stop("idle");
        own = undefined;
        spoken = undefined;
        silence();
        pieces = cut(text, options.rate ?? 1);
        at = 0;
        say("speaking");
        next();
      },
      pause() {
        if (answer.status !== "speaking" || own !== spoken) return;
        clearTimeout(patience);
        say("paused", answer.word);
        window.speechSynthesis.pause();
      },
      resume() {
        if (answer.status !== "paused") return;
        say("speaking", answer.word);
        if (!isBroken && window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
          return;
        }
        own = undefined;
        silence();
        next();
      },
      stop: () => stop("idle"),
    },
  };
}

/**
 * Reads a text aloud with a voice of the device, and tells which word is spoken. It speaks only when
 * it is told to, and falls silent with the component and the page.
 */
export function useSpeech(options: UseSpeechOptions = {}): UseSpeechReturn {
  const [speech] = useState(createSpeech);
  const answer = useStore(speech.subscribe, speech.read, () => idle);
  useInsertionEffect(() => speech.use(options));
  useEffect(() => speech.arrive(), [speech]);
  return { ...answer, ...speech.actions };
}
