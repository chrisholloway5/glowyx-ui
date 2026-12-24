"use client";

import { Button, formatDuration, useAudioLevel, useNow, useVoiceRecorder } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const LIMIT = 60_000;
const clock = (time: number) => formatDuration(Math.floor(time / 1000), { style: "clock" });

export default function UseVoiceRecorderPause() {
  const [message, setMessage] = useState("Up to one minute. You can pause in between.");
  const recorder = useVoiceRecorder({
    maxDuration: LIMIT,
    onComplete: (sound, { duration }) =>
      setMessage(`Saved ${clock(duration)}, ${Math.ceil(sound.size / 1024)} KB.`),
  });
  const { state, stream, startedAt, pausedAt } = recorder;

  // startedAt moves on with each pause, so this is the time without them.
  const now = useNow({ every: "second", paused: state !== "recording" });
  const time = startedAt === null ? 0 : Math.max(0, (pausedAt ?? now ?? startedAt) - startedAt);

  const level = useAudioLevel(stream, { active: state === "recording" });
  const bar = useRef<HTMLDivElement>(null);
  useEffect(
    () => level.subscribe((loudness) => bar.current?.style.setProperty("scale", `${loudness} 1`)),
    [level],
  );

  const isOn = state === "recording" || state === "paused";
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="flex items-center gap-4">
        <span className="font-medium text-lg tabular-nums">{clock(time)}</span>
        <div
          aria-hidden="true"
          className="h-2 flex-1 overflow-hidden rounded-full bg-muted forced-colors:border"
        >
          <div
            ref={bar}
            className="size-full origin-left rounded-full bg-primary rtl:origin-right forced-colors:bg-[Highlight]"
            style={{ scale: "0 1" }}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {/* Start, Pause and Go on are one button, so that the focus stays on it. */}
        <Button
          onClick={
            state === "recording"
              ? recorder.pause
              : state === "paused"
                ? recorder.resume
                : recorder.start
          }
        >
          {state === "recording" ? "Pause" : state === "paused" ? "Go on" : "Start"}
        </Button>
        <Button variant="outline" focusableWhenDisabled disabled={!isOn} onClick={recorder.stop}>
          Save
        </Button>
        <Button variant="ghost" focusableWhenDisabled disabled={!isOn} onClick={recorder.cancel}>
          Throw away
        </Button>
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {state === "error"
          ? "We can't record. Check that a microphone is there and allowed."
          : state === "asking"
            ? "Allow the microphone to begin."
            : state === "paused"
              ? "Paused."
              : state === "recording"
                ? "Recording."
                : message}
      </p>
    </div>
  );
}
