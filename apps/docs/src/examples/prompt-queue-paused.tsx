"use client";

import {
  type ChatStatus,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptQueue,
} from "glowyx-ui";
import { useState } from "react";

export default function PromptQueuePaused() {
  const [items, setItems] = useState([
    { id: "1", text: "Book the train for the same day" },
    { id: "2", text: "Find a hotel near the station" },
  ]);
  const [status, setStatus] = useState<ChatStatus>("error");
  const [note, setNote] = useState("The last answer broke off.");

  const send = (text: string) => {
    setStatus("streaming");
    setNote(`Working on: ${text}`);
  };
  return (
    <div className="w-full max-w-xl">
      <p role="status" className="wrap-anywhere mb-4 px-4 text-muted-foreground text-sm">
        {note}
      </p>
      <PromptQueue
        items={items}
        onItemsChange={setItems}
        onSendNow={(item) => send(item.text)}
        paused={status === "error"}
        onResume={() => {
          if (items[0]) send(items[0].text);
          setItems(items.slice(1));
        }}
      />
      <PromptInput
        canQueue
        status={status}
        onStop={() => {
          setStatus("error");
          setNote("You stopped the answer.");
        }}
        onSubmit={({ text }) => send(text)}
      >
        <PromptInputTextarea placeholder="Ask about your trip" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
