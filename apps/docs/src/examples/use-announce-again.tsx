"use client";

import { Button, useAnnounce } from "glowyx-ui";
import { useState } from "react";

export default function UseAnnounceAgain() {
  const [loaves, setLoaves] = useState(0);
  const { announce, region } = useAnnounce();

  return (
    <div className="relative flex w-full max-w-sm items-center justify-between gap-4 rounded-lg border border-border p-4 text-sm">
      <div className="min-w-0">
        <p className="font-medium">Oat bread</p>
        <p className="text-muted-foreground">{loaves} in your basket</p>
      </div>
      <Button
        onClick={() => {
          setLoaves(loaves + 1);
          announce("Oat bread added to your basket");
        }}
      >
        Add
      </Button>
      {region}
    </div>
  );
}
