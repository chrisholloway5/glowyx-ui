"use client";

import {
  Button,
  ToolCall,
  ToolCallContent,
  ToolCallInput,
  ToolCallTrigger,
  useInterval,
} from "glowyx-ui";
import { MailIcon } from "lucide-react";
import { useState } from "react";

// What a model writes as the input of a tool, one piece after the other.
const input =
  '{"to":"mara@example.com","subject":"Your parcel leaves tomorrow","text":"Hello Mara, the shelf is packed and leaves us tomorrow morning. You will get a number to follow it by noon."}';

export default function ToolCallStreamingInput() {
  const [length, setLength] = useState(112);
  const [isRunning, setRunning] = useState(false);
  const isWhole = length >= input.length;
  useInterval(() => setLength(length + 5), isRunning && !isWhole ? 50 : null);

  return (
    <div className="flex w-full max-w-xl flex-col items-start gap-3">
      <ToolCall
        name="send_mail"
        status={isWhole ? "done" : "running"}
        defaultOpen
        className="w-full"
      >
        <ToolCallTrigger
          icon={<MailIcon />}
          title={isWhole ? "Wrote to Mara" : "Writing to Mara"}
        />
        <ToolCallContent>
          <ToolCallInput label="Mail" value={input.slice(0, length)} />
        </ToolCallContent>
      </ToolCall>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setLength(0);
          setRunning(true);
        }}
      >
        Write it again
      </Button>
    </div>
  );
}
