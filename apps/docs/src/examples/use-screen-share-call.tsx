"use client";

import { Button, useScreenShare } from "glowyx-ui";
import { MonitorIcon, MonitorOffIcon, UserIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function UseScreenShareCall() {
  const video = useRef<HTMLVideoElement>(null);
  const [word, setWord] = useState("");
  const { status, stream, start, stop } = useScreenShare({
    audio: true,
    onEnd: () => setWord("You ended it in the bar of the browser. The others see you again."),
  });

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="grid aspect-video place-items-center overflow-hidden rounded-lg border border-border bg-muted">
        {stream ? (
          <video
            tabIndex={-1}
            ref={video}
            aria-label="Your screen, as the others see it"
            autoPlay
            muted
            playsInline
            className="size-full object-contain"
          />
        ) : (
          <UserIcon className="size-12 text-muted-foreground" />
        )}
      </div>
      <Button
        className="self-center"
        variant={stream ? "destructive" : "outline"}
        disabled={status === "unavailable"}
        onClick={async () => {
          if (stream) {
            stop();
            setWord("The others see you again.");
          } else {
            const isShared = await start();
            setWord(isShared ? "The others see your screen." : "Your screen isn't shared.");
          }
        }}
      >
        {stream ? <MonitorOffIcon /> : <MonitorIcon />}
        {stream ? "Stop sharing" : "Share your screen"}
      </Button>
      <p role="status" className="min-h-5 text-center text-muted-foreground text-sm">
        {status === "unavailable" ? "This browser can't share a screen." : word}
      </p>
    </div>
  );
}
