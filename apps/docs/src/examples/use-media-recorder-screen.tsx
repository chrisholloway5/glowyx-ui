"use client";

import { Button, formatBytes, formatElapsed, useElapsed, useMediaRecorder } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const messages = {
  unsupported: "This browser can't record.",
  "no-track": "The sharing had already ended.",
  failed: "The recording broke off.",
};

export default function UseMediaRecorderScreen() {
  const [message, setMessage] = useState("");
  const screen = useRef<MediaStream | null>(null);
  const endSharing = () => {
    for (const track of screen.current?.getTracks() ?? []) track.stop();
  };
  const { state, error, startedAt, pausedAt, start, pause, resume, stop } = useMediaRecorder({
    type: "video/mp4",
    onComplete: (film, { duration, type }) => {
      endSharing();
      const seconds = Math.round(duration / 1000);
      const kind = type.startsWith("video/mp4") ? "MP4" : "WebM";
      setMessage(`${kind}, ${seconds} s, ${formatBytes(film.size, { locale: "en" })}.`);
    },
  });
  const isOn = state === "recording" || state === "paused";
  const elapsed = useElapsed(startedAt, { endedAt: pausedAt });

  // The sharing would go on after the page has moved on.
  useEffect(() => {
    return () => {
      for (const track of screen.current?.getTracks() ?? []) track.stop();
    };
  }, []);

  const share = async () => {
    setMessage("");
    try {
      screen.current = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    } catch {
      setMessage("Nothing was shared, so nothing is recorded.");
      return;
    }
    if (!start(screen.current)) endSharing();
  };

  return (
    <div className="flex flex-col items-start gap-3">
      <div className="flex items-center gap-2">
        <Button variant={isOn ? "destructive" : "default"} onClick={isOn ? stop : share}>
          {isOn ? "Stop" : "Record the screen"}
        </Button>
        {isOn && (
          <Button variant="outline" onClick={state === "paused" ? resume : pause}>
            {state === "paused" ? "Go on" : "Pause"}
          </Button>
        )}
        {isOn && elapsed !== null && (
          <span className="text-sm tabular-nums">{formatElapsed(elapsed)}</span>
        )}
      </div>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {error ? messages[error] : isOn ? (pausedAt ? "Paused." : "It records.") : message}
      </p>
    </div>
  );
}
