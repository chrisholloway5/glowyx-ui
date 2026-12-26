"use client";

import { AskSelection, Button } from "glowyx-ui";
import { LanguagesIcon, LightbulbIcon, ScissorsIcon } from "lucide-react";
import { useRef, useState } from "react";

const actions = [
  { value: "Explain", label: "Explain", icon: <LightbulbIcon /> },
  { value: "Shorten", label: "Shorten", icon: <ScissorsIcon /> },
  { value: "Translate", label: "Translate", icon: <LanguagesIcon /> },
];

export default function AskSelectionAsk() {
  const [question, setQuestion] = useState("");
  const words = useRef<HTMLSpanElement>(null);

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <AskSelection
        actions={actions}
        // Your own request goes here.
        onAction={(value, { text }) => setQuestion(`${value}: ${text}`)}
      >
        <p className="leading-7">
          The deposit is held by an independent scheme, and not by the landlord.{" "}
          <span ref={words}>It is paid back within ten days</span> once both sides agree on the
          amount. If they don't, the scheme decides, and that costs nothing.
        </p>
      </AskSelection>
      <div className="flex items-center gap-3 border-border border-t pt-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (words.current) getSelection()?.selectAllChildren(words.current);
          }}
        >
          Mark some words
        </Button>
        <p role="status" className="wrap-anywhere min-w-0 flex-1 text-muted-foreground text-sm">
          {question || "Or mark some yourself."}
        </p>
      </div>
    </div>
  );
}
