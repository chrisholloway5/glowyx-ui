"use client";

import { Button, ConfirmPopover, ConfirmPopoverContent, ConfirmPopoverTrigger } from "glowyx-ui";
import { useState } from "react";

export default function ConfirmPopoverBasic() {
  const [isMember, setIsMember] = useState(true);

  return (
    <div className="flex w-full max-w-sm items-center justify-between gap-4 text-sm">
      <p>
        <span className="block font-medium">Mara Lindqvist</span>
        <span className="text-muted-foreground">
          {isMember ? "Can edit this project" : "Has no access"}
        </span>
      </p>
      {isMember ? (
        <ConfirmPopover onConfirm={() => setIsMember(false)}>
          <ConfirmPopoverTrigger render={<Button variant="outline" size="sm" />}>
            Remove
          </ConfirmPopoverTrigger>
          <ConfirmPopoverContent
            variant="destructive"
            title="Remove Mara from this project?"
            description="You can invite her again at any time."
            action="Remove"
          />
        </ConfirmPopover>
      ) : (
        <Button variant="outline" size="sm" onClick={() => setIsMember(true)}>
          Invite again
        </Button>
      )}
    </div>
  );
}
