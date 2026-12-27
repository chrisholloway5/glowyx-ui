"use client";

import { ClipFeed, ClipFeedItem, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: poster="/fog.jpg". */
const draw = (from: string, to: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 360 640"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><path fill="url(#a)" d="M0 0h360v640H0z"/>${shapes}</svg>`,
  )}`;

/** Yours is a file: captions={[{ src: "/rope.en.vtt", srcLang: "en", label: "English" }]}. */
const write = (...lines: string[]) => [
  {
    src: `data:text/vtt,${encodeURIComponent(
      [
        "WEBVTT",
        ...lines.map((line, i) => `00:0${i * 3}.000 --> 00:0${i * 3 + 3}.000\n${line}`),
      ].join("\n\n"),
    )}`,
    srcLang: "en",
    label: "English",
  },
];

const clips = [
  {
    id: "rope",
    title: "Coil a rope so that it never tangles",
    captions: write(
      "Hold the end in your left hand.",
      "Give each turn half a twist.",
      "It lies flat, and runs out free.",
    ),
    poster: draw(
      "#8a5f3f",
      "#6a4329",
      '<path stroke="#4f301c" stroke-width="3" d="M0 96h360M0 212h360M0 328h360M0 444h360M0 560h360"/><g fill="none" stroke-linecap="round"><g stroke="#3a2413" stroke-width="30" opacity=".35"><circle cx="186" cy="306" r="112"/></g><g stroke="#e9d3a4" stroke-width="23"><circle cx="180" cy="294" r="112"/><circle cx="180" cy="294" r="84"/><circle cx="180" cy="294" r="56"/><circle cx="180" cy="294" r="28"/><path d="M292 296q6 130-80 180t-250 52"/></g><g stroke="#b7955c" stroke-width="3" stroke-dasharray="3 15"><circle cx="180" cy="294" r="112"/><circle cx="180" cy="294" r="84"/><circle cx="180" cy="294" r="56"/><circle cx="180" cy="294" r="28"/><path d="M292 296q6 130-80 180t-250 52"/></g></g><circle cx="180" cy="294" r="14" fill="#e9d3a4"/>',
    ),
  },
  {
    id: "bread",
    title: "Why our bread is out at six",
    captions: write(
      "The boats come in at half past five.",
      "They have been out all night.",
      "So the first loaves are for them.",
    ),
    poster: draw(
      "#f0c98d",
      "#d58a52",
      '<path fill="#8c4c2b" d="M0 430h360v210H0z"/><path fill="#a9623a" d="M0 430h360v16H0z"/><path fill="#5b2f1a" opacity=".35" d="M52 452q130 34 262 0v14q-130 30-262 0z"/><path fill="#b8662c" d="M50 440q-22-122 130-126t130 126q-130 34-260 0z"/><path fill="#d98a3f" d="M66 420q-8-90 114-92t114 92q-114 22-228 0z"/><g fill="none" stroke="#fbe6bd" stroke-width="11" stroke-linecap="round"><path d="M112 352q10 26 2 56M158 338q10 32 2 74M204 338q10 32 2 74M250 352q8 26 0 56"/></g><g fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".55"><path d="M136 282q-18-26 0-52t0-52M188 270q-18-26 0-52t0-52M238 282q-18-26 0-52t0-52"/></g>',
    ),
  },
];

/** Nine seconds of the sea in place of the voice, made here so that nothing has to be loaded. Yours are films: src="/fog.mp4". */
function makeSound() {
  const samples = Uint8Array.from(
    { length: 72_000 },
    (_, i) => 128 + (Math.random() - 0.5) * (24 + 20 * Math.sin(i / 9000)),
  );
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

export default function ClipFeedCaptions() {
  const [sound] = useState(makeSound);
  const src = useObjectUrl(sound);

  return (
    <ClipFeed label="Two minutes at the harbour" className="h-[40rem]">
      {clips.map(({ id, title, captions, poster }) => (
        <ClipFeedItem
          key={id}
          value={id}
          label={title}
          src={src}
          poster={poster}
          captions={captions}
        >
          <p>{title}</p>
        </ClipFeedItem>
      ))}
    </ClipFeed>
  );
}
