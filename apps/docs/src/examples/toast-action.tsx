"use client";

import { Button, toast } from "glowyx-ui";

export default function ToastAction() {
  return (
    <Button
      variant="outline"
      onClick={() =>
        toast("Message archived", {
          action: { label: "Undo", onClick: () => toast("Message restored") },
        })
      }
    >
      Archive
    </Button>
  );
}
