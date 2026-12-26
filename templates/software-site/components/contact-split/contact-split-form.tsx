"use client";

import { MessageForm, type MessageFormSend } from "glowyx-ui";
import type { ReactNode } from "react";
import { labels as ourLabels } from "./contact-split-data";

/**
 * Stands in for your server, and sends nothing. Put your own request here, and take `sentDetails` out below:
 * it says so to everybody who tries the form.
 */
const send: MessageFormSend = async () => {
  await new Promise((done) => setTimeout(done, 900));
};

export interface ContactSplitFormProps {
  /** The name of the form, for a screen reader. */
  label: string;
  topics: readonly string[];
  reply: ReactNode;
  privacy: ReactNode;
  /** Where the text can go by mail when sending fails. */
  mailTo: string | undefined;
  headingLevel: 2 | 3 | 4 | 5 | 6;
  labels: Partial<typeof ourLabels> | undefined;
}

/** The form of the section: the one part of it that runs in the browser. */
export function ContactSplitForm({
  label,
  topics,
  labels: ownLabels,
  ...props
}: ContactSplitFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <MessageForm
      {...props}
      aria-label={label}
      topics={topics.length > 0 ? topics : undefined}
      onSend={send}
      sendLabel={labels.send}
      sentDetails={
        <>
          This is a sample, and nothing was sent. Put your request into{" "}
          <code className="whitespace-nowrap">contact-split-form.tsx</code>.
        </>
      }
      labels={labels}
    />
  );
}
