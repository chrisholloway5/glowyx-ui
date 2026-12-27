"use client";

import { Button, RefreshControl } from "glowyx-ui";
import { useState } from "react";

export default function RefreshControlPaused() {
  const [editing, setEditing] = useState(true);

  return (
    <div className="flex flex-col items-center gap-3">
      <RefreshControl
        defaultEvery={300}
        paused={editing}
        variant="ghost"
        size="sm"
        locale="en-US"
        onRefresh={async () => {
          await new Promise((done) => setTimeout(done, 600));
          throw new Error("The server is busy");
        }}
      />
      <Button variant="secondary" size="sm" onClick={() => setEditing((now) => !now)}>
        {editing ? "Stop editing" : "Edit the list"}
      </Button>
    </div>
  );
}
