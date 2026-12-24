import { Toaster, toastUndo } from "glowyx-ui";
import { useState } from "react";

export function Archive() {
  const [log, setLog] = useState<string[]>([]);
  const [count, setCount] = useState(0);
  const say = (word: string) => setLog((all) => [...all, word]);

  return (
    <main>
      <button
        type="button"
        onClick={() => {
          setCount(count + 1);
          toastUndo({
            title: `Message ${count + 1} archived`,
            timeout: 60_000,
            shortcut: true,
            onUndo: () => say(`undone ${count + 1}`),
            onCommit: ({ keepalive }) => {
              say(`final ${count + 1}`);
              // For the next page, which can't see this one any more.
              sessionStorage.sent = `${sessionStorage.sent ?? ""}${count + 1} ${keepalive}, `;
            },
          });
        }}
      >
        Archive
      </button>
      <input aria-label="Reply" />
      <output>{log.join(", ")}</output>
      <Toaster />
    </main>
  );
}
