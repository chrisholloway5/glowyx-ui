"use client";

import { Button, TaskStatusIcon } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function TaskStatusIconProgress() {
  const [percent, setPercent] = useState(40);
  const [uploading, setUploading] = useState(false);
  const done = percent === 100;

  useEffect(() => {
    if (!uploading || done) return;
    const timer = setTimeout(() => setPercent(Math.min(100, percent + 12)), 400);
    return () => clearTimeout(timer);
  }, [uploading, done, percent]);

  return (
    <div className="flex w-full max-w-sm items-center gap-3 rounded-lg border border-border bg-card p-4">
      <TaskStatusIcon size="lg" state={done ? "success" : "pending"} value={percent / 100} />
      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-medium">floor-plan.pdf</p>
        <p className="text-muted-foreground tabular-nums">
          {done ? "Uploaded" : `${percent}% of 8 MB`}
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          if (done) setPercent(0);
          setUploading(done || !uploading);
        }}
      >
        {done ? "Upload again" : uploading ? "Pause" : "Resume"}
      </Button>
    </div>
  );
}
