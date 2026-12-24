"use client";

import { Reactions } from "glowyx-ui";

/** Stands for your server. */
async function save(_reaction: string, _mine: boolean) {
  await new Promise((resolve) => setTimeout(resolve, 600));
}

export default function ReactionsComment() {
  return (
    <article className="flex w-full max-w-md flex-col gap-2 text-sm">
      <p className="font-medium">
        Ana Silva <span className="font-normal text-muted-foreground">yesterday</span>
      </p>
      <p>I took the early ferry and had the whole beach to myself. The café opens at nine.</p>
      <Reactions
        label="Reactions to Ana's comment"
        items={[
          { id: "like", count: 6, people: ["Ben Okoro", "Mia Lindqvist"] },
          { id: "love", count: 4, mine: true, people: ["Jonas Weber"] },
          { id: "wow", count: 1, people: ["Priya Nair"] },
        ]}
        onToggle={save}
      />
    </article>
  );
}
