"use client";

import { Button, Feed, FeedItem, ScrollBox } from "glowyx-ui";
import { ArrowLeftIcon } from "lucide-react";
import { useState } from "react";

const letters = Array.from({ length: 14 }, (_, at) => ({
  id: `letter-${at}`,
  title: `Letter ${14 - at}`,
  text: at % 2 ? "Rain all day, and the stove smokes." : "The first apples, and news of the mill.",
}));

/** Opens one and comes back. In your app these are two pages, and `came` is what the first remembers. */
export default function FeedGoBack() {
  const [open, setOpen] = useState<string | null>(null);
  const [came, setCame] = useState<string>();
  const letter = letters.find(({ id }) => id === open);
  return (
    <ScrollBox
      axis="y"
      label="Letters"
      className="h-80 w-full max-w-md rounded-lg border border-border p-5"
    >
      {letter ? (
        <div className="grid justify-items-start gap-3">
          <Button variant="ghost" size="sm" onClick={() => setOpen(null)}>
            <ArrowLeftIcon aria-hidden="true" />
            All letters
          </Button>
          <h3 className="font-semibold text-xl">{letter.title}</h3>
          <p>{letter.text}</p>
        </div>
      ) : (
        <Feed
          label="Letters"
          separation="lines"
          items={letters}
          getKey={({ id }) => id}
          initialKey={came}
        >
          {({ id, title, text }) => (
            <FeedItem labelledBy={`${id}-title`}>
              <h3 id={`${id}-title`} className="font-semibold">
                {title}
              </h3>
              <p className="mt-1 text-muted-foreground text-sm">{text}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                aria-label={`Read ${title}`}
                onClick={() => {
                  setCame(id);
                  setOpen(id);
                }}
              >
                Read
              </Button>
            </FeedItem>
          )}
        </Feed>
      )}
    </ScrollBox>
  );
}
