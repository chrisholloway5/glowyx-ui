"use client";

import { Button, useMediaRecorder, useVideoStills } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

/** One picture of a sunrise, so that this page has a film. `part` goes from 0 to 1. */
function drawSunrise(canvas: HTMLCanvasElement, part: number) {
  const pen = canvas.getContext("2d");
  if (!pen) return;
  pen.fillStyle = `hsl(${230 - part * 30} 60% ${22 + part * 48}%)`;
  pen.fillRect(0, 0, 320, 180);
  pen.fillStyle = `hsl(${15 + part * 30} 95% 60%)`;
  pen.beginPath();
  pen.arc(60 + part * 200, 150 - part * 100, 24, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "hsl(150 35% 22%)";
  pen.fillRect(0, 145, 320, 35);
}

export default function UseVideoStillsBasic() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [film, setFilm] = useState<Blob>();
  const [cover, setCover] = useState<number>();
  const { stills, status } = useVideoStills(film, { count: 6, width: 192 });
  const { state, error, stream, start } = useMediaRecorder({
    maxDuration: 3000,
    onComplete: setFilm,
  });

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const began = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      drawSunrise(element, Math.min(1, Math.max(0, now - began) / 3000));
      if (state === "recording") frame = requestAnimationFrame(draw);
    };
    draw(began);
    return () => cancelAnimationFrame(frame);
  }, [state]);

  // Without an end the canvas would go on being filmed.
  useEffect(() => {
    return () => {
      for (const track of stream?.getTracks() ?? []) track.stop();
    };
  }, [stream]);

  const record = () => {
    if (!canvas.current) return;
    setCover(undefined);
    start(canvas.current.captureStream(30));
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <canvas
        ref={canvas}
        width={320}
        height={180}
        role="img"
        aria-label="A sun that rises over a meadow"
        className="aspect-video w-full rounded-lg bg-slate-900"
      />
      <div className="flex items-center gap-3">
        <Button disabled={state === "recording"} focusableWhenDisabled onClick={record}>
          Record a sunrise
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          {state === "recording" && "Three seconds, please."}
          {(error || status === "error") && "This browser can't do that."}
          {state === "idle" && status === "done" && "Choose a cover."}
        </p>
      </div>
      {stills.length > 0 && (
        <fieldset className="grid grid-cols-3 gap-2">
          <legend className="mb-2 font-medium text-sm">Cover</legend>
          {stills.map(({ time, url }) => (
            <label
              key={time}
              className="cursor-pointer overflow-hidden rounded-md border-2 border-transparent has-checked:border-primary has-focus-visible:ring-[3px] has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                name="cover"
                className="sr-only"
                checked={cover === time}
                onChange={() => setCover(time)}
              />
              {/* biome-ignore lint/performance/noImgElement: a framework's image component takes the same props. */}
              <img
                src={url}
                alt={`At ${time.toFixed(1)} seconds`}
                className="aspect-video w-full"
              />
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
