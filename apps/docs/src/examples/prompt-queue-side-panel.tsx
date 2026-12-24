"use client";

import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptQueue,
} from "glowyx-ui";
import { useState } from "react";

export default function PromptQueueSidePanel() {
  const [items, setItems] = useState([
    { id: "1", text: "Rename the column to Net price" },
    { id: "2", text: "Sort the table by date, the newest first" },
    { id: "3", text: "Add a row with the sums at the end" },
  ]);
  return (
    <div className="w-full max-w-80">
      <PromptQueue
        size="sm"
        items={items}
        onItemsChange={setItems}
        onSendNow={() => {}}
        defaultOpen={false}
      />
      <PromptInput size="sm" canQueue status="streaming">
        <PromptInputTextarea placeholder="Change this table" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
