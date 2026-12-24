"use client";

import { CommitGraph, type CommitGraphCommit } from "glowyx-ui";
import { useState } from "react";

const people = ["Ines", "Tobias", "Maren"];
const parts = ["the footer", "the search", "the booking form", "the price list", "the photos"];
const ALL = 1200;
const PAGE = 400;

const idOf = (n: number) => (((n + 1) * 2654435761) % 2 ** 32).toString(16).padStart(8, "0");

/** Change number `n` of a history in which a branch goes off every six changes and comes back after three. */
function commit(n: number): CommitGraphCommit {
  const part = parts[Math.floor(n / 6) % parts.length];
  const isMerge = n % 6 === 0 && n + 5 < ALL;
  const parents = isMerge ? [n + 2, n + 1] : n % 6 === 1 ? [n + 3] : [n + 1];
  return {
    id: idOf(n),
    parents: parents.filter((parent) => parent < ALL).map(idOf),
    message: isMerge ? `Merge the work on ${part}` : `Mend ${part}`,
    author: people[n % people.length],
  };
}

const page = (from: number) =>
  Array.from({ length: Math.min(PAGE, ALL - from) }, (_, i) => commit(from + i));

export default function CommitGraphLong() {
  const [commits, setCommits] = useState(() => page(0));
  return (
    <CommitGraph
      commits={commits}
      maxHeight={360}
      hasMore={commits.length < ALL}
      onLoadMore={async () => {
        // Your request for the next page stands here.
        await new Promise((done) => setTimeout(done, 600));
        setCommits((before) => [...before, ...page(before.length)]);
      }}
      label="All changes"
      className="w-full max-w-2xl"
    />
  );
}
