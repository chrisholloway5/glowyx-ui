"use client";

import { Button, useTextStream } from "glowyx-ui";
import { useState } from "react";

const answer =
  "Bring the kneaded dough back to room temperature first; that takes an hour. Then fold it four times, let it rest for twenty minutes, and shape it. If it tears, it isn't ready: wait ten minutes more. 🍞";

/** Stands in for your server, which writes a few letters at a time. */
function askServer(signal: AbortSignal) {
  return new ReadableStream<string>({
    async start(controller) {
      await new Promise((done) => setTimeout(done, 700));
      for (let at = 0; at < answer.length && !signal.aborted; at += 4) {
        controller.enqueue(answer.slice(at, at + 4));
        await new Promise((done) => setTimeout(done, 60));
      }
      if (!signal.aborted) controller.close();
    },
  });
}

const says = {
  submitted: "Thinking.",
  streaming: "Writing the answer.",
  finished: "The answer is there.",
  stopped: "You stopped the answer.",
  failed: "The answer broke off.",
};

export default function UseTextStreamBasic() {
  const { text, status, start, stop } = useTextStream();
  const [end, setEnd] = useState<"finished" | "stopped" | "failed">();
  const isRunning = status === "submitted" || status === "streaming";

  const ask = async () => {
    setEnd(undefined);
    const { reason } = await start(askServer);
    setEnd(reason);
  };

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <p className="font-medium text-sm">My dough was in the fridge all night. What now?</p>
      <p className="min-h-32 text-sm leading-relaxed">{text}</p>
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={isRunning ? stop : ask}>
          {isRunning ? "Stop" : text ? "Ask again" : "Ask"}
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          {isRunning ? says[status] : end && says[end]}
        </p>
      </div>
    </div>
  );
}
