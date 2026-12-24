"use client";

import { Button, InlineMessage, useAsyncAction } from "glowyx-ui";
import { useRef, useState } from "react";

/** A pause that ends at once when the run is cancelled. */
function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

export default function UseAsyncActionRetry() {
  const [attempt, setAttempt] = useState(0);
  const calls = useRef(0);

  /** Stands for a server that fails five times and then works. */
  async function upload(signal: AbortSignal) {
    await pause(500, signal);
    calls.current += 1;
    if (calls.current % 6 !== 0) throw new Error("The server didn't answer.");
    return "12 photos uploaded.";
  }

  const { run, cancel, pending, error, data } = useAsyncAction(async ({ signal }) => {
    for (let count = 1; ; count += 1) {
      setAttempt(count);
      try {
        return await upload(signal);
      } catch (reason) {
        if (signal.aborted || count === 3) throw reason;
        // Longer each time: 500 ms, then a second.
        await pause(250 * 2 ** count, signal);
      }
    }
  });

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <div className="flex flex-wrap gap-2">
        <Button loading={pending} onClick={() => run()}>
          {error ? "Try again" : "Upload photos"}
        </Button>
        <Button variant="outline" focusableWhenDisabled disabled={!pending} onClick={cancel}>
          Cancel
        </Button>
      </div>
      {/* Always there, or screen readers would miss what comes. */}
      <InlineMessage live="polite" tone={error ? "error" : "default"} className="min-h-6">
        {pending
          ? `Attempt ${attempt} of 3`
          : error instanceof Error
            ? `Not uploaded after three attempts. ${error.message}`
            : data}
      </InlineMessage>
    </div>
  );
}
