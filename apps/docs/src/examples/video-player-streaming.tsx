"use client";

import { VideoPlayer } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

/** A camera made up here: a buoy that goes up and down, and the time. Yours comes from a library. */
function startCamera() {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 360;
  const pen = canvas.getContext("2d");
  const draw = () => {
    if (!pen) return;
    const now = new Date();
    const wave = Math.sin(now.getTime() / 900) * 8;
    pen.fillStyle = "#c9dcf2";
    pen.fillRect(0, 0, 640, 360);
    pen.fillStyle = "#e2684a";
    pen.fillRect(300, 150 + wave, 40, 80);
    pen.fillStyle = "#35588f";
    pen.fillRect(0, 210, 640, 150);
    pen.fillStyle = "#16203f";
    pen.font = "24px sans-serif";
    pen.fillText(now.toLocaleTimeString("en-GB"), 24, 44);
  };
  draw();
  // With reduced motion the buoy lies still.
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timer = still ? undefined : setInterval(draw, 100);
  return { stream: canvas.captureStream?.(10), stop: () => clearInterval(timer) };
}

export default function VideoPlayerStreaming() {
  const video = useRef<HTMLMediaElement>(null);
  const [quality, setQuality] = useState("auto");

  useEffect(() => {
    // With hls.js: hls.loadSource("/buoy.m3u8") and hls.attachMedia(video.current).
    const camera = startCamera();
    if (video.current && camera.stream) video.current.srcObject = camera.stream;
    return camera.stop;
  }, []);

  return (
    <VideoPlayer
      label="Camera on the outer buoy"
      mediaRef={video}
      // They come from hls.levels, and a choice sets hls.currentLevel.
      qualities={[
        { value: "auto", label: "Automatic", detail: "360p" },
        { value: "360", label: "360p" },
        { value: "180", label: "180p" },
      ]}
      quality={quality}
      onQualityChange={setQuality}
      className="max-w-xl"
    />
  );
}
