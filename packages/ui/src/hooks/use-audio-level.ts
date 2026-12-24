"use client";

import { type RefObject, useEffect, useState } from "react";

/** What can be measured: a microphone's or a call's stream, or a player in the page by its ref. */
export type AudioLevelSource = MediaStream | RefObject<HTMLMediaElement | null>;

export interface UseAudioLevelOptions {
  /**
   * Into how many bands to cut the sound for `bands()`, from the low ones to the high ones, spread as
   * the ear hears them. At most 128. Default `1`: the whole.
   */
  bands?: number | undefined;
  /** Whether to measure. While it is `false` the level is 0. Default `true`. */
  active?: boolean | undefined;
}

type Listener = (level: number, bands: readonly number[]) => void;

export interface AudioLevel {
  /** How loud it is now, from 0 to 1. */
  get: () => number;
  /** How loud each band is now, from 0 to 1. A new array for each reading. */
  bands: () => readonly number[];
  /**
   * Calls `listener` with both, at once and then on every frame while there is sound to measure,
   * without rendering. Returns the function that ends it.
   */
  subscribe: (listener: Listener) => () => void;
}

/** Below the first it is as good as silent, at the second as loud as speech gets, in decibels. */
const WHOLE = [-50, -10] as const;
/** A band holds only part of the sound. */
const PART = [-65, -20] as const;
/** Where voices and most of music are, in hertz. */
const LOW = 80;
const HIGH = 8000;
/** How fast the level follows, in seconds: up at once, so that a word shows, and down in peace. */
const RISE = 0.03;
const FALL = 0.2;

/** One for the page: a browser gives out only a few. */
let context: AudioContext | undefined;
/** The players that sound through it. A player can be connected once in its life, to one context. */
const players = new WeakMap<HTMLMediaElement, AudioNode>();
let hasPlayers = false;
/** Those who measure now. Each is called when the context may have begun to run. */
const users = new Set<() => void>();

function tellUsers() {
  for (const user of [...users]) user();
}

/** Starts the sound, or tries to: a browser lets a page do so only after a press. */
function wake() {
  // Made earlier, Chrome complains in the console.
  if (navigator.userActivation?.hasBeenActive === false) return;
  if (!context && typeof AudioContext !== "undefined") {
    try {
      context = new AudioContext();
    } catch {
      return;
    }
    context.onstatechange = tellUsers;
    tellUsers();
  }
  if (context && context.state !== "running") context.resume().catch(() => {});
}

const presses = ["pointerup", "keydown", "click"] as const;

function join(user: () => void) {
  if (users.size === 0) {
    for (const type of presses) document.addEventListener(type, wake, true);
  }
  users.add(user);
  wake();
}

function leave(user: () => void) {
  users.delete(user);
  if (users.size > 0) return;
  for (const type of presses) document.removeEventListener(type, wake, true);
  // A player that sounds through it would fall silent for good.
  if (hasPlayers || !context) return;
  context.onstatechange = null;
  context.close().catch(() => {});
  context = undefined;
}

/**
 * Whether the page may hear what a player plays. If it may not, connecting it would silence it: the
 * browser hands over nothing, and people hear nothing either.
 */
function mayHear(player: HTMLMediaElement): boolean {
  // What a page puts together itself, such as a MediaSource, has no address and is its own.
  if (player.crossOrigin !== null || player.srcObject) return true;
  // The browser reads the address a moment after it is set, and "playing" asks again.
  if (!player.currentSrc) return false;
  try {
    const { protocol, origin } = new URL(player.currentSrc, document.baseURI);
    return protocol === "data:" || origin === location.origin;
  } catch {
    return false;
  }
}

/** The start of the graph for a source, or nothing while there is none to be had. */
function nodeOf(from: MediaStream | HTMLMediaElement, audio: AudioContext): AudioNode | undefined {
  try {
    if ("getTracks" in from) return audio.createMediaStreamSource(from);
    // What a player shows of a call is measured beside it, and the player left alone.
    if (from.srcObject instanceof MediaStream) return audio.createMediaStreamSource(from.srcObject);
    const known = players.get(from);
    if (known || !mayHear(from)) return known;
    const node = audio.createMediaElementSource(from);
    // From now on it is heard only by way of the context.
    node.connect(audio.destination);
    players.set(from, node);
    hasPlayers = true;
    from.addEventListener("play", wake);
    return node;
  } catch {
    // A stream without sound, or a player that the app has connected to a graph of its own.
    return undefined;
  }
}

const scale = (power: number, [silent, loud]: readonly [number, number]) =>
  Math.min(1, Math.max(0, (10 * Math.log10(power) - silent) / (loud - silent))) || 0;

const countOf = (bands: number) => Math.min(128, Math.max(1, Math.floor(bands) || 1));

