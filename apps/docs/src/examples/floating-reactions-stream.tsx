"use client";

import {
  FloatingReactions,
  type FloatingReactionsActions,
  IconButton,
  SamplePicture,
} from "glowyx-ui";
import { useRef } from "react";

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
        {/* Stands for your video. */}
        <SamplePicture scene="stage" className="aspect-video h-auto w-full" />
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
