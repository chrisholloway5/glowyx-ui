"use client";

import { Button, TransferProgressIcon } from "glowyx-ui";
import { useEffect, useState } from "react";

type State = "idle" | "waiting" | "running" | "done" | "failed";

/** What a press on the button does in each state. */
const names = {
  idle: "Download",
  waiting: "Cancel",
  running: "Cancel",
  done: "Open",
  failed: "Try again",
};

export default function TransferProgressIconFileRow() {
  const [state, setState] = useState<State>("idle");
  const [percent, setPercent] = useState(0);
  const [broken, setBroken] = useState(false);

  // In an app, the numbers come from the request. Here it breaks off half way, once.
  useEffect(() => {
    if (state !== "waiting" && state !== "running") return;
    const timer = setTimeout(
      () => {
        if (state === "waiting") return setState("running");
        if (percent === 100) return setState("done");
        if (percent === 48 && !broken) {
          setBroken(true);
          return setState("failed");
        }
        setPercent(Math.min(100, percent + 12));
      },
      state === "waiting" ? 1500 : 350,
    );
    return () => clearTimeout(timer);
  }, [state, percent, broken]);

  const words = {
    idle: "24 MB",
    waiting: "Waiting",
    running: `${percent}% of 24 MB`,
    done: "Downloaded, 24 MB",
    failed: "The connection broke off",
  };

  const press = () => {
    if (state === "waiting" || state === "running") return setState("idle");
    if (state === "done") return; // An app opens the file here.
    setPercent(0);
    setState("waiting");
  };

  return (
    <div className="flex w-full max-w-sm items-center gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="min-w-0 flex-1 text-sm">
        <p className="wrap-anywhere font-medium">harbour-survey-2026.zip</p>
        <p className="text-muted-foreground tabular-nums">{words[state]}</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`${names[state]} harbour-survey-2026.zip`}
        onClick={press}
      >
        <TransferProgressIcon size="lg" state={state} value={percent / 100} />
      </Button>
      <p role="status" className="sr-only">
        {state === "done" || state === "failed" ? words[state] : ""}
      </p>
    </div>
  );
}
