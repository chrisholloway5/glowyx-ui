"use client";

import {
  PromptCommands,
  PromptCommandsEmpty,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  useAsyncOptions,
} from "glowyx-ui";

const issues = [
  { id: 118, label: "118-door-sticks", description: "The door of the boathouse sticks" },
  { id: 124, label: "124-lamp-flickers", description: "The lamp at the end of the pier flickers" },
  { id: 131, label: "131-paint-railing", description: "Paint the railing before the season" },
  { id: 140, label: "140-lost-key", description: "Who has the key to the shed?" },
];

/** Stands for your own request, such as fetch(`/api/issues?q=${query}`, { signal }). */
async function findIssues(query: string, signal: AbortSignal) {
  await new Promise((resolve) => setTimeout(resolve, 500));
  signal.throwIfAborted();
  const typed = query.toLowerCase();
  return issues.filter((issue) =>
    `${issue.label} ${issue.description}`.toLowerCase().includes(typed),
  );
}

export default function PromptCommandsServerSearch() {
  // It asks after a pause in the typing, and drops the answer to an older query.
  const { items, status, setQuery } = useAsyncOptions({
    load: async ({ query, signal }) => ({ items: await findIssues(query, signal) }),
  });
  return (
    <PromptInput label="Report" className="max-w-xl">
      <PromptCommands
        trigger="#"
        label="Issues"
        items={items}
        filter={null}
        loading={status === "waiting" || status === "loading"}
        onQueryChange={(query) => setQuery(query)}
        insert={(issue) => `#${issue.id}`}
        empty={
          <PromptCommandsEmpty>{(query) => `No issue is about “${query}”.`}</PromptCommandsEmpty>
        }
      />
      <PromptInputTextarea placeholder="Type # to name an issue" />
      <PromptInputToolbar>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
