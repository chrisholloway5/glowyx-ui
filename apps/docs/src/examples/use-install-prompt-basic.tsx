"use client";

import { Button, useInstallPrompt } from "glowyx-ui";
import { DownloadIcon } from "lucide-react";

const words = {
  unavailable:
    "Look for “Install” or “Add to Home Screen” in your browser's menu, or under Share on an iPhone.",
  ready: "It takes a moment, and you can take it away again like any app.",
  asking: "Waiting for your answer.",
  installed: "Installed. You find Northfield Library among your apps.",
};

export default function UseInstallPromptBasic() {
  const { status, install } = useInstallPrompt();

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground">
      <div className="flex flex-col gap-1">
        <p className="font-medium">Northfield Library as an app</p>
        <p className="text-muted-foreground text-sm">
          See your loans without a signal, and open them from your home screen.
        </p>
      </div>
      {(status === "ready" || status === "asking") && (
        <Button loading={status === "asking"} onClick={install}>
          <DownloadIcon />
          Install the app
        </Button>
      )}
      <p role="status" className="text-sm">
        {words[status]}
      </p>
    </div>
  );
}
