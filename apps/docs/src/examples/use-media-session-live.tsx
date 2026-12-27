"use client";

import { Button, useMediaSession, useObjectUrl } from "glowyx-ui";
import { PauseIcon, RadioIcon } from "lucide-react";
import { useRef, useState } from "react";

/** Ten seconds of the sea, made here so that nothing has to be loaded. Yours is a stream. */
function makeSound() {
  const samples = Uint8Array.from({ length: 80_000 }, () => 128 + (Math.random() - 0.5) * 40);
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

export default function UseMediaSessionLive() {
  const audio = useRef<HTMLAudioElement>(null);
  const [sound, setSound] = useState<Blob | null>(null);
  const src = useObjectUrl(sound);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    if (sound) audio.current?.play();
    else setSound(makeSound());
  };
  const pause = () => audio.current?.pause();

  // Without a duration the lock screen has no bar and no way to skip.
  useMediaSession({
    track: { title: "Harbour Radio", artist: "Live from the pier" },
    playing,
    onPlay: play,
    onPause: pause,
  });

  return (
    <div className="flex w-full max-w-sm items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
      {/* biome-ignore lint/a11y/useMediaCaption: the sea says nothing */}
      <audio
        ref={audio}
        src={src ?? undefined}
        autoPlay
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <div>
        <p className="font-medium text-sm">Harbour Radio</p>
        <p className="text-muted-foreground text-sm">Live from the pier</p>
      </div>
      <Button size="sm" onClick={playing ? pause : play}>
        {playing ? <PauseIcon /> : <RadioIcon />}
        {playing ? "Pause" : "Listen"}
      </Button>
    </div>
  );
}
