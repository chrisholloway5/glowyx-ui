"use client";

import { AudioPlayer, Button, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

// Drawings in the page's own code, so that nothing has to be loaded here. Yours are addresses.
const cover = (drawing: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">${drawing}</svg>`)}`;

const songs = [
  {
    title: "Night Bus",
    artist: "Osei & Daughters",
    cover: cover(
      '<path fill="#1d1b4c" d="M0 0h400v400H0z"/><circle cx="300" cy="90" r="38" fill="#f6f1ff"/><path fill="#6a5acd" d="M0 260h400v140H0z"/><rect x="60" y="170" width="250" height="130" rx="22" fill="#8f7cf0"/><path fill="#fff3b0" d="M80 192h60v46H80zM155 192h60v46h-60zM230 192h60v46h-60z"/><circle cx="115" cy="302" r="24" fill="#0e0d2a"/><circle cx="255" cy="302" r="24" fill="#0e0d2a"/>',
    ),
  },
  {
    title: "Paper Forest",
    artist: "The Quiet Hours",
    cover: cover(
      '<path fill="#bfe3cf" d="M0 0h400v400H0z"/><path fill="#5aa37f" d="M60 400L150 120l90 280zM200 400l80-230 80 230z"/><path fill="#1f5f47" d="M-20 400L70 200l90 200zM120 400l95-210 95 210zM280 400l80-170 80 170z"/>',
    ),
  },
  {
    title: "Low Tide",
    artist: "Mara Lindqvist",
    cover: cover(
      '<path fill="#f4a261" d="M0 0h400v400H0z"/><circle cx="200" cy="190" r="90" fill="#ffe8c7"/><path fill="#d1495b" d="M0 230q100-50 200 0t200 0v170H0z"/><path fill="#8c2f45" d="M0 300q100-40 200 0t200 0v100H0z"/>',
    ),
  },
] as const;

/** Ninety seconds of the sea, made here so that nothing has to be loaded. Yours is a file: src="/night-bus.mp3". */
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

export default function AudioPlayerBar() {
  const [sounds] = useState(() => songs.map(makeSound));
  const [at, setAt] = useState(0);
  const [page, setPage] = useState<"Library" | "Radio">("Library");
  const song = songs[at] ?? songs[0];
  const go = (by: number) => setAt((at + by + songs.length) % songs.length);

  return (
    <div className="flex h-96 w-full flex-col overflow-hidden rounded-xl border border-border bg-background">
      {/* The pages change. The player stands beside them and goes on: in your app's layout. */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
        <div className="flex gap-2">
          {(["Library", "Radio"] as const).map((name) => (
            <Button
              key={name}
              size="sm"
              variant={name === page ? "secondary" : "ghost"}
              aria-pressed={name === page}
              onClick={() => setPage(name)}
            >
              {name}
            </Button>
          ))}
        </div>
        <h3 className="font-semibold text-lg">{page}</h3>
        <p className="text-muted-foreground text-sm">
          {page === "Library"
            ? "Three songs, all of them made of the sea."
            : "Nothing is on the air just now."}
        </p>
      </div>
      <AudioPlayer
        layout="bar"
        label={song.title}
        subtitle={song.artist}
        cover={{ src: song.cover, alt: "" }}
        src={useObjectUrl(sounds[at])}
        duration={90}
        onPrevious={() => go(-1)}
        onNext={() => go(1)}
        onEnded={() => go(1)}
        storageKey="docs-audio-player"
      />
    </div>
  );
}
