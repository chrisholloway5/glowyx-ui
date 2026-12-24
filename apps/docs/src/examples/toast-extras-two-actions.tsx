"use client";

import { Button, toast } from "glowyx-ui";

export default function ToastExtrasTwoActions() {
  return (
    <Button
      variant="outline"
      onClick={() =>
        toast.success("Your report is ready", {
          description: "Sales in November, 14 pages",
          action: { label: "Open", onClick: () => toast("Opening the report") },
          secondaryAction: { label: "Later", onClick: () => {} },
        })
      }
    >
      Make a report
    </Button>
  );
}
