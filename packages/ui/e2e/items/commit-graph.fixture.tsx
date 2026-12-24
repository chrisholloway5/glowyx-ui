// A long history in a box, one that becomes long, and one with a picked change, for commit-graph.spec.ts.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { CommitGraph } from "../../src/components/charts/commit-graph.js";

const page = (from: number) =>
  Array.from({ length: 400 }, (_, i) => {
    const n = from + i;
    const isMerge = n % 4 === 0;
    return {
      id: `c${n}`,
      parents: isMerge ? [`c${n + 2}`, `c${n + 1}`] : [`c${n % 4 === 1 ? n + 3 : n + 1}`],
      message: `Change ${n}`,
      author: "Ines",
      date: "3 March",
    };
  });

function Long() {
  const [commits, setCommits] = useState(() => page(0));
  return (
    <CommitGraph
      commits={commits}
      maxHeight={300}
      hasMore={commits.length < 800}
      onLoadMore={async () => setCommits((before) => [...before, ...page(before.length)])}
      defaultValue={null}
      label="Long"
    />
  );
}

const steps = (from: number) =>
  Array.from({ length: 150 }, (_, i) => ({
    id: `s${from + i}`,
    parents: [`s${from + i + 1}`],
    message: `Step ${from + i}`,
    refs:
      from + i === 0 ? [{ name: "a-branch-with-a-very-long-name-indeed" }, { name: "wip" }] : [],
  }));

/** Drawn whole at first, and in part once it has grown. */
function Growing() {
  const [commits, setCommits] = useState(() => steps(0));
  return (
    <CommitGraph
      commits={commits}
      maxHeight={300}
      hasMore={commits.length < 450}
      onLoadMore={async () => setCommits((before) => [...before, ...steps(before.length)])}
      moreLabels={{ load: "Earlier steps" }}
      label="Growing"
    />
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <>
      <CommitGraph
        commits={[
          { id: "a1", parents: ["c1", "b1"], message: "Merge", refs: [{ name: "main" }] },
          {
            id: "b1",
            parents: ["c1"],
            message:
              "Write reminders in the guest's own language, leave them out for bookings of today, and say in the kitchen how many come, at which table, and who of them eats no nuts, no fish or no meat",
            author: "Maren",
            date: "2 March",
            refs: [{ name: "reminders" }, { name: "a-branch-with-a-very-long-name" }],
          },
          { id: "c1", parents: [], message: "Begin", author: "Ines" },
        ]}
        defaultValue="b1"
        label="Short"
      />
      <Long />
      <Growing />
    </>,
  );
