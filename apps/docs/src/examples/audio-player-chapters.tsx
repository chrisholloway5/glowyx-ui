"use client";

import { AudioPlayer, createMediaStore, MediaChapters, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

/** Two minutes of the sea, made here so that nothing has to be loaded. Yours is a file: src="/talk.mp3". */
function makeSound() {
  const samples = Uint8Array.from(
    { length: 960_000 },
    (_, i) => 128 + (Math.random() - 0.5) * (30 + 25 * Math.sin(i / 9000)),
  );
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

const chapters = [
  { start: 0, text: "Why boats still carry paper" },
  { start: 24, text: "Reading a chart in the dark" },
  { start: 61, text: "The day the satellites went quiet" },
  { start: 98, text: "Questions from the pier" },
];

export default function AudioPlayerChapters() {
  const [sound] = useState(makeSound);
  // The list stands beside the player and not in it, so both get the same store.
  const [store] = useState(createMediaStore);

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <AudioPlayer
        label="A chart, a pencil and a lamp"
        subtitle="Evening talk at the harbour school"
        src={useObjectUrl(sound)}
        duration={120}
        chapters={chapters}
        store={store}
        skip={15}
        speeds={[1, 1.25, 1.5, 2]}
      />
      <MediaChapters store={store} chapters={chapters} />
    </div>
  );
}
