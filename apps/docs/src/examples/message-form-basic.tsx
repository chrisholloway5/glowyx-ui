"use client";

import { MessageForm } from "glowyx-ui";

/** Stands in for a request to your server. */
async function send() {
  await new Promise((resolve) => setTimeout(resolve, 900));
}

export default function MessageFormBasic() {
  return (
    <MessageForm
      className="max-w-lg"
      onSend={send}
      reply="We answer within two working days."
      privacy={
        <>
          Your address is only for the answer. <a href="#privacy">Privacy notice</a>
        </>
      }
    />
  );
}
