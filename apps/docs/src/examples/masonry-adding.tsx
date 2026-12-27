"use client";

import { Button, Card, CardContent, Masonry } from "glowyx-ui";
import { useState } from "react";

const lines = [
  "Found a red kite in the birch tree. It has a name on it, but no number.",
  "Who has a cello case to lend for a weekend?",
  "The library opens on Sundays now, from ten to two. There is coffee, and somebody reads to the children at eleven.",
  "Free: twelve jam jars with lids.",
  "The choir needs two more basses. You don't have to read music, and you may stand at the back for the first weeks.",
  "Lost a grey glove.",
];
const news = Array.from({ length: 24 }, (_, at) => ({
  id: at + 1,
  text: lines[at % lines.length] ?? "",
}));

export default function MasonryAdding() {
  const [count, setCount] = useState(8);
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <Masonry
        items={news.slice(0, count)}
        getKey={({ id }) => id}
        columns={{ base: 1, sm: 2, lg: 3 }}
        gap={4}
        // A line takes about 24 px, and holds about 30 letters.
        estimate={({ text }) => 72 + Math.ceil(text.length / 30) * 24}
        animate
      >
        {({ id, text }) => (
          <Card>
            <CardContent>
              <p className="mb-1 text-muted-foreground text-sm">Notice {id}</p>
              {text}
            </CardContent>
          </Card>
        )}
      </Masonry>
      <p role="status" className="text-muted-foreground text-sm">
        {count} of {news.length} notices
      </p>
      {count < news.length && (
        <Button variant="outline" onClick={() => setCount(count + 8)}>
          Show eight more
        </Button>
      )}
    </div>
  );
}
