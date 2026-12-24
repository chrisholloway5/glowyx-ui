"use client";

import { AudioPlayer, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

/** Ninety seconds of the sea, made here so that nothing has to be loaded. Yours is a file: src="/episode-12.mp3". */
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

const episodes = [
  { title: "From nets to radios", date: "12 March", length: 90 },
  { title: "The lighthouse that nobody wanted to switch off again", date: "5 March", length: 90 },
  { title: "Salt", date: "26 February", length: 90 },
];

export default function AudioPlayerMany() {
  const [sound] = useState(makeSound);
  const src = useObjectUrl(sound);

  return (
    <ul className="flex w-full max-w-lg flex-col gap-2">
      {episodes.map(({ title, date, length }) => (
        <li key={title}>
          {/* All players are in the group "audio" by themselves: when one starts, the others pause. */}
          <AudioPlayer
            size="sm"
            label={title}
            subtitle={date}
            src={src}
            duration={length}
            download
          />
        </li>
      ))}
    </ul>
  );
}
