"use client";

import {
  type RunStatus,
  ToolCall,
  ToolCallContent,
  ToolCallError,
  ToolCallInput,
  ToolCallOutput,
  ToolCallTrigger,
  useTimeout,
} from "glowyx-ui";
import { WavesIcon } from "lucide-react";
import { useState } from "react";

const tides = { high: ["10:42", "23:05"], low: ["04:31", "16:50"] };

export default function ToolCallErrorExample() {
  const [status, setStatus] = useState<RunStatus>("error");
  const [tries, setTries] = useState(1);
  // Stands in for your tool, which works at the third try.
  useTimeout(() => setStatus(tries < 3 ? "error" : "done"), status === "running" ? 1500 : null);

  const isDone = status === "done";
  return (
    <ToolCall name="get_tides" status={status} className="w-full max-w-xl">
      <ToolCallTrigger
        icon={<WavesIcon />}
        title="Looked up the tides"
        summary={isDone ? "High water at 10:42" : undefined}
      />
      <ToolCallError
        message="The harbour office didn't answer within 10 seconds."
        attempt={tries}
        onRetry={() => {
          setTries(tries + 1);
          setStatus("running");
        }}
      />
      <ToolCallContent>
        <ToolCallInput value={{ harbour: "Whitby", day: "2026-12-24" }} />
        <ToolCallOutput value={isDone ? tides : undefined} />
      </ToolCallContent>
    </ToolCall>
  );
}
