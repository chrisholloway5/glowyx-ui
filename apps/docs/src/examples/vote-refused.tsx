"use client";

import { Label, Switch, Vote } from "glowyx-ui";
import { useState } from "react";

export default function VoteRefused() {
  const [isDown, setDown] = useState(true);

  // Stands for a request to your server.
  async function save() {
    await new Promise((resolve) => setTimeout(resolve, 900));
    if (isDown) throw new Error("The server can't be reached.");
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <Vote
        label="Vote for: shared calendar"
        layout="row"
        down
        defaultCount={42}
        onValueChange={save}
      />
      <Label>
        <Switch checked={isDown} onCheckedChange={setDown} />
        Server is down
      </Label>
    </div>
  );
}
