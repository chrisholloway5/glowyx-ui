"use client";

import { Button, type ScreenShareStatus, useScreenShare } from "glowyx-ui";
import { MonitorIcon, MonitorOffIcon } from "lucide-react";
import { useEffect, useRef } from "react";

const words: Record<ScreenShareStatus, string> = {
  idle: "Nothing is shared.",
  asking: "Choose a screen, a window or a tab.",
  sharing: "Your screen is shared, here only with yourself.",
  refused: "Nothing was chosen, so nothing is shared.",
  unavailable: "This browser can't share a screen. Try it on a computer.",
  failed: "Something went wrong. Please try again.",
};

export default function UseScreenShareBasic() {
  const video = useRef<HTMLVideoElement>(null);
  const { status, stream, start, stop } = useScreenShare();

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <video
        tabIndex={-1}
        ref={video}
        aria-label="Your screen"
        autoPlay
        muted
        playsInline
        className="aspect-video w-full rounded-lg border border-border bg-muted object-contain"
      />
      <p role="status" className="text-muted-foreground text-sm">
        {words[status]}
      </p>
      {status !== "unavailable" && (
        <Button variant="outline" onClick={stream ? stop : start}>
          {stream ? <MonitorOffIcon /> : <MonitorIcon />}
          {stream ? "Stop sharing" : "Share your screen"}
        </Button>
      )}
    </div>
  );
}
