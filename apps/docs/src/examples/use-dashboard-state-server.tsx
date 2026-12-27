"use client";

import { parseDashboardState, useDashboardState } from "glowyx-ui";

const options = {
  schema: {
    team: { kind: "options", values: ["north", "south"], label: "Team" },
    total: { kind: "number", label: "Total" },
  },
} as const;

/** What a server gets from the link, here written out. */
const link = "?period=last-90-days&team=north&total=>100";

export default function UseDashboardStateServer() {
  // The same function reads the link in your server code, before anything is drawn.
  const read = parseDashboardState(link, options);
  const state = useDashboardState({ ...options, store: "memory", initial: link });

  return (
    <dl className="grid w-full max-w-md gap-3 text-sm">
      <div>
        <dt className="font-medium">The link</dt>
        <dd className="wrap-anywhere text-muted-foreground" dir="ltr">
          {link}
        </dd>
      </div>
      <div>
        <dt className="font-medium">What the server reads</dt>
        <dd className="text-muted-foreground">
          <bdi>
            {read.filters.length} filters and{" "}
            {"preset" in read.period ? read.period.preset : "dates"}
          </bdi>
        </dd>
      </div>
      <div>
        <dt className="font-medium">What the page says</dt>
        <dd className="text-muted-foreground" suppressHydrationWarning>
          {state.describe()}
        </dd>
      </div>
    </dl>
  );
}
