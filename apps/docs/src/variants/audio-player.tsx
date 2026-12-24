"use client";

import { AudioPlayer, createMediaStore, type MediaStore } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type audioPlayer from "../content/items/audio-player.ts";

type Look = CombinationOf<typeof audioPlayer>;

const cover = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><path fill="#f4a261" d="M0 0h400v400H0z"/><circle cx="200" cy="190" r="90" fill="#ffe8c7"/><path fill="#d1495b" d="M0 230q100-50 200 0t200 0v170H0z"/><path fill="#8c2f45" d="M0 300q100-40 200 0t200 0v100H0z"/></svg>',
)}`;

const peaks = Array.from(
  { length: 60 },
  (_, i) => 0.1 + 0.8 * Math.abs(Math.sin(i / 2.7) * Math.sin(i / 7 + 1)),
);

/** Stands still in one state, so that no file has to be loaded for a look at it. */
function stillStore(state: Look["state"]): MediaStore {
  const store = createMediaStore();
  const look = {
    ...store.getState(),
    paused: state === "paused" || state === "error",
    waiting: state === "waiting",
    time: 83,
    duration: 214,
    volume: 0.7,
    error: state === "error" ? ("network" as const) : null,
  };
  return { ...store, attach: () => {}, getState: () => look };
}

export default function AudioPlayerVariant({ layout, size, seek, state }: Look) {
  const [store] = useState(() => stillStore(state));

  return (
    <AudioPlayer
      layout={layout}
      size={size}
      seek={seek}
      store={store}
      label="Low Tide"
      subtitle="Mara Lindqvist"
      cover={{ src: cover, alt: "" }}
      peaks={peaks}
      duration={214}
      // None of them may pause another, or take the system's media panel.
      group={undefined}
      // A server knows of no recording yet, so until React is there this alone tells them apart.
      data-state={state}
      className="w-80 max-w-full"
    />
  );
}
