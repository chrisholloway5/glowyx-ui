"use client";

import { Button, CloudStateIcon } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function CloudStateIconQuiet() {
  const [stars, setStars] = useState(3);
  const [saving, setSaving] = useState(false);

  // Stands for the server.
  useEffect(() => {
    if (!saving) return;
    const timer = setTimeout(() => setSaving(false), 1200);
    return () => clearTimeout(timer);
  }, [saving]);

  return (
    <div className="flex w-full max-w-sm items-center gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground text-sm">
      <span className="min-w-0 flex-1 font-medium">Chez Léa: {stars} of 5 stars</span>
      {/* It is gone two seconds after the tick, and nothing moves up into its place. */}
      <CloudStateIcon
        quiet
        state={saving ? "saving" : "saved"}
        label={saving ? "Saving" : "Saved"}
        className="text-muted-foreground"
      />
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          setStars((stars % 5) + 1);
          setSaving(true);
        }}
      >
        Change
      </Button>
    </div>
  );
}
