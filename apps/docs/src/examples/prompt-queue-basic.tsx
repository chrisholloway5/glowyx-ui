"use client";

import {
  type ChatStatus,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptQueue,
  type PromptQueueEntry,
  useInterval,
} from "glowyx-ui";
import { useRef, useState } from "react";

const waiting: PromptQueueEntry[] = [
  { id: "1", text: "Then write a test for the empty cart" },
  { id: "2", text: "Compare the totals with this export", attachments: 2 },
  { id: "3", text: "Sum up what changed for the release notes" },
];

export default function PromptQueueBasic() {
  const [running, setRunning] = useState<string | null>("Round the prices in the cart");
  const [items, setItems] = useState(waiting);
  const [text, setText] = useState("");
  const ids = useRef(waiting.length);
  const status: ChatStatus = running ? "streaming" : "idle";

  // Stands for the end of the answer: only then the first prompt that waits is sent.
  const next = () => {
    setRunning(items[0]?.text ?? null);
    setItems(items.slice(1));
  };
  useInterval(next, running ? 12_000 : null);

  return (
    <div className="w-full max-w-xl">
      <p className="wrap-anywhere mb-4 px-4 text-muted-foreground text-sm">
        {running ? `Working on: ${running}` : items.length > 0 ? "Stopped." : "All done."}
      </p>
      <PromptQueue
        items={items}
        // After Stop nothing is sent until somebody says so.
        paused={!running}
        onResume={next}
        onItemsChange={setItems}
        onSendNow={(item) => setRunning(item.text)}
        onEdit={(item) => {
          setText(item.text);
          return text;
        }}
      />
      <PromptInput
        canQueue
        status={status}
        onStop={() => setRunning(null)}
        value={text}
        onValueChange={setText}
        onSubmit={(message) => {
          setText("");
          if (!running) setRunning(message.text);
          else {
            ids.current += 1;
            setItems([...items, { id: `${ids.current}`, text: message.text }]);
          }
        }}
      >
        <PromptInputTextarea placeholder="Ask for more while it works" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
