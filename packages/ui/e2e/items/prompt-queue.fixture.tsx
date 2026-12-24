import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptQueue,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [items, setItems] = useState([
    { id: "a", text: "Add a test" },
    { id: "b", text: "Fix the types" },
    { id: "c", text: "Write the notes" },
  ]);
  const [text, setText] = useState("");
  return (
    <div>
      <div style={{ maxWidth: 600 }}>
        <PromptQueue
          items={items}
          onItemsChange={setItems}
          onSendNow={() => {}}
          onEdit={(item) => {
            setText(item.text);
            return text;
          }}
        />
        <PromptInput value={text} onValueChange={setText}>
          <PromptInputTextarea />
          <PromptInputToolbar>
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInput>
      </div>
      {/* Takes no focus, as the end of an answer. */}
      <output onPointerDown={() => setItems((all) => all.slice(1))}>Answer</output>
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
