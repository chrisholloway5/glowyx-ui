"use client";

import { Button, MediaText } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

/** The sea at a moment, in seconds: the colour and the outline of each wave. */
const sea = (time: number) =>
  ["#2f62e6", "#4a7af0", "#3468e0", "#1f86ad", "#4a80dd", "#355fd6", "#2690a9", "#3f72ea"].map(
    (color, i) => {
      const lift = Math.sin(time * 0.7 + i * 1.3) * 12;
      const swell = 30 + Math.cos(time * 0.5 + i) * 14;
      return { color, outline: `M0 ${i * 36 + lift}q90-${swell} 180 0t180 0 180 0V320H0z` };
    },
  );

const poster = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 300">${sea(0)
    .map(({ color, outline }) => `<path fill="${color}" d="${outline}"/>`)
    .join("")}</svg>`,
)}`;

/** Films the waves here, so that nothing has to be loaded. */
function startFilm() {
  const canvas = document.createElement("canvas");
  canvas.width = 540;
  canvas.height = 300;
  const pen = canvas.getContext("2d");
  const draw = () => {
    if (!pen) return;
    for (const { color, outline } of sea(performance.now() / 1000)) {
      pen.fillStyle = color;
      pen.fill(new Path2D(outline));
    }
  };
  draw();
  const timer = setInterval(draw, 40);
  return { stream: canvas.captureStream?.(25), stop: () => clearInterval(timer) };
}

export default function MediaTextVideo() {
  const [paused, setPaused] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const film = startFilm();
    if (video.current && film.stream) video.current.srcObject = film.stream;
    return film.stop;
  }, []);

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <MediaText
        // Yours is a file: src="/tide.mp4". The tabIndex is for Firefox, which stops at every video with Tab.
        media={<video ref={video} poster={poster} autoPlay muted loop playsInline tabIndex={-1} />}
        paused={paused}
        render={<p />}
        className="font-black text-6xl leading-none tracking-tight sm:text-8xl"
      >
        High tide
      </MediaText>
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
