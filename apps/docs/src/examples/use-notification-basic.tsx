"use client";

import { Button, useNotification, usePermission } from "glowyx-ui";
import { useState } from "react";

const words = {
  unknown: "Tell me when it is done",
  prompt: "Tell me when it is done",
  granted: "You will be told",
  denied: "Messages are blocked in your browser",
  unsupported: "Your browser has no messages",
};

export default function UseNotificationBasic() {
  const { notify } = useNotification();
  const { state, pending, request } = usePermission("notifications");
  const canAsk = state === "prompt" || state === "unknown";
  const [job, setJob] = useState<"none" | "running" | "done">("none");

  const start = async () => {
    setJob("running");
    // Stands for your export.
    await new Promise((done) => setTimeout(done, 5000));
    setJob("done");
    await notify("Your export is ready", { body: "1,204 orders", tag: "docs-export" });
  };

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <div className="flex flex-wrap gap-2">
        <Button loading={job === "running"} onClick={start}>
          Export the orders
        </Button>
        <Button
          variant="outline"
          disabled={!canAsk}
          focusableWhenDisabled
          loading={pending}
          onClick={request}
        >
          {words[state]}
        </Button>
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {job === "running" && "This takes five seconds. Go to another tab or program meanwhile."}
        {job === "done" && "Your export is ready."}
      </p>
    </div>
  );
}
