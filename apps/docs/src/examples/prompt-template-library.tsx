"use client";

import {
  Button,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptTemplate,
  PromptTemplateActions,
  type PromptTemplateFields,
  PromptTemplateText,
} from "glowyx-ui";
import { useRef, useState } from "react";

const languages = ["English", "Spanish", "Polish", "Turkish"];

const library: { title: string; template: string; fields?: PromptTemplateFields }[] = [
  {
    title: "Plan a week of meals",
    template: "Plan {days} dinners for {people} people. We don't eat {avoid}.",
    fields: {
      days: { defaultValue: "5" },
      people: { defaultValue: "4" },
      avoid: { placeholder: "fish" },
    },
  },
  {
    title: "Translate a message",
    template: "Translate this into {language}, as one would say it to {reader}: {message}",
    fields: {
      language: { options: languages },
      reader: { placeholder: "a neighbour" },
      message: { multiline: true, placeholder: "paste the message" },
    },
  },
  {
    title: "Explain something",
    template: "Explain {topic} to {reader} in {length}.",
    fields: {
      reader: { placeholder: "a ten-year-old" },
      length: { defaultValue: "three sentences" },
    },
  },
];

export default function PromptTemplateLibrary() {
  const [chosen, setChosen] = useState<(typeof library)[number] | null>(null);
  const [text, setText] = useState("");
  const prompt = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      {chosen ? (
        <PromptTemplate
          key={chosen.title}
          template={chosen.template}
          fields={chosen.fields}
          label={chosen.title}
          labels={{ use: "Put it in the prompt" }}
          onUse={(filled) => {
            setText(filled);
            setChosen(null);
            prompt.current?.focus();
          }}
        >
          <PromptTemplateText />
          <PromptTemplateActions showPreview={false}>
            <Button variant="ghost" onClick={() => setChosen(null)}>
              Back
            </Button>
          </PromptTemplateActions>
        </PromptTemplate>
      ) : (
        <ul aria-label="Ready-made prompts" className="flex flex-wrap gap-2">
          {library.map((entry) => (
            <li key={entry.title}>
              <Button variant="outline" size="sm" onClick={() => setChosen(entry)}>
                {entry.title}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <PromptInput value={text} onValueChange={setText} onSubmit={() => setText("")}>
        <PromptInputTextarea ref={prompt} placeholder="Ask anything, or take a ready-made prompt" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
