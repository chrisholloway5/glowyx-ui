"use client";

import { Button, usePlayInView } from "glowyx-ui";
import { Pause, Play } from "lucide-react";
import { type RefObject, useEffect, useRef } from "react";

/** Films a pendulum here, so that nothing has to be loaded. Yours is a file: src="/clock.mp4". */
function useFilm(ref: RefObject<HTMLVideoElement | null>) {
  useEffect(() => {
    const video = ref.current;
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 360;
    const pen = canvas.getContext("2d");
    const stream = canvas.captureStream?.(30);
    if (!video || !pen || !stream) return;
    const draw = () => {
      const angle = Math.sin(performance.now() / 500) * 0.6;
      const [x, y] = [320 + Math.sin(angle) * 230, 20 + Math.cos(angle) * 230];
      pen.fillStyle = "#1e293b";
      pen.fillRect(0, 0, 640, 360);
      pen.strokeStyle = "#94a3b8";
      pen.lineWidth = 6;
      pen.beginPath();
      pen.moveTo(320, 20);
      pen.lineTo(x, y);
      pen.stroke();
      pen.fillStyle = "#fbbf24";
      pen.beginPath();
      pen.arc(x, y, 40, 0, Math.PI * 2);
      pen.fill();
    };
    draw();
    const timer = setInterval(draw, 33);
    video.srcObject = stream;
    return () => {
      clearInterval(timer);
      for (const track of stream.getTracks()) track.stop();
      video.srcObject = null;
    };
  }, [ref]);
}

const reasons = {
  person: "Paused by you: it stays so when you scroll away and back",
  motion: "Still, because you asked for less motion",
  data: "Still, because your browser saves data",
  blocked: "Your browser wants you to press Play",
};

export default function UsePlayInViewBasic() {
  const video = useRef<HTMLVideoElement>(null);
  useFilm(video);
  const { playing, resting, play, pause } = usePlayInView(video);

  return (
    <figure className="flex w-full max-w-sm flex-col gap-2">
      <div className="relative overflow-hidden rounded-lg border border-border">
        <video
          tabIndex={-1}
          ref={video}
          muted
          playsInline
          aria-label="A pendulum that swings"
          className="aspect-video w-full object-cover"
        />
        <Button
          size="icon"
          className="absolute end-3 bottom-3 bg-white text-slate-900 hover:bg-slate-200"
          aria-label={playing ? "Pause" : "Play"}
          onClick={playing ? pause : play}
        >
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
        </Button>
      </div>
      <figcaption className="min-h-5 text-muted-foreground text-sm">
        {resting ? reasons[resting] : "Plays while it is in view"}
      </figcaption>
    </figure>
  );
}
