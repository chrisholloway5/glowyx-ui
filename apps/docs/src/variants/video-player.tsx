"use client";

import { createMediaStore, type MediaStore, VideoPlayer } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type videoPlayer from "../content/items/video-player.ts";

type Look = CombinationOf<typeof videoPlayer>;

const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#1d2b53"/><stop offset=".7" stop-color="#c9738a"/><stop offset="1" stop-color="#f7c59f"/></linearGradient></defs><path fill="url(#s)" d="M0 0h960v340H0z"/><circle cx="640" cy="300" r="46" fill="#ffe9c4"/><path fill="#2c3f73" d="M0 340h960v200H0z"/><path fill="#ffe9c4" opacity=".5" d="M580 356h120v6H580zM560 380h160v6H560zM600 406h80v6h-80z"/><path fill="#16203f" d="M0 340l120-70 90 40 110-90 160 120z"/><path fill="#f7f1e6" d="M300 300l70 110H300z"/><path fill="#e2684a" d="M290 320l-50 90h50z"/><path fill="#0f1730" d="M220 420h180l-26 40H244z"/></svg>',
)}`;

/** Stands still in one state, so that no file has to be loaded for a look at it. */
function stillStore(state: Look["state"]): MediaStore {
  const store = createMediaStore();
  const look = {
    ...store.getState(),
    paused: state !== "playing" && state !== "waiting",
    waiting: state === "waiting",
    ended: state === "ended",
    time: state === "poster" ? 0 : state === "ended" ? 214 : 83,
    duration: 214,
    buffered: [{ start: 0, end: 140 }],
    volume: 0.7,
    error: state === "error" ? ("network" as const) : null,
  };
  return { ...store, attach: () => {}, getState: () => look };
}

export default function VideoPlayerVariant({ controls, size, state }: Look) {
  const [store] = useState(() => stillStore(state));

  return (
    <VideoPlayer
      controls={controls}
      size={size}
      store={store}
      label="The harbour"
      poster={picture}
      preload="none"
      // A server knows of no film yet, so until React is there this alone tells them apart.
      data-state={state}
      className="w-80 max-w-full"
    />
  );
}
