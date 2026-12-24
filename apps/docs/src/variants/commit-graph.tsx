"use client";

import { CommitGraph } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type commitGraph from "../content/items/commit-graph.ts";

const commits = [
  {
    id: "9c41f0be27",
    parents: ["5d0a77e913", "e2b86c4f05"],
    message: "Merge the search field",
    author: "Ines",
    date: "12 March",
    refs: [{ name: "main", kind: "current" as const }],
  },
  {
    id: "e2b86c4f05",
    parents: ["0b6e5c91fa"],
    message: "Search as people type",
    author: "Maren",
    date: "11 March",
  },
  {
    id: "5d0a77e913",
    parents: ["0b6e5c91fa"],
    message: "Show opening hours",
    author: "Ines",
    date: "10 March",
    refs: [{ name: "v1.4", kind: "tag" as const }],
  },
  {
    id: "0b6e5c91fa",
    parents: [],
    message: "Begin the website",
    author: "Ines",
    date: "2 March",
  },
];

export default function CommitGraphVariant({
  line,
  columns,
  size,
  state,
}: CombinationOf<typeof commitGraph>) {
  return (
    <CommitGraph
      commits={state === "empty" ? [] : commits}
      line={line}
      columns={columns === "all" ? undefined : []}
      size={size}
      {...(state === "selected" ? { defaultValue: "5d0a77e913" } : {})}
      emptyLabel="No changes yet"
      label="History"
      locale="en-US"
      className={columns === "all" ? "w-2xl max-w-full" : "w-72"}
    />
  );
}
