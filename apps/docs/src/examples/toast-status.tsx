"use client";

import { Button, toast } from "glowyx-ui";

export default function ToastStatus() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() =>
          toast.info("Update available", { description: "Version 2.4 is ready to install." })
        }
      >
        Info
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.success("Payment received", { description: "We emailed you a receipt." })
        }
      >
        Success
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.warning("Storage almost full", { description: "You've used 9 GB of your 10 GB." })
        }
      >
        Warning
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.error("Upload failed", { description: "The file is larger than 25 MB." })
        }
      >
        Error
      </Button>
    </div>
  );
}
