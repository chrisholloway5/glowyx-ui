"use client";

import { Button, Input, useKeyboardInset } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseKeyboardInsetComposer() {
  const [writing, setWriting] = useState(false);
  const [replies, setReplies] = useState<string[]>([]);
  const { ref } = useKeyboardInset();
  const start = useRef<HTMLButtonElement>(null);

  function close() {
    setWriting(false);
    start.current?.focus();
  }

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <p className="rounded-lg bg-muted px-4 py-2 text-sm">
        The boat leaves at nine. Shall I bring the tent?
      </p>
      <ul aria-label="Your replies" className="contents">
        {replies.map((reply, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: replies are only ever added at the end.
            key={index}
            className="wrap-anywhere list-none self-end rounded-lg bg-primary px-4 py-2 text-primary-foreground text-sm"
          >
            {reply}
          </li>
        ))}
      </ul>
      <Button ref={start} variant="outline" onClick={() => setWriting(true)}>
        Reply
      </Button>
      {writing && (
        <form
          ref={ref}
          aria-label="Reply"
          className="fixed inset-x-0 bottom-[var(--glowyx-keyboard-inset,0px)] z-40 flex gap-2 border-border border-t bg-card p-3"
          onSubmit={(event) => {
            event.preventDefault();
            const reply = String(new FormData(event.currentTarget).get("reply")).trim();
            if (reply) setReplies([...replies, reply]);
            close();
          }}
          onKeyDown={(event) => {
            // Escape in the middle of a word written with an input method belongs to that word.
            if (event.key === "Escape" && !event.nativeEvent.isComposing) close();
          }}
        >
          <Input
            // It opens at a press on Reply, which is a wish to write.
            autoFocus
            name="reply"
            aria-label="Your reply"
            autoComplete="off"
            className="min-w-0 flex-1"
          />
          <Button type="submit">Send</Button>
        </form>
      )}
    </div>
  );
}
