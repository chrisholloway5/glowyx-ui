"use client";

import { Badge, Input, Label, useAsyncOptions } from "glowyx-ui";
import { useState } from "react";

const animals = ["Badger", "Bat", "Bear", "Beaver", "Bee", "Beetle", "Bison"];

interface Asked {
  id: number;
  query: string;
  outcome: "on its way" | "left out" | "shown";
}

export default function UseAsyncOptionsRace() {
  const [log, setLog] = useState<Asked[]>([]);
  const { items, query, setQuery } = useAsyncOptions({
    delay: 0,
    cache: false,
    // The shorter the text, the longer this server takes: the first answer comes last.
    load: async ({ query, signal }) => {
      const id = Date.now() + Math.random();
      const note = (outcome: Asked["outcome"]) =>
        setLog((all) => all.map((asked) => (asked.id === id ? { ...asked, outcome } : asked)));
      setLog((all) => [...all.slice(-3), { id, query, outcome: "on its way" }]);
      signal.addEventListener("abort", () => note("left out"));
      await new Promise((resolve) => setTimeout(resolve, 3000 / (query.length + 1)));
      if (!signal.aborted) note("shown");
      return {
        items: animals.filter((name) => name.toLowerCase().startsWith(query.toLowerCase())),
      };
    },
  });

  return (
    <div className="grid w-full max-w-md gap-4 sm:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-2">
        <Label htmlFor="animal">Type “bee” quickly</Label>
        <Input id="animal" value={query} onChange={(event) => setQuery(event.target.value)} />
        <p className="min-h-10 text-sm" role="status">
          {items.join(", ")}
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-2 text-sm">
        <p className="font-medium">Requests</p>
        {log.length === 0 && <p className="text-muted-foreground">None yet.</p>}
        <ul className="grid gap-1.5">
          {log.map(({ id, query, outcome }) => (
            <li key={id} className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate">{query ? `“${query}”` : "Everything"}</span>
              <Badge variant={outcome === "shown" ? "success" : "secondary"}>{outcome}</Badge>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
