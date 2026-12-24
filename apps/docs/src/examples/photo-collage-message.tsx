"use client";

import { Button, PhotoCollage, type PhotoCollageItem } from "glowyx-ui";
import { useEffect, useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours are files: src: "/walk/1.jpg". */
const draw = (alt: string, shapes: string, width = 900, height = 600) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice">${shapes}</svg>`,
  )}`,
  alt,
  width,
  height,
});

const photos = [
  draw(
    "A red hut on the beach",
    '<path fill="#f3e4cc" d="M0 0h900v600H0z"/><path fill="#e3c293" d="M0 420h900v180H0z"/><path fill="#c4483d" d="M310 230h280v230H310z"/><path fill="#6a2f27" d="M270 240l180-130 180 130z"/><path fill="#fff3d0" d="M350 280h70v70h-70zM480 280h70v180h-70z"/>',
  ),
  draw(
    "A gull over the water",
    '<path fill="#e7eef4" d="M0 0h900v600H0z"/><path fill="#9dbfd6" d="M0 430h900v170H0z"/><path fill="none" stroke="#3a4656" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" d="M230 210c90-50 160-20 220 60 60-80 130-110 220-60"/>',
  ),
  draw(
    "Three pebbles",
    '<path fill="#efe9dd" d="M0 0h900v600H0z"/><ellipse cx="320" cy="360" rx="170" ry="110" fill="#8b9bab"/><ellipse cx="590" cy="400" rx="150" ry="90" fill="#c8b6a0"/><ellipse cx="480" cy="220" rx="130" ry="80" fill="#5f6f7e"/>',
  ),
];

export default function PhotoCollageMessage() {
  const [sent, setSent] = useState(35);
  // Yours comes from the request that sends them.
  useEffect(() => {
    if (sent >= 300) return;
    const timer = setTimeout(() => setSent(sent + 5), 200);
    return () => clearTimeout(timer);
  }, [sent]);
  const uploading: PhotoCollageItem[] = photos.map((photo, index) => ({
    ...photo,
    progress: Math.min(100, Math.max(0, sent - index * 100)),
  }));

  return (
    <div className="flex w-full max-w-sm flex-col items-end gap-2">
      <div className="w-72 max-w-full space-y-2 rounded-2xl rounded-ee-sm bg-primary p-1.5 text-primary-foreground">
        <PhotoCollage photos={uploading} label="Photos in this message" />
        <p className="px-2 pb-1 text-sm">The hut is free next weekend!</p>
      </div>
      <Button variant="ghost" size="sm" onClick={() => setSent(0)}>
        Send again
      </Button>
    </div>
  );
}
