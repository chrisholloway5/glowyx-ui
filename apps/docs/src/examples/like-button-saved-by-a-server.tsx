"use client";

import { InlineMessage, Label, LikeButton, Switch, useOptimisticValue } from "glowyx-ui";
import { useState } from "react";

export default function LikeButtonSavedByAServer() {
  const [saved, setSaved] = useState(false);
  const [offline, setOffline] = useState(true);

  // Stands in for a request to your server.
  async function save(liked: boolean) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    if (offline) throw new Error("The server can't be reached.");
    setSaved(liked);
  }

  const like = useOptimisticValue({ value: saved, onCommit: save });

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <LikeButton
          variant="outline"
          defaultCount={41}
          pressed={like.value}
          onPressedChange={(liked) => like.set(liked)}
        />
        <Label>
          <Switch checked={offline} onCheckedChange={setOffline} />
          Server is down
        </Label>
      </div>
      {/* Always there, or screen readers would miss what comes. */}
      <InlineMessage live="polite" tone="error" className="min-h-6">
        {like.error ? "Not saved. Try again in a moment." : null}
      </InlineMessage>
    </div>
  );
}
