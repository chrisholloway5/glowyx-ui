"use client";

import {
  PromptCommands,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import { Eraser, Undo2 } from "lucide-react";
import { useState } from "react";

const first = ["When is high water today?", "At 14:20, and again at 2:45 in the night."];

export default function PromptCommandsCommandThatActs() {
  const [messages, setMessages] = useState(first);
  const commands = [
    {
      label: "clear",
      description: "Take all messages out of this chat",
      icon: <Eraser />,
      disabled: messages.length === 0,
      run: () => setMessages([]),
    },
    {
      label: "restore",
      description: "Bring the first two back",
      icon: <Undo2 />,
      run: () => setMessages(first),
    },
  ];
  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <ul className="flex min-h-20 flex-col gap-2 text-sm">
        {messages.map((message, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: messages only come at the end
          <li key={index} className="wrap-anywhere">
            {message}
          </li>
        ))}
      </ul>
      <PromptInput onSubmit={({ text }) => setMessages((all) => [...all, text])}>
        <PromptCommands
          trigger="/"
          label="Commands"
          items={commands}
          // Nothing stays in the text: the command has done its work.
          insert={() => null}
          onItemClick={(command) => command.run()}
        />
        <PromptInputTextarea placeholder="Type /clear" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
