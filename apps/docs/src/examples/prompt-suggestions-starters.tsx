"use client";

import { PromptSuggestion, PromptSuggestions } from "glowyx-ui";
import { CalendarDaysIcon, LightbulbIcon, MailIcon, TableIcon } from "lucide-react";
import { useState } from "react";

const starters = [
  {
    title: "Plan a week",
    description: "Meals for four, with a shopping list",
    prompt: "Plan dinners for four people for a week, and write the shopping list.",
    icon: <CalendarDaysIcon />,
  },
  {
    title: "Write a reply",
    description: "To a landlord, polite and firm",
    prompt: "Help me answer my landlord about the broken heating. Be polite and firm.",
    icon: <MailIcon />,
  },
  {
    title: "Explain a table",
    description: "What the figures say, in plain words",
    prompt: "I will paste a table. Tell me in plain words what its figures say.",
    icon: <TableIcon />,
  },
  {
    title: "Find a name",
    description: "Ten ideas for a small bakery",
    prompt: "Give me ten names for a small bakery by a canal.",
    icon: <LightbulbIcon />,
  },
];

export default function PromptSuggestionsStarters() {
  const [asked, setAsked] = useState("");
  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <h3 id="prompt-suggestions-starters" className="m-0 font-semibold text-xl">
        What can I help with?
      </h3>
      <PromptSuggestions
        layout="grid"
        aria-labelledby="prompt-suggestions-starters"
        onSuggestionClick={setAsked}
      >
        {starters.map(({ title, description, prompt, icon }) => (
          <PromptSuggestion key={title} value={prompt} description={description} icon={icon}>
            {title}
          </PromptSuggestion>
        ))}
      </PromptSuggestions>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {asked && `Sent: ${asked}`}
      </p>
    </div>
  );
}