function createMeter(first: number) {
  const listeners = new Set<Listener>();
  let count = countOf(first);
  let level = 0;
  let bands: readonly number[] = Array(count).fill(0);
  let analyser: AnalyserNode | undefined;
  let samples = new Float32Array(0);
  let powers = new Float32Array(0);
  let readAt = 0;
  let frame = 0;

  /** The loudness of the parts, from the lowest to the highest. */
  const measureBands = (heard: AnalyserNode): number[] => {
    heard.getFloatFrequencyData(powers);
    const width = heard.context.sampleRate / heard.fftSize;
    const edge = (i: number) => (LOW * (HIGH / LOW) ** (i / count)) / width;
    return Array.from({ length: count }, (_, i) => {
      const from = Math.floor(edge(i));
      const to = Math.max(from + 1, Math.floor(edge(i + 1)));
      let power = 0;
      for (let bin = from; bin < to; bin++) power += 10 ** ((powers[bin] ?? -Infinity) / 10);
      return scale(power, PART);
    });
  };

  /** Reads anew, unless it has just done so: several may ask within one frame. */
  const read = () => {
    const now = performance.now();
    const passed = (now - readAt) / 1000;
    if (passed < 0.004) return;
    readAt = now;
    const follow = (from: number, to: number) => {
      const next = from + (to - from) * (1 - Math.exp(-passed / (to > from ? RISE : FALL)));
      return next < 0.001 ? 0 : next;
    };
    let heard = 0;
    if (analyser) {
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) sum += sample * sample;
      heard = scale(sum / samples.length, WHOLE);
    }
    const parts = analyser && count > 1 ? measureBands(analyser) : [];
    level = follow(level, heard);
    bands =
      count > 1
        ? Array.from({ length: count }, (_, i) => follow(bands[i] ?? 0, parts[i] ?? 0))
        : [level];
  };

  const tell = () => {
    for (const listener of [...listeners]) listener(level, bands);
  };

  const run = () => {
    if (frame || listeners.size === 0) return;
    const tick = () => {
      frame = 0;
      read();
      // Without a source it goes on until everything has come down to 0, and says so.
      if (analyser || level > 0 || bands.some((band) => band > 0)) run();
      tell();
    };
    frame = requestAnimationFrame(tick);
  };

  const rest = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const audioLevel: AudioLevel = {
    get() {
      read();
      return level;
    },
    bands() {
      read();
      return bands;
    },
    subscribe(listener) {
      // Its own function each time, so that one listener given twice is called twice, and ends twice.
      const call: Listener = (...figures) => listener(...figures);
      listeners.add(call);
      call(level, bands);
      run();
      return () => {
        listeners.delete(call);
        if (listeners.size === 0) rest();
      };
    },
  };

  return {
    audioLevel,
    setBands(next: number) {
      if (countOf(next) === count) return;
      count = countOf(next);
      bands = Array.from({ length: count }, (_, i) => (count > 1 ? (bands[i] ?? 0) : level));
    },
    /** Measures a source from here on, until the function it returns is called. */
    listen(from: MediaStream | HTMLMediaElement) {
      const stream = "getTracks" in from ? from : undefined;
      const player = "getTracks" in from ? undefined : from;
      let node: AudioNode | undefined;

      const disconnect = () => {
        if (analyser) node?.disconnect(analyser);
        analyser = undefined;
        node = undefined;
      };
      /** Connects or disconnects, whichever is due. */
      const update = () => {
        const sounds = stream
          ? stream.getAudioTracks().some((track) => track.readyState === "live")
          : player?.paused === false;
        if (!sounds || context?.state !== "running") return disconnect();
        if (node) return;
        node = nodeOf(from, context);
        if (!node) return;
        analyser = context.createAnalyser();
        // About 23 Hz to a step and 43 ms to a look on any device: some give 8,000 samples a second for a
        // call, others 192,000, where the usual 2048 can't tell one low band from the next.
        analyser.fftSize =
          2 ** Math.min(15, Math.max(8, Math.round(Math.log2(context.sampleRate / 24))));
        // It is evened out here, by the clock: its own way depends on how often it is asked.
        analyser.smoothingTimeConstant = 0;
        samples = new Float32Array(analyser.fftSize);
        powers = new Float32Array(analyser.frequencyBinCount);
        node.connect(analyser);
        run();
      };
      /** Another file or another track: what was connected belongs to the last one. */
      const renew = () => {
        disconnect();
        watch();
        update();
      };

      let tracks: MediaStreamTrack[] = [];
      const watch = () => {
        for (const track of tracks) track.removeEventListener("ended", renew);
        tracks = stream?.getAudioTracks() ?? [];
        for (const track of tracks) track.addEventListener("ended", renew);
      };
      const events = stream
        ? ["addtrack", "removetrack"]
        : ["playing", "pause", "ended", "emptied"];
      for (const type of events) from.addEventListener(type, renew);
      watch();
      join(update);
      update();

      return () => {
        for (const type of events) from.removeEventListener(type, renew);
        for (const track of tracks) track.removeEventListener("ended", renew);
        disconnect();
        leave(update);
      };
    },
    rest,
  };
}

/**
 * Measures how loud a microphone or a player is, for a drawing of a voice. It never renders: the object
 * it returns is the same one always, and you ask it, or let it call you on every frame. It never asks
 * for the microphone and never stops a stream. 0 without a source, without sound, on a server, until
 * somebody has pressed something on the page, and for a player whose file comes from another site
 * without its permission.
 */
export function useAudioLevel(
  source: AudioLevelSource | null | undefined,
  { bands = 1, active = true }: UseAudioLevelOptions = {},
): AudioLevel {
  const [meter] = useState(() => createMeter(bands));
  const [held] = useState<{ from?: unknown; end?: (() => void) | undefined }>(() => ({}));

  // No dependencies on purpose: only a look after every render finds a player that came later.
  useEffect(() => {
    meter.setBands(bands);
    const from = (active && (source && "current" in source ? source.current : source)) || undefined;
    if (held.from === from) return;
    held.end?.();
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    held.from = from;
    held.end = from && meter.listen(from);
  });

  useEffect(
    () => () => {
      held.end?.();
      held.from = undefined;
      held.end = undefined;
      meter.rest();
    },
    [held, meter],
  );

  return meter.audioLevel;
}
