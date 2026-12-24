"use client";

import { Button, useAnnounce, useConfirmPress } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

export default function UseConfirmPressDelete() {
  const [deleted, setDeleted] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const { announce, region } = useAnnounce();
  const { armed, press } = useConfirmPress(ref, {
    onConfirm: () => {
      setDeleted(true);
      announce("Draft deleted");
    },
  });
  useEffect(() => {
    if (armed) announce("Press again to delete");
  }, [armed, announce]);

  return (
    <div className="relative flex w-full max-w-sm flex-col items-start gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="text-sm">
        <p className="font-medium">Notes for the harvest supper</p>
        <p className="text-muted-foreground">
          {deleted ? "Deleted just now" : "Draft, last changed on Tuesday"}
        </p>
      </div>
      {deleted ? (
        <Button variant="outline" onClick={() => setDeleted(false)}>
          Bring it back
        </Button>
      ) : (
        <Button
          ref={ref}
          variant={armed ? "destructive" : "outline"}
          // As wide as its longer words, so that the second press finds it in the same place.
          className="min-w-48"
          onClick={press}
        >
          {armed ? "Press again to delete" : "Delete draft"}
        </Button>
      )}
      {region}
    </div>
  );
}
