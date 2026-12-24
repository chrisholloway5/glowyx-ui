"use client";

import { PromptTemplate } from "glowyx-ui";
import { useState } from "react";

export default function PromptTemplateInline() {
  const [prompt, setPrompt] = useState("");
  return (
    <div className="w-full max-w-xl space-y-4">
      <PromptTemplate
        template="Write a {tone} reply to {name} about {topic}."
        fields={{
          tone: { options: ["friendly", "formal", "short"], defaultValue: "friendly" },
          name: { placeholder: "the landlord" },
          topic: { placeholder: "the broken boiler" },
        }}
        onUse={setPrompt}
      />
      <p role="status" className="wrap-anywhere min-h-5 text-muted-foreground text-sm">
        {prompt && `Asked: ${prompt}`}
      </p>
    </div>
  );
}
