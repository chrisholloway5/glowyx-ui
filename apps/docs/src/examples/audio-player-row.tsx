"use client";

import { AudioPlayer, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

/** Ninety seconds of the sea, made here so that nothing has to be loaded. Yours is a file: src="/nets.mp3". */
function makeSound() {
  const samples = Uint8Array.from(
    { length: 720_000 },
    (_, i) => 128 + (Math.random() - 0.5) * (30 + 25 * Math.sin(i / 9000)),
  );
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

export default function AudioPlayerRow() {
  const [sound] = useState(makeSound);

  return (
    <AudioPlayer
      label="From nets to radios"
      subtitle="Harbour Radio, episode 12"
      src={useObjectUrl(sound)}
      // Known from your data: the file isn't asked for before somebody presses play.
      duration={90}
      className="max-w-lg"
    />
  );
}
