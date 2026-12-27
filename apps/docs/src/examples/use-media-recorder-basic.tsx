"use client";

import { Button, useMediaRecorder, useObjectUrl } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

export default function UseMediaRecorderBasic() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [film, setFilm] = useState<Blob>();
  const [length, setLength] = useState(0);
  const url = useObjectUrl(film);
  const { state, error, stream, start, stop } = useMediaRecorder({
    maxDuration: 10_000,
    onComplete: (recording, { duration }) => {
      setFilm(recording);
      setLength(duration);
    },
  });
  const isRecording = state === "recording";

  useEffect(() => {
    const pen = canvas.current?.getContext("2d");
    if (!pen) return;
    const began = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const turn = Math.max(0, now - began) / 700;
      // A little darkness over what was, so that the ball leaves a tail.
      pen.fillStyle = "rgb(15 23 42 / 12%)";
      pen.fillRect(0, 0, 320, 180);
      pen.fillStyle = `hsl(${turn * 60} 90% 65%)`;
      pen.beginPath();
      pen.arc(160 + Math.cos(turn) * 110, 90 + Math.sin(turn * 2) * 55, 11, 0, Math.PI * 2);
      pen.fill();
      // At rest there is only the first picture.
      if (isRecording) frame = requestAnimationFrame(draw);
    };
    draw(began);
    return () => cancelAnimationFrame(frame);
  }, [isRecording]);

  // The stream is this page's own: without an end the canvas would go on being filmed.
  useEffect(() => {
    return () => {
      for (const track of stream?.getTracks() ?? []) track.stop();
    };
  }, [stream]);

  const press = () => {
    if (isRecording) stop();
    else if (canvas.current) start(canvas.current.captureStream(30));
  };

  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <canvas
        ref={canvas}
        width={320}
        height={180}
        role="img"
        aria-label="A ball that draws a loop while it is recorded"
        className="aspect-video w-full rounded-lg bg-slate-900"
      />
      <div className="flex items-center gap-3">
        <Button variant={isRecording ? "destructive" : "default"} onClick={press}>
          {isRecording ? "Stop" : film ? "Record again" : "Record"}
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          {isRecording && "It records, for 10 seconds at most."}
          {error && "This browser can't record a canvas."}
          {state === "idle" && film && `A film of ${(length / 1000).toFixed(1)} seconds.`}
        </p>
      </div>
      {url && !isRecording && (
        // biome-ignore lint/a11y/useMediaCaption: the film has no sound, and its name says what it shows.
        <video
          controls
          playsInline
          src={url}
          aria-label="The recorded ball"
          className="aspect-video w-full rounded-lg bg-slate-900"
        />
      )}
    </div>
  );
}
