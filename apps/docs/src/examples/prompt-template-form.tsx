"use client";

import { Card, CardContent, PromptTemplate } from "glowyx-ui";
import { useState } from "react";

export default function PromptTemplateForm() {
  const [prompt, setPrompt] = useState("");
  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <PromptTemplate
          layout="form"
          template={
            "Turn these notes into {kind} for {reader}. Keep it to {length}.\n\nThe notes:\n{notes}"
          }
          fields={{
            kind: {
              label: "What to write",
              options: ["a letter", "minutes", "a summary"],
              defaultValue: "minutes",
            },
            reader: {
              label: "Who reads it",
              description: "Say what they know already, and what they don't.",
              placeholder: "parents who missed the evening",
            },
            length: { label: "Length", defaultValue: "one page" },
            notes: {
              label: "Your notes",
              description: "Paste them as they are.",
              multiline: true,
            },
          }}
          onUse={setPrompt}
        />
        <p
          role="status"
          className="wrap-anywhere mt-4 whitespace-pre-wrap text-muted-foreground text-sm empty:hidden"
        >
          {prompt && `Asked: ${prompt}`}
        </p>
      </CardContent>
    </Card>
  );
}
