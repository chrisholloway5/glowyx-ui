"use client";

import { Button, createMediaStore, useMediaState, useMediaTime, useObjectUrl } from "glowyx-ui";
import { Pause, Play } from "lucide-react";
import { useState } from "react";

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

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export default function UseMediaStateBasic() {
  const [sound] = useState(makeSound);
  const [store] = useState(createMediaStore);
  const paused = useMediaState(store, (state) => state.paused);
  const duration = useMediaState(store, (state) => state.duration);
  const time = useMediaTime(store);

  return (
    <div className="flex items-center gap-4">
      {/* biome-ignore lint/a11y/useMediaCaption: the sea says nothing that could be written down. */}
      <audio ref={store.attach} src={useObjectUrl(sound)} />
      <Button onClick={store.actions.toggle}>
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        {paused ? "Play the sea" : "Pause the sea"}
      </Button>
      <p className="text-muted-foreground text-sm tabular-nums">
        {clock(time)} of {duration === null ? "–:––" : clock(duration)}
      </p>
    </div>
  );
}
