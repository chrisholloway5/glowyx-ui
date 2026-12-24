"use client";

import {
  createMediaStore,
  MediaChapters,
  type MediaCue,
  useObjectUrl,
  VideoPlayer,
} from "glowyx-ui";
import { useState } from "react";

/** One picture for each part of the lesson. Yours is a file of thumbnails, read by parseVtt. */
const step = (colour: string, rope: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><path fill="${colour}" d="M0 0h960v540H0z"/><path fill="none" stroke="#00000033" stroke-width="34" stroke-linecap="round" d="${rope}" transform="translate(6 14)"/><path fill="none" stroke="#f3e3c3" stroke-width="30" stroke-linecap="round" d="${rope}"/><path fill="none" stroke="#c2a26b" stroke-width="30" stroke-dasharray="3 19" d="${rope}"/></svg>`,
  )}`;

const lesson = [
  { start: 0, text: "The rope", picture: step("#274060", "M120 300q180-90 360 0t360 0") },
  {
    start: 30,
    text: "A loop around the post",
    picture: step("#335c67", "M120 380H480a110 110 0 1 0-110-110V460"),
  },
  {
    start: 65,
    text: "Under, over and tight",
    picture: step("#6d3b47", "M120 200q240 0 360 80t360 60M120 360q240 0 360-80t360-100"),
  },
];

const chapters = lesson.map(({ start, text }) => ({ start, text }));
const thumbnails: MediaCue[] = lesson.map(({ start, picture }, i) => ({
  id: String(i),
  start,
  end: lesson[i + 1]?.start ?? 90,
  text: picture,
}));

/**
 * Ninety seconds of the sea under a still picture, made here so that nothing has to be loaded. Yours is
 * a film: src="/harbour.mp4".
 */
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

export default function VideoPlayerChapters() {
  const [sound] = useState(makeSound);
  // The list stands beside the player and not in it, so both get the same store.
  const [store] = useState(createMediaStore);

  return (
    <div className="@container w-full max-w-3xl">
      <div className="flex @2xl:flex-row flex-col gap-4">
        <VideoPlayer
          label="Tying a boat to a post"
          src={useObjectUrl(sound)}
          poster={lesson[0]?.picture}
          store={store}
          chapters={chapters}
          thumbnails={thumbnails}
          className="@2xl:flex-1"
        />
        <MediaChapters
          store={store}
          chapters={chapters}
          thumbnails={thumbnails}
          className="@2xl:w-64 shrink-0"
        />
      </div>
    </div>
  );
}
