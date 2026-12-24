"use client";

import {
  CopyButton,
  createMediaStore,
  MediaControls,
  MediaElement,
  MediaPlay,
  MediaPlayer,
  MediaSeek,
  MediaTime,
  MediaTitle,
  Transcript,
  TranscriptSearch,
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

const cues = [
  {
    id: "1",
    speaker: "Mara",
    start: 0,
    end: 6,
    text: "Welcome back. Today I am on the pier with Joren, who repairs nets.",
  },
  { id: "2", speaker: "Joren", start: 6, end: 9, text: "Nets, and radios. Mostly radios now." },
  { id: "3", speaker: "Mara", start: 9, end: 14, text: "How does one get from nets to radios?" },
  {
    id: "4",
    speaker: "Joren",
    start: 14,
    end: 22,
    text: "Slowly. The old café by the slipway had one that nobody could fix.",
  },
  {
    id: "5",
    speaker: "Joren",
    start: 22,
    end: 30,
    text: "I took it home for a winter, and in spring it played again.",
  },
  { id: "6", speaker: "Mara", start: 31, end: 35, text: "And then the whole harbour came?" },
  {
    id: "7",
    speaker: "Joren",
    start: 35,
    end: 46,
    text: "First the café, then the harbour office, then everybody’s grandmother.",
  },
  {
    id: "8",
    speaker: "Mara",
    start: 47,
    end: 56,
    text: "Which one was the hardest to bring back?",
  },
  {
    id: "9",
    speaker: "Joren",
    start: 56,
    end: 70,
    text: "My father’s. It had been under water for a week, and he wanted the same crackle as before.",
  },
];

export default function TranscriptPodcast() {
  const [sound] = useState(makeSound);
  const [store] = useState(createMediaStore);

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <MediaPlayer label="From nets to radios" surface="card" store={store} duration={90}>
        <MediaElement kind="audio" src={useObjectUrl(sound)} />
        <MediaControls>
          <MediaPlay variant="default" />
          <MediaTitle />
          <MediaTime />
          <MediaSeek className="basis-full" />
        </MediaControls>
      </MediaPlayer>
      <Transcript
        cues={cues}
        store={store}
        grouping="speaker"
        maxHeight="20rem"
        actions={
          <>
            <TranscriptSearch />
            <CopyButton
              value={cues.map(({ speaker, text }) => `${speaker}: ${text}`).join("\n")}
              label="Copy the transcript"
            />
          </>
        }
      />
    </div>
  );
}
