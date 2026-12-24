"use client";

import {
  Button,
  CircularProgress,
  CircularProgressValue,
  LoadingOverlay,
  LoadingOverlayIndicator,
} from "glowyx-ui";
import { useEffect, useState } from "react";

const photos = ["Harbour", "Lighthouse", "Old crane", "Fish stall", "Ferry", "Two gulls"];

export default function LoadingOverlayWithCancel() {
  /** How much has gone up, or null while nothing does. */
  const [sent, setSent] = useState<number | null>(null);
  const uploading = sent !== null;
  useEffect(() => {
    if (!uploading) return;
    const timer = setInterval(
      () => setSent((now) => (now === null || now >= 100 ? null : now + 5)),
      250,
    );
    return () => clearInterval(timer);
  }, [uploading]);
  return (
    <LoadingOverlay
      loading={uploading}
      label="Uploading 6 photos"
      variant="blur"
      className="w-full max-w-md"
      indicator={
        <LoadingOverlayIndicator>
          <CircularProgress value={sent ?? 100} size="lg" aria-label="Upload">
            <CircularProgressValue />
          </CircularProgress>
          <Button size="sm" variant="outline" onClick={() => setSent(null)}>
            Cancel
          </Button>
        </LoadingOverlayIndicator>
      }
    >
      <div className="flex flex-col gap-4 rounded-lg border border-border p-5">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {photos.map((photo) => (
            <li key={photo} className="rounded-md bg-muted px-3 py-5 text-center text-sm">
              {photo}
            </li>
          ))}
        </ul>
        <Button onClick={() => setSent(0)}>Upload</Button>
      </div>
    </LoadingOverlay>
  );
}
