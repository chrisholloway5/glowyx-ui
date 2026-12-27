"use client";

import { Button, useCamera, useObjectUrl } from "glowyx-ui";
import { useState } from "react";

export default function CameraCaptureOwnLook() {
  const { status, error, start, stop, takePhoto, videoRef } = useCamera();
  const [photo, setPhoto] = useState<File | null>(null);
  const url = useObjectUrl(photo);

  async function snap() {
    setPhoto(await takePhoto({ maxSide: 640 }));
    stop();
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative size-40 overflow-hidden rounded-full bg-muted">
        {url && status === "idle" ? (
          // biome-ignore lint/performance/noImgElement: the file is on this device already.
          <img src={url} alt="You" className="size-full object-cover" />
        ) : (
          <video
            ref={videoRef}
            tabIndex={-1}
            muted
            aria-label="Camera preview"
            className="size-full -scale-x-100 object-cover"
          />
        )}
      </div>
      {status === "live" ? (
        <Button onClick={snap}>Take photo</Button>
      ) : (
        <Button variant="outline" loading={status === "asking"} onClick={start}>
          {photo ? "Take another" : "Turn the camera on"}
        </Button>
      )}
      <p role="status" className="text-muted-foreground text-sm">
        {error ? "The camera can’t be used now. Your initials stay as they are." : ""}
      </p>
    </div>
  );
}
