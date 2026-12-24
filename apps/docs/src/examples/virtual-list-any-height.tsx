"use client";

import { Button, VirtualList, type VirtualListHandle } from "glowyx-ui";
import { useRef } from "react";

const people = ["Maren", "Tobias", "Ines"];
const sentences = [
  "The boat is out of the water.",
  "Two planks near the keel are soft, so they have to come out before we paint.",
  "I can bring the oak on Saturday. It has been drying in the barn since spring.",
  "Has anyone seen the long clamps?",
  "They hang behind the door, next to the ladder.",
  "The weather holds until Sunday evening. After that it rains for most of the week.",
];

const messages = Array.from({ length: 3000 }, (_, id) => ({
  id,
  from: people[(id * 7) % people.length],
  text: Array.from(
    { length: 1 + ((id * 13) % 5) },
    (_, line) => sentences[(id + line) % sentences.length],
  ).join(" "),
}));

export default function VirtualListAnyHeight() {
  const list = useRef<VirtualListHandle>(null);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => list.current?.scrollToIndex(0)}>
          First message
        </Button>
        <Button variant="outline" size="sm" onClick={() => list.current?.scrollToKey(1500)}>
          Message 1,501
        </Button>
      </div>
      <VirtualList
        items={messages}
        getKey={(message) => message.id}
        // A guess. Each message is measured when it comes near.
        estimate={96}
        gap={8}
        label="Messages"
        height={360}
        handleRef={list}
      >
        {(message) => (
          <article className="rounded-lg bg-muted px-4 py-3 text-sm">
            <h4 className="font-medium">
              {message.from}
              <span className="font-normal text-muted-foreground"> · {message.id + 1}</span>
            </h4>
            <p>{message.text}</p>
          </article>
        )}
      </VirtualList>
    </div>
  );
}
