"use client";

import { Label, PullToRefresh, Switch } from "glowyx-ui";
import { useState } from "react";

export default function PullToRefreshFailed() {
  const [online, setOnline] = useState(false);
  const [level, setLevel] = useState(62);

  async function fetchLevel() {
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (!online) throw new Error("No connection");
    setLevel((level) => (level === 62 ? 64 : 62));
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <PullToRefresh
        onRefresh={fetchLevel}
        labels={{ failed: "No connection. This is the last reading." }}
        header={<h3 className="font-semibold">Rain barrel</h3>}
      >
        <p className="py-3 text-3xl tabular-nums">{level}% full</p>
      </PullToRefresh>
      <Label className="flex items-center gap-2">
        <Switch checked={online} onCheckedChange={setOnline} />
        Connected
      </Label>
    </div>
  );
}
