"use client";

import { describeDashboardState, parseDashboardState, useDashboardState } from "glowyx-ui";

const options = {
  fields: [
    {
      id: "team",
      label: "Team",
      kind: "choice",
      options: [
        { value: "north", label: "North" },
        { value: "south", label: "South" },
      ],
    },
    { id: "total", label: "Total", kind: "number" },
  ],
} as const;

/** What a server gets from the link, here written out. The team "east" is gone. */
const link = "?period=last-90-days&team=north,east&total=>100";

export default function UseDashboardStateServer() {
  // The same functions read the link in your server code, before anything is drawn.
  const read = parseDashboardState(link, options);
  const title = describeDashboardState(read, options);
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
        <dt className="font-medium">What the server says</dt>
        <dd className="text-muted-foreground">
          <bdi suppressHydrationWarning>{title}</bdi>
        </dd>
      </div>
      <div>
        <dt className="font-medium">What the page says</dt>
        <dd className="text-muted-foreground">
          <bdi suppressHydrationWarning>{state.describe()}</bdi>
        </dd>
      </div>
      <div>
        <dt className="font-medium">What the link asked for in vain</dt>
        {state.dropped.map(({ name, label, text }) => (
          <dd key={name} className="text-muted-foreground">
            {label}: <bdi>{text}</bdi>
          </dd>
        ))}
      </div>
    </dl>
  );
}
