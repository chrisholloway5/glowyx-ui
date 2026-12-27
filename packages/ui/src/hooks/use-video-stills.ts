"use client";

import { useEffect, useState } from "react";

export interface VideoStill {
  /** The second of the film that it shows. */
  time: number;
  /** An address for an `img`. It ends when the film changes or the component goes. */
  url: string;
  /** The picture itself, a JPEG, to upload or to keep. */
  blob: Blob;
}

/** `"idle"`: there is no film. `"error"`: the browser can't play it, or may not read its pictures. */
export type VideoStillsStatus = "idle" | "loading" | "done" | "error";

export interface UseVideoStillsOptions {
  /** How many, each from the middle of an equal part of the film. Default `8`. */
  count?: number | undefined;
  /** The seconds you want, instead of `count`. One past the end shows the end. */
  times?: readonly number[] | undefined;
  /** How wide each is, in pixels. Never wider than the film. Default `160`. */
  width?: number | undefined;
}

export interface UseVideoStillsReturn {
  /** In the order of `times`. They come one after the other. */
  stills: VideoStill[];
  status: VideoStillsStatus;
  /** How long the film is, in seconds. `null` until the browser knows it. */
  duration: number | null;
}

/** How long a film may be silent, in milliseconds, before it is given up. */
const PATIENCE = 30_000;

/** The film can't be read, or was let go. */
const failures = ["error", "emptied"];

/** Resolves once `isReady` is true after one of these events. `signs` say that the film still comes. */
function until(
  video: HTMLVideoElement,
  events: string[],
  isReady: () => boolean,
  signs = ["progress"],
): Promise<void> {
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = () => {
      clearTimeout(timer);
      // In a tab that nobody sees, a browser may load nothing at all.
      timer = setTimeout(() => (document.hidden ? wait() : refuse()), PATIENCE);
    };
    const end = (settle: () => void) => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wait);
      for (const event of signs) video.removeEventListener(event, wait);
      for (const event of events) video.removeEventListener(event, look);
      for (const event of failures) video.removeEventListener(event, refuse);
      settle();
    };
    const look = () => {
      if (isReady()) end(resolve);
    };
    const refuse = () => end(() => reject(video.error));
    wait();
    document.addEventListener("visibilitychange", wait);
    for (const event of signs) video.addEventListener(event, wait);
    for (const event of events) video.addEventListener(event, look);
    for (const event of failures) video.addEventListener(event, refuse);
  });
}

function goTo(video: HTMLVideoElement, second: number) {
  video.currentTime = second;
  // The end of the jump before may still be told of, while this one is under way.
  return until(video, ["seeked"], () => !video.seeking);
}

async function lengthOf(video: HTMLVideoElement) {
  await until(video, ["loadedmetadata"], () => true);
  // What a browser has recorded doesn't say how long it is, until somebody has been at its end.
  if (video.duration === Number.POSITIVE_INFINITY) {
    video.currentTime = Number.MAX_SAFE_INTEGER;
    // A broadcast goes on coming and never says it, so what comes is no sign here.
    const isKnown = () => Number.isFinite(video.duration);
    await until(video, ["durationchange", "seeked"], isKnown, []);
  }
  return video.duration;
}

function draw(video: HTMLVideoElement, width: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(Math.min(width, video.videoWidth)));
  canvas.height = Math.max(1, Math.round((canvas.width * video.videoHeight) / video.videoWidth));
  const pen = canvas.getContext("2d");
  return new Promise((resolve, reject) => {
    // Without memory for it there is no pen, and the picture would be black.
    if (!pen) throw new Error("No canvas.");
    pen.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      // An iPhone has little memory for canvases, and frees it late.
      canvas.width = 0;
      canvas.height = 0;
      if (blob) resolve(blob);
      else reject(new Error("No picture."));
    }, "image/jpeg");
  });
}

const nothing: UseVideoStillsReturn = { stills: [], status: "idle", duration: null };
const begun: UseVideoStillsReturn = { ...nothing, status: "loading" };

/**
 * Takes pictures out of a film in the browser, one after the other: to choose a cover from, or for a
 * strip above a timeline. The film is a file or an address and is never put into the page.
 *
 * Keep a Blob you make yourself in state: one made while rendering is another film each time.
 */
export function useVideoStills(
  source: Blob | string | null | undefined,
  { count = 8, times, width = 160 }: UseVideoStillsOptions = {},
): UseVideoStillsReturn {
  // A list that is written anew in every render still asks for the same.
  const wish = JSON.stringify([count, times, width]);
  const [state, setState] = useState({ source, wish, result: begun });
  // Not in the effect: the pictures of the film before would be seen once with the new one's name.
  if (state.source !== source || state.wish !== wish) setState({ source, wish, result: begun });

  useEffect(() => {
    if (!source) return;
    const [count, times, width] = JSON.parse(wish) as [number, number[] | null, number];
    let isGone = false;
    let result = begun;
    const say = (change: Partial<UseVideoStillsReturn>) => {
      result = { ...result, ...change };
      setState({ source, wish, result });
    };

    const video = document.createElement("video");
    const ownUrl = typeof source === "string" ? undefined : URL.createObjectURL(source);
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    // Without it the pictures of a film from another site couldn't be read.
    if (!ownUrl) video.crossOrigin = "anonymous";
    video.src = ownUrl ?? (source as string);

    const work = async () => {
      const duration = await lengthOf(video);
      if (isGone) return;
      say({ duration });
      const middles = Array.from({ length: count }, (_, i) => ((i + 0.5) / count) * duration);
      // At the very end some browsers have no picture any more.
      const last = Math.max(0, duration - 0.05);
      for (const wanted of times ?? middles) {
        const time = Math.min(Math.max(0, wanted), last);
        await goTo(video, time);
        const blob = await draw(video, width);
        if (isGone) return;
        say({ stills: [...result.stills, { time, url: URL.createObjectURL(blob), blob }] });
      }
      say({ status: "done" });
    };
    work().catch(() => {
      if (!isGone) say({ status: "error" });
    });

    return () => {
      isGone = true;
      for (const { url } of result.stills) URL.revokeObjectURL(url);
      // The component may be hidden and shown again, and would come back with addresses that have ended.
      setState((now) => (now.result === result ? { source, wish, result: begun } : now));
      // Lets the file go, and ends a download.
      video.removeAttribute("src");
      video.load();
      if (ownUrl) URL.revokeObjectURL(ownUrl);
    };
  }, [source, wish]);

  if (!source) return nothing;
  return state.source === source && state.wish === wish ? state.result : begun;
}
