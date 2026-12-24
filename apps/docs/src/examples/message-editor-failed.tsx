"use client";

import { Message, MessageEditor } from "glowyx-ui";

/** Stands for your request. It takes a second, and then the connection is gone. */
async function send() {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  throw new Error("offline");
}

export default function MessageEditorFailed() {
  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageEditor
          variant="card"
          autoFocus={false}
          changed
          defaultValue="Write to the landlord that the heating has been cold since Monday."
          hint="Try to send it: this one always fails."
          onSave={send}
          errorLabel={(error) =>
            error instanceof Error && error.message === "offline"
              ? "You are offline. Your text is still here."
              : "Not sent. Your text is still here."
          }
        />
      </Message>
    </div>
  );
}
