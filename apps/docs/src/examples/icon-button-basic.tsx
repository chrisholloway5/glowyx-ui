"use client";

import { IconButton, TooltipProvider } from "glowyx-ui";
import { Pencil, Share2, Trash2 } from "lucide-react";
import { useState } from "react";

export default function IconButtonBasic() {
  const [last, setLast] = useState("Nothing yet");
  return (
    <div className="flex items-center gap-4">
      <TooltipProvider>
        <div className="flex gap-1">
          <IconButton label="Edit" onClick={() => setLast("Edit")}>
            <Pencil />
          </IconButton>
          <IconButton label="Share" onClick={() => setLast("Share")}>
            <Share2 />
          </IconButton>
          <IconButton label="Delete" onClick={() => setLast("Delete")}>
            <Trash2 />
          </IconButton>
        </div>
      </TooltipProvider>
      <p role="status" className="text-muted-foreground text-sm">
        {last}
      </p>
    </div>
  );
}
