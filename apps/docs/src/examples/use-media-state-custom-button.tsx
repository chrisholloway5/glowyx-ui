"use client";

import { Button, createMediaStore, useMediaState, useMediaTime, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

// Outside the components: whoever imports it can play the sound and see whether it plays.
const player = createMediaStore();

/** Thirty seconds of the sea, made here so that nothing has to be loaded. Yours is a file: src="/sea.mp3". */
function makeSound() {
  const samples = Uint8Array.from(
    { length: 240_000 },
    (_, i) => 128 + (Math.random() - 0.5) * (30 + 25 * Math.sin(i / 9000)),
  );
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

function PlayButton({ name }: { name?: string }) {
  const paused = useMediaState(player, (state) => state.paused);
  const word = paused ? "Listen" : "Pause";
  return (
    <Button
      variant="outline"
      size="sm"
      aria-label={name && `${word}: ${name}`}
      onClick={player.actions.toggle}
    >
      {word}
    </Button>
  );
}

function NowPlaying() {
  const time = useMediaTime(player);
  const paused = useMediaState(player, (state) => state.paused);
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted p-3">
      <p className="min-w-0 text-sm">
        {paused ? "Paused" : "Playing"} <span className="tabular-nums">at {time} s</span>
      </p>
      <PlayButton />
    </div>
  );
}

export default function UseMediaStateCustomButton() {
  const [sound] = useState(makeSound);

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h3 className="min-w-0 font-medium">Waves at Saltmere, at dawn</h3>
        <PlayButton name="Waves at Saltmere, at dawn" />
      </div>
      {/* biome-ignore lint/a11y/useMediaCaption: the sea says nothing that could be written down. */}
      <audio ref={player.attach} src={useObjectUrl(sound)} />
      <NowPlaying />
    </div>
  );
}
