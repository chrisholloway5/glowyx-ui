"use client";

import { useEffect, useState } from "react";

/** What plays, for the lock screen. */
export interface MediaSessionTrack {
  title: string;
  artist?: string | undefined;
  album?: string | undefined;
  /** Its picture, in one or more sizes. */
  artwork?:
    | readonly { src: string; sizes?: string | undefined; type?: string | undefined }[]
    | undefined;
}

export interface UseMediaSessionOptions {
  /** `null` while there is nothing to play. */
  track: MediaSessionTrack | null;
  /** Whether it plays now. */
  playing: boolean;
  /** Where it is, in seconds. Default `0`. */
  position?: number | undefined;
  /** How long it is, in seconds. Leave it out for a live stream. */
  duration?: number | undefined;
  /** How fast it plays. Default `1`. */
  rate?: number | undefined;
  onPlay?: (() => void) | undefined;
  onPause?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
  onPrevious?: (() => void) | undefined;
  /** Called with a place in seconds, also for the buttons that go some seconds back and forward. */
  onSeek?: ((seconds: number) => void) | undefined;
  onStop?: (() => void) | undefined;
  /** `false` leaves the lock screen to other players of the page. Default `true`. */
  enabled?: boolean | undefined;
}

/** How far a button goes when the browser doesn't say. */
const STEP = 10;

/** The players of the page. There is one lock screen, and the last one has it: who began to play last. */
const players: ReturnType<typeof createPlayer>[] = [];

/** The browser throws for a picture whose address it can't read. The rest is shown all the same. */
function metadataOf(track: MediaMetadataInit) {
  try {
    return new MediaMetadata(track);
  } catch (error) {
    reportError(error);
    return new MediaMetadata({ ...track, artwork: [] });
  }
}

/** Outside of React, for a player that goes hands the lock screen back to the one before it. */
function createPlayer() {
  let options: UseMediaSessionOptions = { track: null, playing: false };
  /** What this one has written, as texts, so that the lock screen doesn't flicker. */
  const written = new Map<string, string>();
  let ours: MediaMetadata | null = null;
  /** Something else on the page may have taken it, such as an Audio Player. */
  const isOurs = () => players.at(-1) === player && navigator.mediaSession.metadata === ours;

  const seek = (seconds: number) => {
    const { duration = Number.POSITIVE_INFINITY, onSeek } = options;
    onSeek?.(Math.max(0, Math.min(seconds, duration || 0)));
  };
  const from = () => options.position ?? 0;
  const handlers: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
    play: () => options.onPlay?.(),
    pause: () => options.onPause?.(),
    stop: () => options.onStop?.(),
    nexttrack: () => options.onNext?.(),
    previoustrack: () => options.onPrevious?.(),
    seekto: ({ seekTime }) => seek(seekTime ?? from()),
    seekbackward: ({ seekOffset }) => seek(from() - (seekOffset || STEP)),
    seekforward: ({ seekOffset }) => seek(from() + (seekOffset || STEP)),
  };

  const once = (what: string, value: unknown, write: (text: string) => void) => {
    const text = JSON.stringify(value ?? null);
    if (written.get(what) === text) return;
    written.set(what, text);
    write(text);
  };

  const write = ({ track, playing, position = 0, duration = 0, rate, ...on } = options) => {
    const session = navigator.mediaSession;
    once("track", track, (text) => {
      ours = track && metadataOf(JSON.parse(text));
      session.metadata = ours;
    });
    once("state", track ? (playing ? "playing" : "paused") : "none", (text) => {
      session.playbackState = JSON.parse(text);
    });
    // The browser throws for a length that isn't one, and for a place behind the end.
    const hasEnd = track && duration > 0 && Number.isFinite(duration);
    const place = hasEnd && {
      duration,
      position: Math.max(0, Math.min(position || 0, duration)),
      playbackRate: rate || 1,
    };
    once("place", place, () => session.setPositionState?.(place || undefined));
    const isGiven: Partial<Record<MediaSessionAction, unknown>> = {
      play: on.onPlay,
      pause: on.onPause,
      stop: on.onStop,
      nexttrack: on.onNext,
      previoustrack: on.onPrevious,
      seekto: on.onSeek,
      seekbackward: on.onSeek,
      seekforward: on.onSeek,
    };
    for (const action of Object.keys(handlers) as MediaSessionAction[]) {
      once(action, Boolean(isGiven[action]), () => {
        try {
          session.setActionHandler(action, isGiven[action] ? (handlers[action] ?? null) : null);
        } catch {
          // Each browser knows other buttons, and throws for the rest.
        }
      });
    }
  };

  const player = {
    isPlaying: () => options.playing,
    use(next: UseMediaSessionOptions) {
      const begins = next.playing && !options.playing;
      options = next;
      const at = players.indexOf(player);
      if (at < 0) return;
      if (begins) {
        players.push(...players.splice(at, 1));
        player.take();
      } else if (isOurs()) write();
    },
    /** Everything is written, also what this one doesn't have: it may be left from another. */
    take() {
      written.clear();
      write();
    },
    enter() {
      if (!("mediaSession" in navigator)) return;
      // One that doesn't play yet takes nothing from one that does.
      const isNext = !options.playing && players.at(-1)?.isPlaying();
      players.splice(isNext ? -1 : players.length, 0, player);
      if (!isNext) player.take();
      return () => {
        const hadIt = isOurs();
        players.splice(players.indexOf(player), 1);
        if (!hadIt) return;
        const before = players.at(-1);
        if (before) before.take();
        else {
          written.clear();
          write({ track: null, playing: false });
        }
      };
    },
  };
  return player;
}

/**
 * Shows what plays on the lock screen and in the media controls of the system, and lets their
 * buttons and the keys of a keyboard or a headset drive your player. A button is there when you give
 * its function.
 *
 * Browsers show it only while the page really plays a sound or a film. It plays nothing itself.
 */
export function useMediaSession({ enabled = true, ...options }: UseMediaSessionOptions): void {
  const [player] = useState(createPlayer);
  // No dependencies on purpose: the buttons call the functions of the last render.
  useEffect(() => player.use(options));
  useEffect(() => (enabled ? player.enter() : undefined), [player, enabled]);
}
