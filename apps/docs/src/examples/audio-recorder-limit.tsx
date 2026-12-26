"use client";

import { AudioRecorder } from "glowyx-ui";

export default function AudioRecorderLimit() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div>
        <h3 className="font-semibold">Your mailbox greeting</h3>
        <p className="text-muted-foreground text-sm">
          Say your name and when you will be back. Callers hear it before the tone.
        </p>
      </div>
      <AudioRecorder
        layout="card"
        maxDuration={30}
        fileName="greeting"
        aria-label="Mailbox greeting"
        labels={{ ready: "Record your greeting" }}
      />
    </div>
  );
}
