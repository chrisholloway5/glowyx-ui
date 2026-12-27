"use client";

import { ImageGallery, type ImageGalleryItem, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours are files. */
const draw = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900">${shapes}</svg>`,
  )}`;
const box =
  '<path fill="#e8ddc9" d="M0 0h1200v900H0z"/><path fill="#7a4e2f" d="M300 380h600v320H300z"/>';
const closed = draw(
  `${box}<path fill="#94623d" d="M280 320h640v80H280z"/><circle cx="600" cy="420" r="20" fill="#e2b04a"/>`,
);
const open = draw(
  `${box}<path fill="#94623d" d="M300 120h600v200H300z"/><path fill="#5c3820" d="M320 340h560v50H320z"/><path fill="#e2b04a" d="M560 240h80v130h-80z"/><path fill="#fff" d="M590 170q60 20 30 80h-40q-30-50 10-80z"/>`,
);
const key = draw(
  '<path fill="#e8ddc9" d="M0 0h1200v900H0z"/><path fill="none" stroke="#b98a2f" stroke-width="50" d="M430 450a120 120 0 1 1-240 0 120 120 0 0 1 240 0h500v130M790 450v100"/>',
);

/** Four seconds of a tune, made here so that nothing has to be loaded. Yours is a film: "/box.mp4". */
function makeTune() {
  const notes = [784, 988, 1175, 1568, 1175, 988, 784, 1175];
  const samples = Uint8Array.from({ length: 32_000 }, (_, i) => {
    const time = i / 8000;
    const fade = Math.exp(-6 * (time % 0.5));
    return 128 + 50 * fade * Math.sin(time * 2 * Math.PI * (notes[Math.floor(time * 2)] ?? 0));
  });
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

export default function ImageGalleryWithVideo() {
  const [tune] = useState(makeTune);
  const items: ImageGalleryItem[] = [
    { src: closed, alt: "A wooden music box, closed", label: "Closed" },
    { src: open, alt: "The open box, with a dancer in it", label: "Open" },
    {
      type: "video",
      src: useObjectUrl(tune) ?? "",
      poster: open,
      alt: "The music box playing its tune",
      label: "Its tune",
    },
    { src: key, alt: "The brass key that winds it", label: "Key" },
  ];

  return (
    <ImageGallery
      label="Music box"
      items={items}
      ratio={4 / 3}
      fit="cover"
      mobileThumbnails
      className="w-full max-w-md"
    />
  );
}
