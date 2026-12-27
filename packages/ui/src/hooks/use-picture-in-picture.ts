"use client";

import { type RefObject, useCallback, useRef, useState } from "react";
import { useAttach } from "./use-attach.js";

export interface UsePictureInPictureReturn {
  /**
   * Whether the browser can do this with the video. `false` on a server, in the first render and for
   * a video with `disablePictureInPicture`.
   */
  supported: boolean;
  /** Whether the video is in the small window now, however it came there. */
  active: boolean;
  /**
   * Puts the video in the small window. Call it in a press: browsers refuse it elsewhere, and before
   * the video has something to show. Resolves with whether the video is there, and never rejects.
   */
  enter: () => Promise<boolean>;
  /** Takes the video back to the page. Another video that is in the small window stays there. */
  leave: () => Promise<void>;
  /** One or the other, for a button. */
  toggle: () => Promise<void>;
}

const isShown = (video: HTMLVideoElement) => video.ownerDocument.pictureInPictureElement === video;

const canShow = (video: HTMLVideoElement) =>
  video.ownerDocument.pictureInPictureEnabled === true && !video.disablePictureInPicture;

async function takeBack(video: HTMLVideoElement | null) {
  if (!video || !isShown(video)) return;
  try {
    await video.ownerDocument.exitPictureInPicture();
  } catch {
    // Somebody closed the window in the same moment.
  }
}

/**
 * Shows the video in `ref` in the small window that stays above all others. `active` follows the
 * browser: people may close that window themselves, and another video may take its place.
 */
export function usePictureInPicture(
  ref: RefObject<HTMLVideoElement | null>,
): UsePictureInPictureReturn {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);
  const current = useRef<HTMLVideoElement | null>(null);

  const attach = useCallback((video: HTMLVideoElement) => {
    const look = () => setActive(isShown(video));
    current.current = video;
    setSupported(canShow(video));
    look();
    video.addEventListener("enterpictureinpicture", look);
    video.addEventListener("leavepictureinpicture", look);
    return () => {
      video.removeEventListener("enterpictureinpicture", look);
      video.removeEventListener("leavepictureinpicture", look);
      current.current = null;
      setSupported(false);
      setActive(false);
      // Or it would go on playing above everything, with no page that it belongs to.
      takeBack(video);
    };
  }, []);
  useAttach(ref, attach);

  const enter = useCallback(async () => {
    const video = current.current;
    if (!video || !canShow(video)) return false;
    if (isShown(video)) return true;
    try {
      await video.requestPictureInPicture();
    } catch {
      return false;
    }
    // The browser took its time, and the page has gone on to something else.
    if (current.current !== video) await takeBack(video);
    return isShown(video);
  }, []);

  const leave = useCallback(() => takeBack(current.current), []);

  const toggle = useCallback(async () => {
    if (current.current && isShown(current.current)) await leave();
    else await enter();
  }, [enter, leave]);

  return { supported, active, enter, leave, toggle };
}
