"use client";

import { useEffect, useInsertionEffect, useState } from "react";
import { useStore } from "../lib/use-store.js";

/**
 * `asking`: the browser's dialog is open. `refused`: somebody closed it, or the system forbids it.
 * `unavailable`: this browser can't share a screen, as on a phone.
 */
export type ScreenShareStatus =
  "idle" | "asking" | "sharing" | "refused" | "unavailable" | "failed";

export interface UseScreenShareOptions {
  /** Asks for the sound as well. Default `false`. */
  audio?: boolean | undefined;
  /** Called when somebody ends it in the browser's own bar. Not after `stop()`. */
  onEnd?: (() => void) | undefined;
}

export interface UseScreenShareReturn {
  status: ScreenShareStatus;
  /** What is shared, for a video's `srcObject` or for a call. `null` when nothing is. */
  stream: MediaStream | null;
  /** Opens the browser's dialog. Call it in a press. `null` when nothing came of it. */
  start: () => Promise<MediaStream | null>;
  /** Ends it. */
  stop: () => void;
}

interface Snapshot {
  status: ScreenShareStatus;
  stream: MediaStream | null;
}

const IDLE: Snapshot = { status: "idle", stream: null };
const onServer = () => IDLE;

/** Whether a browser can do it doesn't change while the page is open. */
const never = () => () => {};
const canShare = () => typeof navigator.mediaDevices?.getDisplayMedia === "function";

function halt(stream: MediaStream | null) {
  for (const track of stream?.getTracks() ?? []) track.stop();
}

/** Outside of React, since the dialog may be answered long after a render, or after the last one. */
function createShare() {
  let options: UseScreenShareOptions = {};
  let now = IDLE;
  let asked: Promise<MediaStream | null> | undefined;
  /** Goes up with each start and stop, so that an answer knows whether it is still wanted. */
  let round = 0;
  let unhear = () => {};
  const listeners = new Set<() => void>();

  const set = (status: ScreenShareStatus, stream: MediaStream | null = null) => {
    now = { status, stream };
    for (const listener of listeners) listener();
  };

  const stop = () => {
    if (!asked && !now.stream) return;
    round++;
    asked = undefined;
    unhear();
    halt(now.stream);
    set("idle");
  };

  const take = (stream: MediaStream) => {
    const onEnded = () => {
      stop();
      options.onEnd?.();
    };
    // The picture is what is shared: its sound may end alone.
    const pictures = stream.getVideoTracks();
    for (const track of pictures) track.addEventListener("ended", onEnded);
    unhear = () => {
      for (const track of pictures) track.removeEventListener("ended", onEnded);
    };
    set("sharing", stream);
  };

  const start = () => {
    if (now.stream) return Promise.resolve(now.stream);
    if (asked) return asked;
    if (!canShare()) return Promise.resolve(null);
    const mine = ++round;
    const ask = async () =>
      navigator.mediaDevices.getDisplayMedia({ video: true, audio: options.audio ?? false });
    asked = ask().then(
      (stream) => {
        // Nobody can close the dialog for people. What they chose after stop() is let go at once.
        if (mine !== round) {
          halt(stream);
          return null;
        }
        asked = undefined;
        take(stream);
        return stream;
      },
      (error: unknown) => {
        if (mine === round) {
          asked = undefined;
          const { name } = Object(error) as { name?: unknown };
          set(name === "NotAllowedError" ? "refused" : "failed");
        }
        return null;
      },
    );
    set("asking");
    return asked;
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    read: () => now,
    use(next: UseScreenShareOptions) {
      options = next;
    },
    start,
    stop,
  };
}

/**
 * Shares a screen, a window or a tab. The browser shows a bar of its own meanwhile, with a button
 * that ends it: `status` and `stream` follow that, too. Unmounting ends it.
 */
export function useScreenShare(options: UseScreenShareOptions = {}): UseScreenShareReturn {
  const [share] = useState(createShare);
  const { status, stream } = useStore(share.subscribe, () => share.read(), onServer);
  const isAble = useStore(
    never,
    () => canShare(),
    () => true,
  );

  useInsertionEffect(() => share.use(options));
  useEffect(() => share.stop, [share]);

  return {
    status: isAble ? status : "unavailable",
    stream,
    start: share.start,
    stop: share.stop,
  };
}
