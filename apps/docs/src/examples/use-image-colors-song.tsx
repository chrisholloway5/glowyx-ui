"use client";

import { Toggle, ToggleGroup, useImageColors } from "glowyx-ui";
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
  {
    title: "Night Bus",
    artist: "Osei & Daughters",
    cover: cover(
      '<path fill="#1d1b4c" d="M0 0h400v400H0z"/><circle cx="300" cy="90" r="38" fill="#f6f1ff"/><path fill="#6a5acd" d="M0 260h400v140H0z"/><rect x="60" y="170" width="250" height="130" rx="22" fill="#8f7cf0"/><path fill="#fff3b0" d="M80 192h60v46H80zM155 192h60v46h-60zM230 192h60v46h-60z"/><circle cx="115" cy="302" r="24" fill="#0e0d2a"/><circle cx="255" cy="302" r="24" fill="#0e0d2a"/>',
    ),
  },
] as const;

export default function UseImageColorsSong() {
  const [title, setTitle] = useState<string>(songs[0].title);
  const song = songs.find((song) => song.title === title) ?? songs[0];
  const { style } = useImageColors(song.cover);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <article
        style={style}
        className="flex items-center gap-4 rounded-2xl bg-(--glowyx-image-surface) p-4 text-(--glowyx-image-ink) transition-colors duration-300"
      >
        {/* biome-ignore lint/performance/noImgElement: a framework's image component works as well. */}
        <img src={song.cover} alt="" className="size-20 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{song.title}</h3>
          <p className="truncate text-sm">{song.artist}</p>
          <div className="mt-3 h-1 rounded-full bg-(--glowyx-image-ink)/20 forced-colors:outline">
            <div className="h-full w-2/5 rounded-full bg-(--glowyx-image-color) forced-colors:bg-[Highlight]" />
          </div>
        </div>
      </article>
      <ToggleGroup
        aria-label="Song"
        size="sm"
        value={[title]}
        onValueChange={([next]) => next && setTitle(next)}
      >
        {songs.map(({ title }) => (
          <Toggle key={title} value={title}>
            {title}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}
