"use client";

import { AudioPlayer, LikeButton, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

// Drawings in the page's own code, so that nothing has to be loaded here. Yours are addresses.
const cover = (drawing: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">${drawing}</svg>`)}`;

const songs = [
  {
    title: "Low Tide",
    artist: "Mara Lindqvist",
    cover: cover(
      '<path fill="#f4a261" d="M0 0h400v400H0z"/><circle cx="200" cy="190" r="90" fill="#ffe8c7"/><path fill="#d1495b" d="M0 230q100-50 200 0t200 0v170H0z"/><path fill="#8c2f45" d="M0 300q100-40 200 0t200 0v100H0z"/>',
    ),
  },
  {
    title: "Paper Forest",
    artist: "The Quiet Hours",
    cover: cover(
      '<path fill="#bfe3cf" d="M0 0h400v400H0z"/><path fill="#5aa37f" d="M60 400L150 120l90 280zM200 400l80-230 80 230z"/><path fill="#1f5f47" d="M-20 400L70 200l90 200zM120 400l95-210 95 210zM280 400l80-170 80 170z"/>',
    ),
  },
] as const;

/** Ninety seconds of the sea, made here so that nothing has to be loaded. Yours is a file: src="/low-tide.mp3". */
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

export default function AudioPlayerCard() {
  const [sounds] = useState(() => songs.map(makeSound));
  const [at, setAt] = useState(0);
  const song = songs[at] ?? songs[0];
  const go = () => setAt((at + 1) % songs.length);

  return (
    <AudioPlayer
      layout="card"
      label={song.title}
      subtitle={song.artist}
      cover={{ src: song.cover, alt: "" }}
      tint
      src={useObjectUrl(sounds[at])}
      speeds={[]}
      onPrevious={go}
      onNext={go}
      onEnded={go}
      className="max-w-sm"
    >
      <LikeButton key={song.title} label={`Like ${song.title}`} />
    </AudioPlayer>
  );
}
