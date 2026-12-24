"use client";

import { CameraCapture } from "glowyx-ui";

export default function CameraCaptureDocument() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <h3 className="font-medium">Front of your driving licence</h3>
      <CameraCapture
        defaultFacing="environment"
        guide="document"
        // Small print stays readable.
        output={{ maxSide: 2400, quality: 0.92 }}
        labels={{ documentGuide: "Fit the licence in the frame. All four corners have to show." }}
      />
    </div>
  );
}
