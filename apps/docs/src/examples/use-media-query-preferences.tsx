"use client";

import { Badge, useMediaQuery } from "glowyx-ui";

const queries = [
  { query: "(min-width: 48rem)", means: "There is room for two columns" },
  { query: "(orientation: portrait)", means: "Higher than wide" },
  { query: "(pointer: coarse)", means: "The first pointer is a finger" },
  { query: "(hover: hover)", means: "The first pointer can hover" },
  { query: "(prefers-contrast: more)", means: "Wants more contrast" },
  { query: "(prefers-color-scheme: dark)", means: "The system is dark" },
];

function Answer({ query, means }: (typeof queries)[number]) {
  const matches = useMediaQuery(query);
  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <span className="min-w-0">
        <span className="block text-sm">{means}</span>
        <code className="wrap-anywhere text-muted-foreground text-xs">{query}</code>
      </span>
      <Badge variant={matches ? "default" : "outline"}>{matches ? "Yes" : "No"}</Badge>
    </li>
  );
}

export default function UseMediaQueryPreferences() {
  return (
    <ul className="w-full max-w-md divide-y divide-border rounded-lg border border-border px-4">
      {queries.map((row) => (
        <Answer key={row.query} {...row} />
      ))}
    </ul>
  );
}
