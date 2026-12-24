"use client";

import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptSuggestion,
  PromptSuggestions,
} from "glowyx-ui";
import { BikeIcon, CloudSunIcon, CoffeeIcon, LandmarkIcon, TrainFrontIcon } from "lucide-react";
import { useState } from "react";

const questions = [
  { value: "Will it rain this afternoon?", icon: <CloudSunIcon /> },
  { value: "Where can I rent a bike?", icon: <BikeIcon /> },
  { value: "Which museums are open late?", icon: <LandmarkIcon /> },
  { value: "A quiet café near the station", icon: <CoffeeIcon /> },
  { value: "When does the last train leave?", icon: <TrainFrontIcon /> },
];

export default function PromptSuggestionsScroll() {
  const [asked, setAsked] = useState("");
  return (
    <div className="w-full max-w-sm space-y-3">
      <PromptSuggestions layout="scroll" variant="soft" onSuggestionClick={setAsked}>
        {questions.map(({ value, icon }) => (
          <PromptSuggestion key={value} value={value} icon={icon} />
        ))}
      </PromptSuggestions>
      <PromptInput onSubmit={({ text }) => setAsked(text)}>
        <PromptInputTextarea placeholder="Ask about the city" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <p role="status" className="wrap-anywhere min-h-5 text-muted-foreground text-sm">
        {asked && `Sent: ${asked}`}
      </p>
    </div>
  );
}
