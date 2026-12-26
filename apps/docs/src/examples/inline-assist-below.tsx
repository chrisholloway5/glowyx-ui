"use client";

import { InlineAssist, InlineAssistTrigger, Textarea } from "glowyx-ui";
import { PenLineIcon } from "lucide-react";
import { useRef } from "react";

export default function InlineAssistBelow() {
  const field = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="flex w-full max-w-lg items-start gap-2">
      <Textarea
        ref={field}
        aria-label="Story"
        rows={4}
        defaultValue="The ferry was late, and by the time it came the shop had closed."
      />
      <InlineAssist
        field={field}
        insertable
        commands={[{ value: "go-on", label: "Go on from here" }]}
        // Your own request goes here.
        onRequest={() => "So they sat on the wall and shared the last apple."}
      >
        <InlineAssistTrigger label="Go on writing">
          <PenLineIcon aria-hidden="true" />
        </InlineAssistTrigger>
      </InlineAssist>
    </div>
  );
}
