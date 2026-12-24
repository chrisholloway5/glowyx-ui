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
  const [uploading, setUploading] = useState(false);
  /** How much has gone up, in percent. */
  const [sent, setSent] = useState(0);
  useEffect(() => {
    if (!uploading) return;
    // Your upload goes here.
    const timer = setTimeout(() => (sent < 100 ? setSent(sent + 5) : setUploading(false)), 250);
    return () => clearTimeout(timer);
  }, [uploading, sent]);
  return (
    <LoadingOverlay
      loading={uploading}
      label="Uploading 6 photos"
      variant="blur"
      className="w-full max-w-md"
      indicator={
        <LoadingOverlayIndicator>
          <CircularProgress value={sent} size="lg" aria-label="Upload">
            <CircularProgressValue />
          </CircularProgress>
          <Button size="sm" variant="outline" onClick={() => setUploading(false)}>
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
        <Button
          onClick={() => {
            setSent(0);
            setUploading(true);
          }}
        >
          Upload
        </Button>
      </div>
    </LoadingOverlay>
  );
}
