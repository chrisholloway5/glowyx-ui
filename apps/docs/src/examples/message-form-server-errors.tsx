"use client";

import { MessageForm, type MessageFormValues } from "glowyx-ui";

/** Send it as it is, and then with another address. */
async function send({ email }: MessageFormValues) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (email?.endsWith(".org")) {
    return { errors: { email: "This address can't get mail. Is it ines@example.com?" } };
  }
  throw new Error("There is no server behind this example.");
}

export default function MessageFormServerErrors() {
  return (
    <MessageForm
      className="max-w-lg"
      defaultValues={{
        name: "Ines Duarte",
        email: "ines@example.org",
        message: "Is the workshop open on Saturday?",
      }}
      onSend={send}
      onError={() => {}}
      mailTo="hello@example.com"
    />
  );
}
