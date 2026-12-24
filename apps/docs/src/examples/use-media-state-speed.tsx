"use client";

import {
  Button,
  createMediaStore,
  Toggle,
  ToggleGroup,
  useMediaState,
  useObjectUrl,
} from "glowyx-ui";
import { useState } from "react";

const speeds = [0.75, 1, 1.5, 2];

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

export default function UseMediaStateSpeed() {
  const [sound] = useState(makeSound);
  const [store] = useState(createMediaStore);
  // Several answers in one object: it renders only when one of them changes.
  const { paused, rate } = useMediaState(store, ({ paused, rate }) => ({ paused, rate }));

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {/* biome-ignore lint/a11y/useMediaCaption: the sea says nothing that could be written down. */}
      <audio ref={store.attach} src={useObjectUrl(sound)} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={store.actions.toggle}>{paused ? "Play" : "Pause"}</Button>
        <Button variant="outline" onClick={() => store.actions.seekBy(-15)}>
          Back 15 seconds
        </Button>
      </div>
      <ToggleGroup
        aria-label="Speed"
        value={[String(rate)]}
        onValueChange={([next]) => next && store.actions.setRate(Number(next))}
      >
        {speeds.map((speed) => (
          <Toggle key={speed} value={String(speed)}>
            {speed}×
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}
