"use client";

import { Button, Input, useComposing } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseComposingChat() {
  const ref = useRef<HTMLFormElement>(null);
  const { isComposing } = useComposing(ref);
  const [text, setText] = useState("");
  const [sent, setSent] = useState(["Lunch at twelve?"]);

  const send = () => {
    if (!text.trim()) return;
    setSent([...sent, text.trim()]);
    setText("");
  };

  return (
    <form
      ref={ref}
      className="flex w-full max-w-sm flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <ol className="flex flex-col gap-1 text-sm" aria-label="Messages" aria-live="polite">
        {sent.map((message, at) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: messages are only added.
          <li key={at} className="break-words rounded-md border border-border px-3 py-2">
            <bdi>{message}</bdi>
          </li>
        ))}
      </ol>
      <div className="flex gap-2">
        <Input
          aria-label="Message"
          className="min-w-0 flex-1"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // The Enter that ends a word would submit the form.
            if (event.key === "Enter" && isComposing(event)) event.preventDefault();
          }}
        />
        <Button type="submit">Send</Button>
      </div>
    </form>
  );
}
