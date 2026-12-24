"use client";

import { Pager } from "glowyx-ui";
import { useRef, useState } from "react";

const lines = [
  "Lamp 14 on Mill Lane is on again",
  "Bridge closed for ten minutes",
  "Water level 2.1 m",
  "Ferry left on time",
  "Lamp 14 on Mill Lane is off",
  "Wind from the west, 20 km/h",
  "Market stalls opened",
  "First tram of the day",
];

/** Stands in for a log on a server, which only says whether there is more. */
const read = (page: number) =>
  new Promise<string[]>((resolve) =>
    setTimeout(() => resolve(lines.slice((page - 1) * 3, page * 3)), 700),
  );

export default function PagerUnknownEnd() {
  const [shown, setShown] = useState({ page: 1, lines: lines.slice(0, 3) });
  const [loading, setLoading] = useState(false);
  const newest = useRef(1);

  async function open(page: number) {
    newest.current = page;
    setLoading(true);
    const next = await read(page);
    // Somebody may have gone on while this page was on its way.
    if (newest.current !== page) return;
    setShown({ page, lines: next });
    setLoading(false);
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <ul
        className={`h-24 divide-y divide-border text-sm ${loading ? "text-muted-foreground" : ""}`}
      >
        {shown.lines.map((line) => (
          <li key={line} className="py-1.5">
            {line}
          </li>
        ))}
      </ul>
      <Pager
        variant="simple"
        label="Pages of the log"
        page={shown.page}
        onPageChange={open}
        hasNext={shown.page * 3 < lines.length}
        loading={loading}
      />
    </div>
  );
}
