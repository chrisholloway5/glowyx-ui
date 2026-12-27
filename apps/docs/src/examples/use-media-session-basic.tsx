"use client";

import { Button, useMediaSession } from "glowyx-ui";
import { PauseIcon, PlayIcon, SkipBackIcon, SkipForwardIcon } from "lucide-react";
import { useRef, useState } from "react";

const songs = ["Low Tide", "Night Bus"] as const;

/** Sixty seconds of the sea, made here so that nothing has to be loaded. Yours is a file. */
function makeSound() {
  const samples = Uint8Array.from(
    { length: 480_000 },
    (_, i) => 128 + (Math.random() - 0.5) * (30 + 25 * Math.sin(i / 9000)),
  );
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

let address: string | undefined;

export default function UseMediaSessionBasic() {
  const audio = useRef<HTMLAudioElement>(null);

  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const title = songs[at] ?? songs[0];

  const play = () => {
    if (!audio.current) return;
    address ??= URL.createObjectURL(makeSound());
    if (audio.current.src !== address) audio.current.src = address;
    // In the press itself, or Safari refuses. It says no as well when somebody pauses at once.
    audio.current.play().catch(() => {});
  };
  const pause = () => audio.current?.pause();
  const seek = (seconds: number) => {
    if (audio.current) audio.current.currentTime = seconds;
  };
  const go = (step: number) => {
    setAt((at + step + songs.length) % songs.length);
    seek(0);
  };

  useMediaSession({
    track: { title, artist: "Mara Lindqvist" },
    playing,
    position,
    duration: 60,
    onPlay: play,
    onPause: pause,
    onNext: () => go(1),
    onPrevious: () => go(-1),
    onSeek: seek,
  });

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-lg border border-border bg-card p-6">
      {/* biome-ignore lint/a11y/useMediaCaption: the sea says nothing */}
      <audio
        ref={audio}
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setPosition(Math.floor(event.currentTarget.currentTime))}
      />
      {/* Next and Previous leave the focus where it is, so the new title is said. */}
      <div role="status" className="text-center">
        <p className="font-medium">{title}</p>
        <p className="text-muted-foreground text-sm">Mara Lindqvist</p>
      </div>
      <div className="flex gap-2">
        <Button size="icon" variant="ghost" aria-label="Previous song" onClick={() => go(-1)}>
          <SkipBackIcon className="rtl:-scale-x-100" />
        </Button>
        <Button
          size="icon"
          aria-label={playing ? "Pause" : "Play"}
          onClick={playing ? pause : play}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </Button>
        <Button size="icon" variant="ghost" aria-label="Next song" onClick={() => go(1)}>
          <SkipForwardIcon className="rtl:-scale-x-100" />
        </Button>
      </div>
      <p className="text-center text-muted-foreground text-sm">
        Play it, then lock your phone or use the media keys of your keyboard.
      </p>
    </div>
  );
}
