"use client";

import { CameraCapture } from "glowyx-ui";
import { useState } from "react";

export default function CameraCaptureProfile() {
  const [photo, setPhoto] = useState<File | null>(null);

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <CameraCapture guide="face" countdown={3} value={photo} onValueChange={setPhoto} />
      <p className="text-muted-foreground text-sm">
        {photo
          ? `Ready to send: ${Math.ceil(photo.size / 1000)} KB.`
          : "Your colleagues see this picture beside your name."}
      </p>
    </div>
  );
}
