"use client";

import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptQueue,
} from "glowyx-ui";
import { useState } from "react";

export default function PromptQueueEdit() {
  const [items, setItems] = useState([
    { id: "1", text: "Translate the menu into Portuguese" },
    { id: "2", text: "Suggest a wine for each main course" },
  ]);
  const [text, setText] = useState("Leave out the dishes with nuts");
  return (
    <div className="w-full max-w-xl">
      <PromptQueue
        items={items}
        onItemsChange={setItems}
        // What stood in the box goes back into the queue, in the place of the prompt.
        onEdit={(item) => {
          setText(item.text);
          return text;
        }}
      />
      <PromptInput canQueue status="streaming" value={text} onValueChange={setText}>
        <PromptInputTextarea />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
