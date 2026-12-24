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
  Toggle,
  ToggleGroup,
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
  const [title, setTitle] = useState<string>();
  const [text, setText] = useState("");
  const prompt = useRef<HTMLTextAreaElement>(null);
  const chosen = library.find((entry) => entry.title === title);

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <ToggleGroup
        aria-label="Ready-made prompts"
        variant="outline"
        size="sm"
        value={title ? [title] : []}
        onValueChange={([next]) => setTitle(next)}
      >
        {library.map((entry) => (
          <Toggle key={entry.title} value={entry.title}>
            {entry.title}
          </Toggle>
        ))}
      </ToggleGroup>
      {chosen && (
        <PromptTemplate
          key={chosen.title}
          template={chosen.template}
          fields={chosen.fields}
          label={chosen.title}
          labels={{ use: "Put it in the prompt" }}
          onUse={(filled) => {
            setText(filled);
            setTitle(undefined);
            prompt.current?.focus();
          }}
        >
          <PromptTemplateText />
          <PromptTemplateActions showPreview={false}>
            <Button type="reset" variant="ghost">
              Start again
            </Button>
          </PromptTemplateActions>
        </PromptTemplate>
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
