"use client";

import { useEffect, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseSoundOptions {
  /** How loud, from 0 to 1. Default `0.5`. */
  volume?: number | undefined;
  /** For a setting that people control. Off, nothing is loaded and nothing sounds. Default `true`. */
  enabled?: boolean | undefined;
  /** Lets a second one start while the first still sounds. Default `false`: the first is cut off. */
  overlap?: boolean | undefined;
  /** The least time between two starts of the same sound on the page, in ms. Default `100`. */
  gap?: number | undefined;
}

export interface UseSoundReturn {
  /** Plays it, and says whether it could be heard. */
  play: () => Promise<boolean>;
  /** Ends what sounds, and what is about to. */
  stop: () => void;
}

// The package has no Node types. Every bundler writes the value in.
declare const process: { env: { NODE_ENV?: string } };

/** A sound that would come later than this after its event, in ms, is dropped. */
const LATE = 1000;
/** What still sounds so long, in seconds, may end by itself when its component goes. */
const SHORT = 1;
/** Browsers count these as a press. A touch that turns into scrolling is none, so not touchstart. */
const presses = ["pointerdown", "pointerup", "touchend", "keydown", "click"];

/** One for the page: phones allow only a few. */
let context: AudioContext | undefined;
/** Whether somebody has pressed something while we listened, for browsers that don't say it themselves. */
let pressed = false;
let listeners = 0;
const files = new Map<string, Promise<AudioBuffer | null>>();
const lastStarts = new Map<string, number>();
const warned = new Set<string>();

/** Makes the audio context, or wakes the one that a phone has put to sleep. */
function wake(): AudioContext | undefined {
  // Made earlier, it would be silent, and the browser would complain.
  if (!(navigator.userActivation?.hasBeenActive ?? pressed)) return undefined;
  if (typeof AudioContext === "undefined") return undefined;
  context ??= new AudioContext();
  if (context.state !== "running") context.resume().catch(() => {});
  return context;
}

function onPress({ isTrusted }: Event): void {
  // A click that a script makes allows nothing.
  if (!isTrusted) return;
  pressed = true;
  wake();
}

function listen(): () => void {
  listeners += 1;
  if (listeners === 1) {
    for (const type of presses) {
      document.addEventListener(type, onPress, { capture: true, passive: true });
    }
  }
  return () => {
    listeners -= 1;
    if (listeners > 0) return;
    for (const type of presses) document.removeEventListener(type, onPress, { capture: true });
  };
}

async function readFile(address: string): Promise<AudioBuffer> {
  const response = await fetch(address);
  if (!response.ok) throw new Error(`the server answered ${response.status}`);
  const data = await response.arrayBuffer();
  // One that never sounds, as it may be asked for before the first press.
  return new OfflineAudioContext(1, 1, 44_100).decodeAudioData(data);
}

/** The first of the addresses that can be read, loaded once for the whole page. */
async function load(addresses: readonly string[]): Promise<AudioBuffer | null> {
  for (const address of addresses) {
    let file = files.get(address);
    if (!file) {
      file = readFile(address).catch((error: unknown) => {
        // Not for ever: the connection may come back.
        files.delete(address);
        if (process.env.NODE_ENV !== "production" && !warned.has(address)) {
          warned.add(address);
          console.warn(
            `Glowyx UI: useSound can't play ${address.slice(0, 200)} (${error instanceof Error ? error.message : error}). A file from another site needs its permission to be read (CORS).`,
          );
        }
        return null;
      });
      files.set(address, file);
    }
    const buffer = await file;
    if (buffer) return buffer;
  }
  return null;
}

/** Whether the context sounds, soon enough. One that may not never answers. */
async function isAwake(audio: AudioContext, until: number): Promise<boolean> {
  if (audio.state !== "running") {
    await Promise.race([
      audio.resume().catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, Math.max(0, until - performance.now()))),
    ]);
  }
  // Asked anew, since it changes by itself.
  return (audio.state as AudioContextState) === "running";
}

interface Settings {
  key: string;
  volume: number;
  enabled: boolean;
  overlap: boolean;
  gap: number;
}

interface Voice {
  gain: GainNode;
  /** On the context's clock, in seconds. */
  endsAt: number;
  end: () => void;
}

