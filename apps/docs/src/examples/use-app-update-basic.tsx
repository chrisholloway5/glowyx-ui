"use client";

import { Button, useAppUpdate } from "glowyx-ui";

export default function UseAppUpdateBasic() {
  const { status, apply } = useAppUpdate();

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-2 text-card-foreground">
        {/* It is there before its text, or a screen reader says nothing. */}
        <p role="status" className="text-sm">
          {status === "none" ? "You have the newest version." : "A new version is ready."}
        </p>
        {status !== "none" && (
          <Button size="sm" loading={status === "applying"} onClick={apply}>
            Reload
          </Button>
        )}
      </div>
      <p className="text-muted-foreground text-sm">
        This page has no service worker, so nothing new can wait behind it. In your app the button
        comes with the next version you put online.
      </p>
    </div>
  );
}
