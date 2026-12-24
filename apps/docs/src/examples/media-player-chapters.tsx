"use client";

import {
  Button,
  createMediaStore,
  MediaControls,
  MediaElement,
  MediaPlay,
  MediaPlayer,
  MediaSeek,
  MediaTime,
  MediaTitle,
  useMediaState,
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

const chapters = [
  { start: 0, text: "Before dawn" },
  { start: 24, text: "The first boats" },
  { start: 61, text: "Gulls over the pier" },
];

export default function MediaPlayerChapters() {
  const [sound] = useState(makeSound);
  const [store] = useState(createMediaStore);
  const now = useMediaState(
    store,
    ({ time }) => chapters.filter((chapter) => chapter.start <= time).length - 1,
  );

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <MediaPlayer
        label="A morning at Saltmere"
        surface="card"
        store={store}
        chapters={chapters}
        duration={90}
      >
        <MediaElement kind="audio" src={useObjectUrl(sound)} />
        <MediaControls>
          <MediaPlay variant="default" />
          <MediaTitle />
          <MediaTime />
          <MediaSeek className="basis-full" />
        </MediaControls>
      </MediaPlayer>
      <ol aria-label="Chapters" className="flex flex-col gap-1">
        {chapters.map((chapter, index) => (
          <li key={chapter.start}>
            <Button
              variant="ghost"
              className="w-full justify-start aria-[current=true]:bg-muted forced-colors:aria-[current=true]:border-[Highlight]"
              aria-current={index === now}
              onClick={() => store.actions.seek(chapter.start)}
            >
              {chapter.text}
            </Button>
          </li>
        ))}
      </ol>
    </div>
  );
}
