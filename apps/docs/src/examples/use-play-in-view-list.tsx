"use client";

import { Button, usePlayInView } from "glowyx-ui";
import { useEffect, useRef } from "react";

const clips = [
  { name: "Glazing", hue: 200 },
  { name: "Throwing", hue: 25 },
  { name: "Trimming", hue: 140 },
  { name: "Firing", hue: 350 },
];

/** Draws a turning bowl as a film, so that nothing has to be loaded. Yours has a src. */
function film(hue: number): MediaStream | undefined {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 270;
  const pen = canvas.getContext("2d");
  const stream = canvas.captureStream?.(30);
  const [track] = stream?.getTracks() ?? [];
  if (!pen || !track) return;
  const draw = () => {
    if (track.readyState === "ended") return clearInterval(timer);
    pen.fillStyle = `hsl(${hue} 40% 88%)`;
    pen.fillRect(0, 0, 480, 270);
    for (let ring = 6; ring > 0; ring -= 1) {
      const from = (performance.now() / 400) * (ring % 2 ? 1 : -1);
      pen.strokeStyle = `hsl(${hue} 55% ${25 + ring * 7}%)`;
      pen.lineWidth = 14;
      pen.beginPath();
      pen.arc(240, 135, ring * 18, from, from + 5);
      pen.stroke();
    }
  };
  const timer = setInterval(draw, 33);
  return stream;
}

function Clip({ name, hue }: { name: string; hue: number }) {
  const video = useRef<HTMLVideoElement>(null);
  const { playing, play, pause } = usePlayInView(video, { amount: 0.7 });

  useEffect(() => {
    const element = video.current;
    const stream = film(hue);
    if (!element || !stream) return;
    element.srcObject = stream;
    return () => {
      for (const track of stream.getTracks()) track.stop();
      element.srcObject = null;
    };
  }, [hue]);

  return (
    <li className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground">
      <video
        tabIndex={-1}
        ref={video}
        muted
        playsInline
        aria-label={`${name}, a film without sound`}
        className="aspect-video w-full object-cover"
      />
      <div className="flex items-center justify-between gap-2 p-3 text-sm">
        <span className="flex gap-2">
          <span className="font-medium">{name}</span>
          <span className="text-muted-foreground">{playing ? "Playing" : "Still"}</span>
        </span>
        <Button size="sm" variant="outline" onClick={playing ? pause : play}>
          {playing ? "Pause" : "Play"}
          <span className="sr-only"> {name}</span>
        </Button>
      </div>
    </li>
  );
}

export default function UsePlayInViewList() {
  return (
    <section
      aria-label="In the workshop"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
      className="h-96 w-full max-w-xs overflow-y-auto rounded-xl border border-border p-3 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <ul className="flex flex-col gap-3">
        {clips.map((clip) => (
          <Clip key={clip.name} {...clip} />
        ))}
      </ul>
    </section>
  );
}
