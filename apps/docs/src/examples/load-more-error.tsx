"use client";

import { LoadMore } from "glowyx-ui";
import { useRef, useState } from "react";

const recipes = [
  "Lentil soup",
  "Plum cake",
  "Rye bread",
  "Pickled radishes",
  "Leek tart",
  "Quince jam",
];

export default function LoadMoreError() {
  const [count, setCount] = useState(3);
  const tries = useRef(0);
  return (
    <div className="w-full max-w-sm">
      <ul className="divide-y divide-border">
        {recipes.slice(0, count).map((name) => (
          <li key={name} className="py-3">
            {name}
          </li>
        ))}
      </ul>
      <LoadMore
        hasMore={count < recipes.length}
        labels={{ error: (error) => (error instanceof Error ? error.message : "Something broke.") }}
        onLoadMore={async () => {
          await new Promise((done) => setTimeout(done, 700));
          // The first try fails here, so that you can see it.
          tries.current += 1;
          if (tries.current === 1) throw new Error("The kitchen doesn't answer.");
          setCount(recipes.length);
        }}
      />
    </div>
  );
}
