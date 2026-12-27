"use client";

import { type ActivityEntry, ActivityFeed, Button } from "glowyx-ui";
import { useState } from "react";

const people = ["Ana Silva", "Ben Okoro", "Li Wei"];
const actions = ["changed", "commented on", "opened", "moved"];
const targets = ["Planting plan", "Budget 2027", "List of tools", "Opening day"];
const HOUR = 3_600_000;
const start = Date.parse("2026-12-18T15:00:00Z");

/** Entry 0 is the first of the page. Those below 0 came in later. */
function entryAt(at: number): ActivityEntry {
  const pick = (list: string[]) => list[(at + 99) % list.length] ?? "";
  return {
    id: String(at),
    actor: { name: pick(people) },
    action: pick(actions),
    target: { label: pick(targets) },
    time: start - at * 2.5 * HOUR,
  };
}

/** Stands for your server. */
async function fetchOlder(from: number) {
  await new Promise((done) => setTimeout(done, 700));
  return Array.from({ length: 6 }, (_, at) => entryAt(from + at));
}

export default function ActivityFeedGrowing() {
  const [items, setItems] = useState(() => [0, 1, 2, 3, 4, 5].map(entryAt));
  const newest = Number(items[0]?.id);
  const oldest = Number(items.at(-1)?.id);
  return (
    <div className="flex w-full max-w-xl flex-col items-start gap-4">
      <Button size="sm" onClick={() => setItems([entryAt(newest - 1), ...items])}>
        Let something happen
      </Button>
      <ActivityFeed
        items={items}
        size="sm"
        hasMore={oldest < 20}
        onLoadMore={async () => {
          const older = await fetchOlder(oldest + 1);
          setItems((items) => [...items, ...older]);
        }}
      />
    </div>
  );
}
