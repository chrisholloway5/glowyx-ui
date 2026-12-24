"use client";

import { Button, toast } from "glowyx-ui";

export default function ToastExtrasTimer() {
  return (
    <Button
      variant="outline"
      onClick={() =>
        toast.info("Link copied", {
          description: "It works for seven days. Point here, and the time stands still.",
          showTimer: true,
          timeout: 8000,
        })
      }
    >
      Copy link
    </Button>
  );
}
