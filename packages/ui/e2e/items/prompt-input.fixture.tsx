import {
  PromptInput,
  PromptInputAttach,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  usePromptInput,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Insert({ name, words }: { name: string; words: string[] }) {
  const { insertText } = usePromptInput();
  return (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        for (const word of words) insertText(word, { spaced: true });
      }}
    >
      {name}
    </button>
  );
}

function Page() {
  const [log, setLog] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const add = (line: string) => setLog((all) => [...all, line]);
  return (
    <main>
      <PromptInput
        status={running ? "streaming" : "idle"}
        onStop={() => {
          setRunning(false);
          add("stop");
        }}
        onSubmit={({ text }) => {
          setRunning(true);
          add(`send ${text}`);
        }}
        onFiles={(files, { source }) => add(`${source} ${files.map(({ name }) => name).join()}`)}
      >
        <PromptInputTextarea maxRows={4} />
        <PromptInputToolbar data-testid="toolbar">
          <PromptInputAttach />
          <Insert name="Insert" words={["two"]} />
          <Insert name="Dictate" words={["two", "and"]} />
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <ol>
        {log.map((line, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a log only grows
          <li key={index}>{line}</li>
        ))}
      </ol>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
