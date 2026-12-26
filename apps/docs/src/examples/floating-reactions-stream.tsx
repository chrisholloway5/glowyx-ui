"use client";

import { FloatingReactions, type FloatingReactionsActions, IconButton } from "glowyx-ui";
import { useRef } from "react";

// A drawing that stands for your video, so that nothing has to be loaded here.
const concert = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540"><defs><linearGradient id="b" x2="0" y2="1"><stop stop-color="#1c1436"/><stop offset="1" stop-color="#4b2a6b"/></linearGradient><linearGradient id="l" x2="0" y2="1"><stop stop-color="#ffd7f2" stop-opacity=".6"/><stop offset="1" stop-color="#ffd7f2" stop-opacity="0"/></linearGradient></defs><path fill="url(#b)" d="M0 0h960v540H0z"/><path fill="url(#l)" d="M200 0h50l190 420H150zM460 0h40l130 420H330zM710 0h50l50 420H520z"/><path fill="#140d28" d="M0 400h960v140H0z"/><g fill="#0c0719"><circle cx="480" cy="246" r="26"/><path d="M448 280h64l12 120h-88zM556 262h6v138h-6zM508 296l52-24 4 10-50 32z"/><path d="M190 330h104v70H190zM680 316h90v84h-90z"/></g><path fill="#07040f" d="M0 540v-52q40-40 80 0 44-46 92 0 40-36 84 0 46-48 96 0 40-38 82 0 48-44 96 0 42-40 86 0 46-46 92 0 42-36 84 0 44-42 88 0 40-34 80 0v52z"/></svg>',
)}`;

const reactions = [
  { symbol: "❤️", name: "Heart" },
  { symbol: "👏", name: "Clap" },
  { symbol: "😂", name: "Laugh" },
  { symbol: "😮", name: "Wow" },
  { symbol: "🎉", name: "Celebrate" },
  { symbol: "👍", name: "Thumbs up" },
];

export default function FloatingReactionsStream() {
  const floating = useRef<FloatingReactionsActions>(null);

  return (
    <div className="grid w-full max-w-lg gap-3">
      <div className="relative overflow-hidden rounded-xl">
        {/* biome-ignore lint/performance/noImgElement: it stands for your video. */}
        <img
          src={concert}
          alt="A singer on a stage in front of a crowd"
          className="aspect-video w-full object-cover"
        />
        <FloatingReactions actionsRef={floating} />
      </div>
      <fieldset className="flex flex-wrap justify-center gap-1">
        <legend className="sr-only">React to the concert</legend>
        {reactions.map(({ symbol, name }) => (
          <IconButton
            key={name}
            label={name}
            variant="ghost"
            onClick={() => floating.current?.send(symbol)}
          >
            <span className="text-xl leading-none">{symbol}</span>
          </IconButton>
        ))}
      </fieldset>
    </div>
  );
}
