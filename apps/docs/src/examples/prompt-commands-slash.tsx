"use client";

import {
  PromptCommands,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import { FileText, Languages, ListChecks, Scissors, Table } from "lucide-react";

const commands = [
  {
    label: "summarise",
    description: "Shorten a text to what matters",
    keywords: ["shorter", "tl;dr"],
    icon: <Scissors />,
  },
  { label: "translate", description: "Into another language", icon: <Languages /> },
  { label: "table", description: "Set out facts in rows and columns", icon: <Table /> },
  { label: "tasks", description: "Turn notes into a list to tick off", icon: <ListChecks /> },
  { label: "letter", description: "Write it as a formal letter", icon: <FileText /> },
];

export default function PromptCommandsSlash() {
  return (
    <PromptInput label="Ask" className="max-w-xl" onSubmit={({ text }) => console.log(text)}>
      <PromptCommands trigger="/" items={commands} label="Commands" />
      <PromptInputTextarea placeholder="Ask anything, or type / for a command" />
      <PromptInputToolbar>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
