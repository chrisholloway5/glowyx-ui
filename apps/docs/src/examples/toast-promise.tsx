"use client";

import { Button, toast } from "glowyx-ui";

export default function ToastPromise() {
  return (
    <Button
      variant="outline"
      onClick={() => {
        const upload = new Promise<void>((resolve) => setTimeout(resolve, 2000));
        toast.promise(upload, {
          loading: "Uploading…",
          success: "Upload complete",
          error: "Upload failed",
        });
      }}
    >
      Upload
    </Button>
  );
}
