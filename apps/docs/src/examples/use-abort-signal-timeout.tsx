"use client";

import { Button, useAbortSignal } from "glowyx-ui";
import { useState } from "react";

/** Stands for a slow server, which takes four seconds. */
function report(signal: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
    setTimeout(() => resolve("The report is ready."), 4000);
  });
}

export default function UseAbortSignalTimeout() {
  const { next, abort } = useAbortSignal();
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");

  const load = async () => {
    setIsLoading(true);
    setMessage("Loading. It gives up after two seconds.");
    const signal = next({ timeout: 2000 });
    try {
      setMessage(await report(signal));
    } catch (error) {
      if (!signal.aborted) throw error;
      setMessage(signal.reason.name === "TimeoutError" ? "It took too long." : "Stopped.");
    }
    setIsLoading(false);
  };

  return (
    <div className="flex w-full max-w-xs flex-col items-start gap-3">
      <Button
        variant={isLoading ? "outline" : "default"}
        onClick={isLoading ? () => abort() : load}
      >
        {isLoading ? "Stop" : "Load the report"}
      </Button>
      <p role="status" className="min-h-5 text-sm">
        {message}
      </p>
    </div>
  );
}