const addressesOf = (key: string) => key.split("\n").filter(Boolean);
const loudness = (volume: number) => Math.min(1, Math.max(0, volume || 0));

function createPlayer(read: () => Settings) {
  const voices = new Set<Voice>();
  /** Another number after every stop, so that a sound on its way knows it isn't wanted. */
  let turn = 0;
  let gone = false;

  const cut = () => {
    for (const voice of [...voices]) voice.end();
  };

  const controls: UseSoundReturn = {
    async play() {
      const { key, enabled, volume, gap } = read();
      if (gone || !enabled || loudness(volume) === 0) return false;
      const audio = wake();
      if (!audio) return false;

      const now = performance.now();
      const before = lastStarts.get(key);
      if (before !== undefined && now - before < gap) return false;
      // Taken at once, or twenty calls in a row would all find it free.
      lastStarts.set(key, now);
      const mine = turn;
      const giveUp = () => {
        if (lastStarts.get(key) !== now) return;
        if (before === undefined) lastStarts.delete(key);
        else lastStarts.set(key, before);
      };

      const [buffer, awake] = await Promise.all([
        load(addressesOf(key)),
        isAwake(audio, now + LATE),
      ]);
      const late = performance.now() - now > LATE;
      const latest = read();
      const unwanted =
        mine !== turn || !latest.enabled || (gone && (buffer?.duration ?? 0) > SHORT);
      if (!buffer || !awake || late || unwanted) {
        giveUp();
        return false;
      }

      if (!latest.overlap) cut();
      const source = audio.createBufferSource();
      source.buffer = buffer;
      const gain = audio.createGain();
      gain.gain.value = loudness(latest.volume);
      source.connect(gain).connect(audio.destination);
      const voice: Voice = {
        gain,
        endsAt: audio.currentTime + buffer.duration,
        end() {
          voices.delete(voice);
          // Down within a few hundredths of a second: a wave cut in two clicks.
          gain.gain.setTargetAtTime(0, audio.currentTime, 0.01);
          source.stop(audio.currentTime + 0.05);
        },
      };
      voices.add(voice);
      source.onended = () => {
        voices.delete(voice);
        gain.disconnect();
      };
      source.start();
      return true;
    },
    stop() {
      turn += 1;
      cut();
    },
  };

  return {
    /** The same object and functions in every render. */
    controls,
    setVolume(volume: number) {
      for (const { gain } of voices) gain.gain.value = loudness(volume);
    },
    /** While the component is on the page. */
    attach(): () => void {
      gone = false;
      return () => {
        gone = true;
        for (const voice of [...voices]) {
          if (voice.endsAt - (context?.currentTime ?? 0) > SHORT) voice.end();
        }
      };
    },
  };
}

/** When the page has nothing better to do. */
function whenIdle(run: () => void): () => void {
  if (typeof requestIdleCallback === "undefined") {
    const timer = setTimeout(run, 200);
    return () => clearTimeout(timer);
  }
  const id = requestIdleCallback(run, { timeout: 2000 });
  return () => cancelIdleCallback(id);
}

/**
 * Plays a short sound for an event: a message that comes in, a timer that ends. `src` is the address
 * of the file, or several forms of the same one, of which the first that can be read is taken.
 *
 * Browsers keep a page silent until somebody has pressed something. A `play()` before that gives
 * `false` and is dropped, so a sound is never the only sign.
 */
export function useSound(
  src: string | readonly string[],
  { volume = 0.5, enabled = true, overlap = false, gap = 100 }: UseSoundOptions = {},
): UseSoundReturn {
  // As one text, since a list is often written inline and new in every render.
  const key = typeof src === "string" ? src : src.join("\n");
  const read = useStableCallback((): Settings => ({ key, volume, enabled, overlap, gap }));
  const [player] = useState(() => createPlayer(read));

  useEffect(() => player.attach(), [player]);

  useEffect(() => {
    if (enabled) return listen();
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !key) return;
    return whenIdle(() => void load(addressesOf(key)));
  }, [enabled, key]);

  useEffect(() => {
    if (!enabled) player.controls.stop();
  }, [player, enabled]);

  useEffect(() => player.setVolume(volume), [player, volume]);

  return player.controls;
}
