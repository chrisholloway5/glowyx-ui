"use client";

import { Button, toastUndo } from "glowyx-ui";
import { useState } from "react";

export default function UndoToastBasic() {
  const [archived, setArchived] = useState(false);

  function archive() {
    setArchived(true);
    toastUndo({
      title: "Message archived",
      onUndo: () => setArchived(false),
      onCommit: () => {
        // Now tell your server.
      },
    });
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Button variant="outline" onClick={archive} disabled={archived} focusableWhenDisabled>
        Archive
      </Button>
      <output className="text-muted-foreground text-sm">
        {archived ? "In the archive" : "In your inbox"}
      </output>
    </div>
  );
}
