"use client";

import { Button, ScrollArea, useVirtualRows } from "glowyx-ui";
import { useRef, useState } from "react";

const people = ["Maren", "Tobias", "Ines"];
const lines = [
  "The boat is out of the water.",
  "Two planks near the keel are soft, so they have to come out before we paint.",
  "I can bring the oak on Saturday. It has been drying in the barn since spring.",
  "Good, then I'll leave the steam box where it is.",
  "Has anyone seen the long clamps?",
  "They hang behind the door.",
  "The weather holds until Sunday evening. After that it rains for most of the week.",
];

/** Message number `id`, one to twenty lines long. Older ones have lower numbers, below zero too. */
function message(id: number) {
  const place = Math.abs(id * 7919) % 97;
  const length = place % 9 === 0 ? 20 : 1 + (place % 4);
  return {
    id,
    from: people[place % people.length],
    text: Array.from({ length }, (_, line) => lines[(place + line) % lines.length]),
  };
}

export default function UseVirtualRowsAnyHeight() {
  const box = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState(() =>
    Array.from({ length: 500 }, (_, id) => message(id)),
  );
  const [focused, setFocused] = useState<number>();
  const { items, before, after, scrollToIndex, atEnd } = useVirtualRows({
    count: messages.length,
    getKey: (index) => messages[index]?.id ?? index,
    estimate: 96,
    scroller: box,
    anchor: "end",
    // The message whose button has the focus stays in the page when it scrolls away.
    keep: focused === undefined ? [] : [messages.findIndex(({ id }) => id === focused)],
  });

  const addOlder = () => {
    const first = messages[0]?.id ?? 0;
    const older = Array.from({ length: 50 }, (_, index) => message(first - 50 + index));
    setMessages([...older, ...messages]);
  };
  const addNew = () => setMessages([...messages, message((messages.at(-1)?.id ?? 0) + 1)]);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={addOlder}>
          Load older
        </Button>
        <Button variant="outline" size="sm" onClick={addNew}>
          Receive one
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={atEnd}
          focusableWhenDisabled
          onClick={() => scrollToIndex(messages.length - 1, { align: "end" })}
        >
          Go to the newest
        </Button>
      </div>
      <ScrollArea
        viewportRef={box}
        aria-label="Messages"
        className="h-96 rounded-lg border border-border"
      >
        <ul style={{ paddingTop: before, paddingBottom: after }}>
          {items.map(({ index, key, gap, measure }) => {
            const { id, from, text } = messages[index] ?? message(0);
            return (
              <li
                key={key}
                ref={measure}
                aria-setsize={messages.length}
                aria-posinset={index + 1}
                style={{ marginTop: gap }}
                onFocus={() => setFocused(id)}
                onBlur={() => setFocused(undefined)}
                className="border-border border-b px-4 py-3 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{from}</span>
                  <Button variant="ghost" size="sm" aria-label={`Reply to ${from}`}>
                    Reply
                  </Button>
                </div>
                <p className="text-muted-foreground">{text.join(" ")}</p>
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    </div>
  );
}
