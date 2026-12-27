"use client";

import { useEffect, useRef, useState } from "react";
import { usePageVisible } from "./use-page-visible.js";
import { useReducedMotion } from "./use-reduced-motion.js";

export interface UseSmoothTextOptions {
  /** Whether more is to come. A text that isn't streaming is drawn whole. Default `false`. */
  streaming?: boolean | undefined;
  /** `false` hands the text straight through. Default `true`. */
  smooth?: boolean | undefined;
  /** How long a piece may be held back after it has come, in milliseconds. Default `250`. */
  lag?: number | undefined;
}

export interface UseSmoothTextReturn {
  /** How much of the text to draw now. */
  text: string;
  /** Whether all of it is drawn and no more is to come. */
  done: boolean;
}

/** What was drawn, and for which props. */
interface Drawn {
  text: string;
  full: string;
  streaming: boolean;
}

/** Up to where the text has to be drawn by when. */
interface Due {
  end: number;
  at: number;
}

/** Longer than any character people use: a family with its skin tones has 25 units. */
const LONGEST = 64;

/** For Firefox before 125: marks, skin tones, flags and what is joined to an emoji. */
const character =
  /\r\n|\p{RI}{2}|\P{M}[\p{M}\p{Emoji_Modifier}]*(?:\u200d\P{M}[\p{M}\p{Emoji_Modifier}]*)*|\p{M}+/gu;

let segmenter: Intl.Segmenter | undefined;

function charactersOf(text: string): string[] {
  if (typeof Intl.Segmenter !== "function") return text.match(character) ?? [];
  segmenter ??= new Intl.Segmenter();
  return Array.from(segmenter.segment(text), ({ segment }) => segment);
}

/** The last end of a character that isn't behind `to`, or `from`, where the last cut was. */
function cutBefore(text: string, from: number, to: number): number {
  // From a little earlier on: what has come since may go on with the last character drawn.
  let at = Math.max(0, from - LONGEST);
  let cut = from;
  for (const one of charactersOf(text.slice(at, to + LONGEST))) {
    at += one.length;
    if (at > to) break;
    if (at > from) cut = at;
  }
  return cut;
}

/**
 * Lets a text that arrives in lumps appear at an even pace. Give it the whole text so far, and draw
 * what it returns. No piece waits longer than `lag`, and the more there is waiting, the faster it goes.
 *
 * What is there on the first render is drawn whole, so a history doesn't type itself. So is a text
 * that doesn't begin with what is drawn, such as an edited one, and any text in a hidden tab and with
 * reduced motion.
 */
export function useSmoothText(
  full: string,
  { streaming = false, smooth = true, lag = 250 }: UseSmoothTextOptions = {},
): UseSmoothTextReturn {
  const still = useReducedMotion();
  const visible = usePageVisible();
  const paced = smooth && !still && visible;

  const [last, setDrawn] = useState<Drawn>({ text: full, full, streaming });
  let drawn = last;
  if (last.full !== full || last.streaming !== streaming || (!paced && last.text !== full)) {
    // The last piece often comes together with the end, so a text may still grow in that render.
    const goesOn = paced && (streaming || last.streaming) && full.startsWith(last.text);
    drawn = { text: goesOn ? last.text : full, full, streaming };
    // While rendering, so that an old text is never painted beside a new one.
    setDrawn(drawn);
  }
  const { text } = drawn;

  /** Where the frames are: `at` is between two characters most of the time. */
  const pace = useRef({ ...drawn, at: text.length, due: [] as Due[] });

  useEffect(() => {
    const now = pace.current;
    // On a slow page a frame may already have gone further than what is drawn now. That is no new text, and starting
    // anew each time would hold the last words back for as long as it is slow.
    const isBehind = full.startsWith(now.text) && now.text.startsWith(text);
    if (now.text !== text && !isBehind) {
      now.text = text;
      now.at = text.length;
      now.due = [];
    }
    if (now.full !== full || now.due.length === 0) {
      now.due.push({ end: full.length, at: performance.now() + (lag > 0 ? lag : 0) });
    }
    now.full = full;
    now.streaming = streaming;
  }, [text, full, streaming, lag]);

  const waiting = text.length < full.length;
  useEffect(() => {
    if (!waiting) return;
    let before = performance.now();
    const step = () => {
      frame = requestAnimationFrame(step);
      const now = pace.current;
      const time = performance.now();
      now.due = now.due.filter(({ end }) => end > now.at);
      // The slowest pace that brings every piece in time.
      let next = now.at;
      for (const { end, at } of now.due) {
        const share = time < at ? (time - before) / (at - before) : 1;
        next = Math.max(next, now.at + (Math.min(end, now.full.length) - now.at) * share);
      }
      now.at = next;
      before = time;

      const { length } = now.full;
      // Half an emoji at the very end, whose other half is still to come, would be a question mark.
      const isHalf = now.streaming && /[\ud800-\udbff]$/.test(now.full);
      const cut =
        next < length ? cutBefore(now.full, now.text.length, next) : length - (isHalf ? 1 : 0);
      if (cut <= now.text.length) return;
      const text = now.full.slice(0, cut);
      now.text = text;
      setDrawn((drawn) =>
        text.length > drawn.text.length && drawn.full.startsWith(text) ? { ...drawn, text } : drawn,
      );
    };
    let frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [waiting]);

  return { text, done: !streaming && !waiting };
}
