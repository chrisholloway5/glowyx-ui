"use client";

import { InlineMessage, Toggle, useOptimisticValue } from "glowyx-ui";
import { BookmarkIcon } from "lucide-react";

/** Stands for a server that can't be reached. */
async function saveBookmark(_saved: boolean) {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  throw new Error("You seem to be offline.");
}

export default function UseOptimisticValueFailure() {
  const bookmark = useOptimisticValue({ value: false, onCommit: saveBookmark });
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Toggle
        variant="outline"
        pressed={bookmark.value}
        onPressedChange={bookmark.set}
        aria-busy={bookmark.pending}
      >
        <BookmarkIcon aria-hidden />
        Save this recipe
      </Toggle>
      {/* Always there, or screen readers would miss what comes. */}
      <InlineMessage live="polite" tone="error" className="min-h-6">
        {bookmark.error instanceof Error ? `Not saved. ${bookmark.error.message}` : null}
      </InlineMessage>
    </div>
  );
}
