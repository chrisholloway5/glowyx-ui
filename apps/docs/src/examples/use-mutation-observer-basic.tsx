"use client";

import { useMutationObserver } from "glowyx-ui";
import { useId, useRef, useState } from "react";

const start = "Type here, and the count follows.";

const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

export default function UseMutationObserverBasic() {
  const id = useId();
  const editor = useRef<HTMLDivElement>(null);
  const [words, setWords] = useState(() => countWords(start));

  // biome-ignore lint/performance/useDomNodeTextContent: that one makes a word of the end of a line and the next
  const count = () => setWords(countWords(editor.current?.innerText ?? ""));

  // React knows nothing of what is typed into an element like this.
  useMutationObserver(editor, count, {
    childList: true,
    characterData: true,
    subtree: true,
  });

  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <p id={id} className="font-medium text-sm">
        Your note
      </p>
      {/* biome-ignore lint/a11y/useSemanticElements: an editor of somebody else, such as for rich text */}
      <div
        ref={editor}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        tabIndex={0}
        aria-multiline="true"
        aria-labelledby={id}
        className="min-h-28 rounded-lg border border-border bg-card p-3 text-sm"
      >
        {start}
      </div>
      <p className="text-muted-foreground text-sm tabular-nums">
        {words} {words === 1 ? "word" : "words"}
      </p>
    </div>
  );
}
