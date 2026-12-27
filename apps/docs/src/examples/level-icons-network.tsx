"use client";

import { Button, Label, SignalLevelIcon, Switch, WifiLevelIcon } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function LevelIconsNetwork() {
  const [on, setOn] = useState(true);
  const [searching, setSearching] = useState(false);

  // Stands for the search, which takes a while.
  useEffect(() => {
    if (!searching) return;
    const timer = setTimeout(() => setSearching(false), 4000);
    return () => clearTimeout(timer);
  }, [searching]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-5 rounded-xl border border-border bg-card p-5 text-card-foreground">
      <div className="flex items-center gap-4">
        <WifiLevelIcon level={0.6} off={!on} searching={searching} size={36} />
        <SignalLevelIcon level={0.75} off={!on} searching={searching} size={36} />
        <p role="status" className="text-sm">
          {on ? (searching ? "Looking for a network" : "Connected") : "Airplane mode"}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Label>
          <Switch
            checked={!on}
            onCheckedChange={(airplane) => {
              setOn(!airplane);
              setSearching(!airplane);
            }}
          />
          Airplane mode
        </Label>
        <Button variant="outline" size="sm" disabled={!on} onClick={() => setSearching(true)}>
          Search again
        </Button>
      </div>
    </div>
  );
}
