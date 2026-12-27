"use client";

import { BarsLoader, IconButton } from "glowyx-ui";
import { PauseIcon, PlayIcon } from "lucide-react";
import { useState } from "react";

const songs = [
  { title: "First Light", length: "3:12" },
  { title: "Harbour at Night", length: "4:05" },
  { title: "Paper Boats", length: "2:48" },
];

export default function BarsLoaderNowPlaying() {
  const [current, setCurrent] = useState("Harbour at Night");
  const [paused, setPaused] = useState(false);
  return (
    <ul className="w-full max-w-sm divide-y divide-border rounded-lg border border-border">
      {songs.map(({ title, length }) => {
        const chosen = title === current;
        const playing = chosen && !paused;
        return (
          <li key={title} className="flex items-center gap-3 px-3 py-2">
            <IconButton
              size="sm"
              variant="ghost"
              label={`${playing ? "Pause" : "Play"} ${title}`}
              onClick={() => {
                setCurrent(title);
                setPaused(playing);
              }}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </IconButton>
            <span className={chosen ? "min-w-0 font-medium text-primary" : "min-w-0"}>{title}</span>
            {chosen && (
              // The button's name says already whether it plays.
              <BarsLoader
                variant="level"
                size="xs"
                decorative
                paused={paused}
                className="text-primary"
              />
            )}
            <span className="ms-auto text-muted-foreground text-sm tabular-nums">{length}</span>
          </li>
        );
      })}
    </ul>
  );
}
