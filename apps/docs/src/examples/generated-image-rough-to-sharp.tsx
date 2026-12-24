"use client";

import { GeneratedImage, SegmentedControl, SegmentedControlItem } from "glowyx-ui";
import { useState } from "react";

/** One picture, blurred as a rough version is. Yours are files that your server sends one after another. */
const cabin = (blur: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#16243f"/><stop offset="1" stop-color="#5a7fa8"/></linearGradient><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${blur}"/></filter></defs><path fill="#2b456b" d="M0 0h960v540H0z"/><g filter="url(#b)"><path fill="url(#s)" d="M-60-60h1080v660H-60z"/><circle cx="170" cy="110" r="40" fill="#f4efdc"/><path fill="#7e9cbd" d="M-60 400l220-190 150 110 210-210 260 230 240-110v240z"/><path fill="#eef3f8" d="M-60 420c200-50 380-20 540-10s340-40 540 0v180H-60z"/><path fill="#1d3a3a" d="M130 440l56-150 56 150zM60 460l44-116 44 116zM800 450l60-170 60 170z"/><path fill="#5d3b2c" d="M430 320h230v120H430z"/><path fill="#f9fbfd" d="M405 326l140-94 140 94-14 14-126-84-126 84z"/><path fill="#ffce73" d="M465 352h50v44h-50zM580 352h50v44h-50z"/><path fill="#3b241b" d="M530 360h36v80h-36z"/><path fill="#ffce73" opacity=".3" d="M450 442h80l-20 34h-90zM570 442h80l26 34h-90z"/></g></svg>`,
  )}`;

const steps = [
  { value: "nothing", label: "Start" },
  { value: "rough", label: "Sketch", src: cabin(34), progress: 25 },
  { value: "better", label: "Halfway", src: cabin(12), progress: 60 },
  { value: "done", label: "Finished", src: cabin(0) },
];

export default function GeneratedImageRoughToSharp() {
  const [value, setValue] = useState("better");
  const step = steps.find((one) => one.value === value);
  const done = value === "done";

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <GeneratedImage
        size="lg"
        ratio={16 / 9}
        status={done ? "done" : "running"}
        previewSrc={step?.src}
        src={done ? step?.src : undefined}
        progress={step?.progress ?? 5}
        alt="A wooden cabin with lit windows in the snow, below mountains and a full moon"
      />
      <SegmentedControl aria-label="How far it is" value={value} onValueChange={setValue}>
        {steps.map(({ value, label }) => (
          <SegmentedControlItem key={value} value={value}>
            {label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  );
}
