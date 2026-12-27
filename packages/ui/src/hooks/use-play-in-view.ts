"use client";

import { type RefObject, useEffect, useState } from "react";
import { useAttach } from "./use-attach.js";
import { useInView } from "./use-in-view.js";
import { useMotionScope } from "./use-motion-scope.js";
import { usePageVisible } from "./use-page-visible.js";
import { useReducedMotion } from "./use-reduced-motion.js";

export interface UsePlayInViewOptions {
  /** How much of the video must be seen before it plays, from 0 to 1. Default `0.5`. */
  amount?: number | undefined;
  /** `false` leaves the video alone, as it is. Default `true`. */
  enabled?: boolean | undefined;
  /** Goes back to the start when it leaves the view, though not when only the page is hidden. Default `false`. */
  rewind?: boolean | undefined;
}

export interface UsePlayInViewReturn {
  /** Whether the video is playing. */
  playing: boolean;
  /**
   * Why it doesn't play by itself: `"person"` when somebody paused it, `"motion"` with reduced motion
   * or in a `MotionScope` that is paused, `"data"` when the browser saves data, `"blocked"` when it
   * refused. `null` while it plays, and while it only waits to be seen.
   */
  resting: "motion" | "data" | "blocked" | "person" | null;
  /** Plays it whatever holds it back, for a button. */
  play: () => void;
  /** Pauses it until somebody plays it again, for the same button. */
  pause: () => void;
}

interface Conditions {
  enabled: boolean;
  inView: boolean;
  /** Whether the page is shown. */
  visible: boolean;
  /** Reduced motion, or a scope that is paused. */
  still: boolean;
  rewind: boolean;
}

interface State {
  playing: boolean;
  /** What somebody chose last, with a button of the page or of the browser. */
  choice: "play" | "pause" | null;
  blocked: boolean;
  savesData: boolean;
}

const nothing: State = { playing: false, choice: null, blocked: false, savesData: false };

/** The film comes back to its place on the page. */
const BACK = ["leavepictureinpicture", "webkitendfullscreen"];
const EVENTS = ["play", "pause", "ended", "emptied", ...BACK];

/** Whether it plays away from its place on the page: in a small window, or in an iPhone's full screen. */
const isAway = (video: HTMLVideoElement & { webkitDisplayingFullscreen?: boolean }) =>
  video.ownerDocument.pictureInPictureElement === video || video.webkitDisplayingFullscreen;

/** Plays and pauses one video, and knows our own doing from that of people. */
function createPlayer(onChange: (state: State) => void) {
  let video: HTMLVideoElement | null = null;
  let now: Conditions = {
    enabled: false,
    inView: false,
    visible: false,
    still: false,
    rewind: false,
  };
  let state = nothing;
  /** Whether it plays as far as we had a hand in it. An event that says otherwise is a person's. */
  let known = false;

  function set(change: Partial<State>) {
    const playing = video !== null && !video.paused && !video.ended;
    const next = { ...state, playing, ...change };
    if ((Object.keys(next) as Array<keyof State>).every((key) => next[key] === state[key])) return;
    state = next;
    onChange(next);
  }

  function start() {
    const target = video;
    if (!target) return;
    known = true;
    target.play()?.catch((error: unknown) => {
      // An AbortError says only that a pause came first.
      if (target !== video || (error as Partial<Error> | null)?.name === "AbortError") return;
      known = !target.paused;
      set({ choice: null, blocked: true });
    });
  }

  function stop() {
    known = false;
    video?.pause();
  }

  /** Has it play, or not, as things stand. */
  function settle() {
    if (!video || !now.enabled) return;
    // Its start would look like a person's, and comes also where nothing is to move.
    video.autoplay = false;
    const { choice, blocked, savesData } = state;
    const may = choice ? choice === "play" : !(now.still || blocked || savesData);
    if (now.inView && now.visible && may) {
      if (video.paused) start();
    } else if (!video.paused && !isAway(video)) {
      stop();
    }
    if (now.rewind && !now.inView && video.paused && video.currentTime) video.currentTime = 0;
  }

  function onEvent({ type }: Event) {
    if (!video) return;
    if (type === "emptied") {
      // Another film in the same element. The browser has stopped, and says no more of it.
      known = false;
      set({ choice: null, blocked: false });
      settle();
      return;
    }
    // Asked of the video and not of the event, which comes later: by then we may have done the opposite.
    const plays = !video.paused;
    // The end is no person's pause, nor is that of a phone which puts the page away.
    if (plays !== known && !video.ended && video.isConnected && !document.hidden) {
      state = { ...state, choice: plays ? "play" : "pause", blocked: false };
      onChange(state);
    }
    known = plays;
    set({});
    if (BACK.includes(type)) settle();
  }

  return {
    attach(element: HTMLVideoElement) {
      video = element;
      known = !element.paused;
      const { connection } = navigator as { connection?: { saveData?: boolean } };
      set({ ...nothing, playing: known, savesData: connection?.saveData === true });
      for (const type of EVENTS) element.addEventListener(type, onEvent);
      settle();
      return () => {
        for (const type of EVENTS) element.removeEventListener(type, onEvent);
        if (now.enabled) stop();
        video = null;
        set(nothing);
      };
    },
    update(next: Conditions) {
      // Motion that is switched off goes for a film that somebody has started, too.
      const stills = next.still && !now.still && state.choice === "play";
      const changed = (Object.keys(next) as Array<keyof Conditions>).some(
        (key) => next[key] !== now[key],
      );
      now = next;
      if (stills) set({ choice: null });
      if (changed) settle();
    },
    play() {
      set({ choice: "play", blocked: false });
      // Also with too little of it in view: somebody has asked for it.
      start();
    },
    pause() {
      set({ choice: "pause" });
      stop();
    },
  };
}

/**
 * Plays a silent video while it is in view and pauses it when it isn't, or when the page is hidden.
 *
 * People have the last word: a video that somebody has paused, with your button or the browser's own
 * controls, stays paused until they play it again. It doesn't begin by itself with reduced motion, in a
 * `MotionScope` that is paused, or when the browser saves data.
 */
export function usePlayInView(
  ref: RefObject<HTMLVideoElement | null>,
  { amount = 0.5, enabled = true, rewind = false }: UsePlayInViewOptions = {},
): UsePlayInViewReturn {
  const [state, setState] = useState(nothing);
  const [player] = useState(() => createPlayer(setState));
  const inView = useInView(ref, { amount });
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const scope = useMotionScope();
  const still = reduced || (scope?.paused ?? false);

  useEffect(() => {
    player.update({ enabled, inView, visible, still, rewind });
  }, [player, enabled, inView, visible, still, rewind]);
  useAttach(ref, player.attach);

  const { playing, choice, blocked, savesData } = state;
  let resting: UsePlayInViewReturn["resting"] = null;
  if (enabled && !playing && choice !== "play") {
    if (choice === "pause") resting = "person";
    else if (still) resting = "motion";
    else if (savesData) resting = "data";
    else if (blocked) resting = "blocked";
  }
  return { playing, resting, play: player.play, pause: player.pause };
}
