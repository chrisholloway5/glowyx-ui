"use client";

import { Button } from "glowyx-ui";

/** Stands where a part of the page couldn't be loaded, as after a deploy while a tab was open. */
export function LoadFailed({
  what,
  retry,
}: {
  /** In "This … couldn't load.": "control", "form", "example", "code". */
  what: string;
  retry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-lg border border-border bg-muted p-4 text-sm"
    >
      <p>This {what} couldn&apos;t load.</p>
      <div className="flex flex-wrap gap-2">
        {retry ? (
          <Button variant="outline" size="sm" onClick={retry}>
            Try again
          </Button>
        ) : null}
        <Button variant="outline" size="sm" onClick={() => location.reload()}>
          Reload the page
        </Button>
      </div>
    </div>
  );
}
