import {
  Dialog,
  DialogContent,
  DialogTitle,
  PromptCommands,
  type PromptCommandsProps,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

interface Entry {
  label: string;
}
const commands: Entry[] = ["summarise", "translate", "table", "tasks", "letter"].map((label) => ({
  label,
}));
const people = [
  { label: "People", items: Array.from({ length: 30 }, (_, i) => ({ label: `person-${i}` })) },
];

function Prompt({ label, ...props }: PromptCommandsProps<Entry> & { label: string }) {
  // This draws the text box again, too.
  const [query, setQuery] = useState("");
  const [sent, setSent] = useState("");
  return (
    <div data-query={query}>
      <PromptInput label={`${label} form`} onSubmit={({ text }) => setSent(text)}>
        <PromptCommands {...props} items={props.items as Entry[]} onQueryChange={setQuery} />
        <PromptInputTextarea label={label} />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <output>{sent}</output>
    </div>
  );
}

function Page() {
  const [inDialog, setInDialog] = useState(false);
  return (
    <main style={{ display: "flex", flexDirection: "column", gap: 300, width: 500 }}>
      <Prompt label="Top" trigger="/" items={commands} />
      <Prompt label="Middle" trigger="/" items={commands} />
      <Prompt label="People" trigger="@" items={people} />
      <button type="button" onClick={() => setInDialog(true)}>
        In a dialog
      </button>
      <Dialog open={inDialog} onOpenChange={setInDialog}>
        <DialogContent>
          <DialogTitle>Ask</DialogTitle>
          <Prompt label="Inside" trigger="/" items={commands} />
        </DialogContent>
      </Dialog>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
