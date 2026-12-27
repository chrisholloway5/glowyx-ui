"use client";

import { MessageForm } from "glowyx-ui";

/** Write something and load the page again. */
export default function MessageFormDraft() {
  return (
    <MessageForm
      className="max-w-lg"
      keepDraft="contact"
      fields={["email", "message"]}
      onSend={async () => {
        await new Promise((resolve) => setTimeout(resolve, 900));
      }}
    />
  );
}
