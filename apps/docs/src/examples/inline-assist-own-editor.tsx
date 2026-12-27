"use client";

import { InlineAssist, InlineAssistTrigger } from "glowyx-ui";
import { useRef, useState } from "react";

export default function InlineAssistOwnEditor() {
  const [title, setTitle] = useState("Minutes of the meeting about the new bicycle stands");
  const heading = useRef<HTMLHeadingElement>(null);

  return (
    <div className="flex w-full max-w-lg items-center gap-2">
      <h3 ref={heading} className="min-w-0 flex-1 font-medium text-lg">
        {title}
      </h3>
      <InlineAssist
        value={title}
        anchor={heading}
        commands={[{ value: "shorter", label: "Shorter" }]}
        // Your own request goes here.
        onRequest={() => "New bicycle stands: minutes"}
        onAccept={setTitle}
      >
        <InlineAssistTrigger label="Change the title" />
      </InlineAssist>
    </div>
  );
}
