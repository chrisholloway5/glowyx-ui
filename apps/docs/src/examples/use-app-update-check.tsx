"use client";

import { Button, useAppUpdate } from "glowyx-ui";
import { useState } from "react";

type Answer = "unasked" | "asking" | "none";

const words: Record<Answer, string> = {
  unasked: "",
  asking: "Looking for a new version.",
  none: "No newer version was found.",
};

export default function UseAppUpdateCheck() {
  const { status, check, apply } = useAppUpdate();
  const [answer, setAnswer] = useState<Answer>("unasked");

  const look = async () => {
    setAnswer("asking");
    // When there is one, the status says so by itself.
    const found = await check();
    setAnswer(found ? "unasked" : "none");
  };

  return (
    <div className="flex w-full max-w-md flex-wrap items-center gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="flex flex-1 basis-48 flex-col gap-1">
        <p className="font-medium text-sm">Northfield Library 4.2</p>
        <p role="status" className="min-h-5 text-muted-foreground text-sm">
          {status === "none" ? words[answer] : "A new version is ready."}
        </p>
      </div>
      {status === "none" ? (
        <Button variant="outline" size="sm" loading={answer === "asking"} onClick={look}>
          Look for updates
        </Button>
      ) : (
        <Button size="sm" loading={status === "applying"} onClick={apply}>
          Reload
        </Button>
      )}
    </div>
  );
}
