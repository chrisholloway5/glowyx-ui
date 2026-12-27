"use client";

import { Button, usePictureInPicture, useReducedMotion } from "glowyx-ui";
import { PictureInPicture2Icon } from "lucide-react";
import { useEffect, useRef } from "react";

const BAKING = 35 * 60_000;

/**
 * A film drawn here, so that nothing has to be loaded: how long the bread needs. Yours can be any.
 * `isStill` leaves out the seconds, for people who asked for less motion.
 */
function filmTimer(isStill: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 360;
  const pen = canvas.getContext("2d");
  const end = Date.now() + BAKING;
  const draw = () => {
    if (!pen) return;
    const seconds = Math.max(0, Math.round((end - Date.now()) / 1000));
    const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    pen.fillStyle = "#3b2416";
    pen.fillRect(0, 0, 640, 360);
    pen.fillStyle = "#f6dfb8";
    pen.textAlign = "center";
    pen.font = "32px sans-serif";
    pen.fillText("Rye bread", 320, 110);
    pen.font = "120px sans-serif";
    pen.fillText(isStill ? `${Math.ceil(seconds / 60)} min` : time, 320, 240);
  };
  draw();
  const timer = setInterval(draw, 500);
  const stream = canvas.captureStream?.();
  const stop = () => {
    clearInterval(timer);
    for (const track of stream?.getTracks() ?? []) track.stop();
  };
  return { stream, stop };
}

export default function UsePictureInPictureBasic() {
  const video = useRef<HTMLVideoElement>(null);
  const { supported, active, toggle } = usePictureInPicture(video);
  const isStill = useReducedMotion();

  useEffect(() => {
    const film = filmTimer(isStill);
    if (video.current && film.stream) video.current.srcObject = film.stream;
    return film.stop;
  }, [isStill]);

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground">
      <video
        ref={video}
        aria-label="How long the bread still needs"
        muted
        autoPlay
        playsInline
        tabIndex={-1}
        className="aspect-video w-full rounded-lg bg-muted"
      />
      {supported && (
        <Button variant="outline" onClick={toggle}>
          <PictureInPicture2Icon />
          {active ? "Back to the page" : "Keep it in sight"}
        </Button>
      )}
      <p className="text-muted-foreground text-sm">
        Go on in another tab and still see the time. Without a button this browser has no small
        window for the videos of a page.
      </p>
    </div>
  );
}
