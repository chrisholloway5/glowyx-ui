"use client";

import {
  MediaControls,
  MediaElement,
  MediaError,
  MediaPlay,
  MediaPlayer,
  MediaSeek,
  MediaTime,
  MediaTitle,
  MediaVolume,
  useObjectUrl,
} from "glowyx-ui";
import { useState } from "react";

/** Ninety seconds of the sea, made here so that nothing has to be loaded. Yours is a file: src="/sea.mp3". */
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

export default function MediaPlayerOwnAudio() {
  const [sound] = useState(makeSound);

  return (
    <MediaPlayer label="Waves at Saltmere" surface="card" className="max-w-md">
      <MediaElement kind="audio" src={useObjectUrl(sound)} />
      <MediaControls>
        <MediaPlay variant="default" />
        <MediaTitle />
        <MediaVolume slider={false} />
        <div className="flex basis-full items-center">
          <MediaTime show="current" />
          <MediaSeek />
          <MediaTime show="remaining" />
        </div>
      </MediaControls>
      <MediaError />
    </MediaPlayer>
  );
}
