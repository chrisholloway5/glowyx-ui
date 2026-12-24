"use client";

import { Skeleton, useHydrated } from "glowyx-ui";

export default function UseHydratedBasic() {
  const hydrated = useHydrated();
  return (
    <dl className="flex w-full max-w-sm flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border border-border bg-card px-4 py-3 text-card-foreground text-sm">
      <dt className="text-muted-foreground">Your time zone</dt>
      {/* As high as the line of text that comes, so that nothing jumps. */}
      <dd className="flex min-h-5 items-center font-medium">
        {hydrated ? (
          Intl.DateTimeFormat().resolvedOptions().timeZone
        ) : (
          <Skeleton className="h-4 w-28" />
        )}
      </dd>
    </dl>
  );
}
