"use client";

import { Button, confirm, DialogHost } from "glowyx-ui";
import { useState } from "react";

export default function ConfirmBasic() {
  const [archived, setArchived] = useState(false);

  async function archive() {
    const sure = await confirm({
      title: "Archive this project?",
      description: "Nobody can edit it until you bring it back.",
      action: "Archive",
    });
    if (sure) setArchived(true);
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {archived ? (
        <Button variant="outline" onClick={() => setArchived(false)}>
          Bring it back
        </Button>
      ) : (
        <Button variant="outline" onClick={archive}>
          Archive project
        </Button>
      )}
      <output className="text-muted-foreground text-sm">
        {archived ? "The project is archived." : "The project is open."}
      </output>
      {/* In your app: once, near the root. */}
      <DialogHost />
    </div>
  );
}
