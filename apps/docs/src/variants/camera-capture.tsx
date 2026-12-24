"use client";

import { CameraCapture, type UseCameraReturn } from "glowyx-ui";
import { useEffect, useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type cameraCapture from "../content/items/camera-capture.ts";

const drawing =
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><path fill="#c7d2fe" d="M0 0h800v600H0z"/><path fill="#8b9be0" d="M0 430l190-160 190 140 150-100 270 160v130H0z"/><path fill="#e4572e" d="M240 600c0-110 60-170 160-170s160 60 160 170z"/><ellipse cx="400" cy="300" rx="92" ry="118" fill="#eab08e"/><path fill="#3a2418" d="M302 300c-18-120 36-172 104-172 74 0 112 58 92 168-14-54-36-82-68-92-40 24-84 26-108 20-12 22-16 44-20 76z"/></svg>';
const photo = new File([drawing], "photo.svg", { type: "image/svg+xml" });

const nothing = () => {};
const resting: UseCameraReturn = {
  status: "idle",
  error: null,
  stream: null,
  devices: [],
  torch: null,
  start: nothing,
  stop: nothing,
  setTorch: nothing,
  takePhoto: () => Promise.reject(new Error("There is no camera here.")),
  videoRef: nothing,
};
const cameras: Record<string, UseCameraReturn> = {
  asking: { ...resting, status: "asking" },
  live: { ...resting, status: "live" },
  denied: { ...resting, status: "error", error: "denied" },
  unavailable: { ...resting, status: "error", error: "unsupported" },
};

/** A camera that sees the drawing, so that nobody is asked for theirs. */
function useDrawnCamera(isLive: boolean): UseCameraReturn {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (!isLive || !video) return;
    const canvas = Object.assign(document.createElement("canvas"), { width: 800, height: 600 });
    const context = canvas.getContext("2d");
    const stream = canvas.captureStream?.();
    if (!context || !stream) return;
    const picture = new Image();
    picture.onload = () => {
      context.drawImage(picture, 0, 0);
      video.srcObject = stream;
    };
    picture.src = `data:image/svg+xml,${encodeURIComponent(drawing)}`;
    return () => {
      video.srcObject = null;
      for (const track of stream.getTracks()) track.stop();
    };
  }, [isLive, video]);
  return { ...resting, status: "live", videoRef: setVideo };
}

export default function CameraCaptureVariant({
  guide,
  state,
}: CombinationOf<typeof cameraCapture>) {
  const live = useDrawnCamera(state === "live");
  return (
    <CameraCapture
      guide={guide}
      camera={state === "live" ? live : (cameras[state] ?? resting)}
      defaultValue={state === "photo" ? photo : null}
      className="w-72 max-w-full"
    />
  );
}
