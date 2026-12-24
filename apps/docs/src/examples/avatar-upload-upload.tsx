"use client";

import { AvatarUpload, Label, Switch } from "glowyx-ui";
import { useState } from "react";

/** Stands in for your server: it takes two seconds, and can be told to fail. */
function send(fails: boolean, signal: AbortSignal, onProgress: (progress: number) => void) {
  return new Promise<void>((done, fail) => {
    let progress = 0;
    const timer = setInterval(() => {
      progress += 0.05;
      onProgress(Math.min(progress, 1));
      if (progress < (fails ? 0.6 : 1)) return;
      clearInterval(timer);
      if (fails) fail(new Error("offline"));
      else done();
    }, 100);
    signal.addEventListener("abort", () => clearInterval(timer));
  });
}

export default function AvatarUploadUpload() {
  const [fails, setFails] = useState(true);

  return (
    <div className="flex w-full max-w-xs flex-col gap-5">
      <AvatarUpload
        personName="Tomás Rivera"
        onUpload={async (_file, { signal, onProgress }) => {
          await send(fails, signal, onProgress);
        }}
        labels={{ failed: () => "You seem to be offline. The picture wasn’t saved." }}
      />
      <Label>
        <Switch checked={fails} onCheckedChange={setFails} /> Let the upload fail
      </Label>
    </div>
  );
}
