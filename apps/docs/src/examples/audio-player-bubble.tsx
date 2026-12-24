"use client";

import { AudioPlayer, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

/** How loud each part is. Yours come from audioPeaks, or from your server. */
const speech = (seed: number) =>
  Array.from({ length: 60 }, (_, i) => {
    const word = Math.sin(i / 2.7 + seed) * Math.sin(i / 7 + seed * 2);
    return Math.abs(word) * 0.8 + 0.08 + (((i * 7919 + seed * 31) % 13) / 13) * 0.12;
  });

/** A quiet hum, made here so that nothing has to be loaded. Yours is a file: src="/voice.webm". */
function makeSound(seconds: number) {
  const samples = Uint8Array.from(
    { length: seconds * 8000 },
    (_, i) => 128 + 18 * Math.sin(i / 9) * Math.sin(i / 1700) ** 2,
  );
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

export default function AudioPlayerBubble() {
  const [theirs] = useState(() => makeSound(14));
  const [ours] = useState(() => makeSound(6));

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <AudioPlayer
        layout="bubble"
        label="Voice message from Joren, 9:41"
        src={useObjectUrl(theirs)}
        duration={14}
        peaks={speech(1)}
        className="w-5/6"
      />
      <AudioPlayer
        layout="bubble"
        label="Your voice message, 9:43"
        src={useObjectUrl(ours)}
        duration={6}
        peaks={speech(4)}
        className="w-5/6 self-end bg-primary text-primary-foreground"
      />
    </div>
  );
}
