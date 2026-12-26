"use client";

import { DateField, Link, MessageForm, type MessageFormControlProps, useToday } from "glowyx-ui";
import type { files as ourFiles } from "@/content/contact";
import { isPretend, send } from "@/lib/send";

/** A day from today on. One that has passed can be typed, and the form says what is wrong with it. */
function DayFromToday(props: MessageFormControlProps) {
  return <DateField {...props} min={useToday()} />;
}

export interface LetterFormProps {
  topics: readonly string[];
  budgets: readonly string[];
  files: typeof ourFiles;
  /** When you answer. */
  reply: string;
  /** Where the letter can go as a mail when sending fails. */
  mailTo: string;
  /** The address of the privacy notice. */
  privacy: string;
}

/** The form of the page Contact. What it asks stands here, and what it offers in content/contact.ts. */
export function LetterForm({ topics, budgets, files, reply, mailTo, privacy }: LetterFormProps) {
  return (
    <MessageForm
      aria-label="Write to me"
      size="lg"
      onSend={send}
      mailTo={mailTo}
      keepDraft="letter"
      topics={topics}
      controls={{ day: DayFromToday }}
      fields={[
        "name",
        "email",
        { name: "topic", label: "What is it?" },
        { name: "budget", label: "Budget", kind: "select", options: budgets },
        {
          name: "day",
          label: "When does it have to be there?",
          kind: "day",
          description: "Leave it empty if there is no hurry.",
          span: "full",
        },
        { name: "message", label: "Your letter" },
        {
          name: "files",
          label: "Files",
          description: files.hint,
          props: {
            accept: files.accept,
            maxFiles: files.most,
            maxSize: files.megabytes * 1024 * 1024,
          },
        },
      ]}
      sendLabel="Send the letter"
      reply={reply}
      privacy={
        <>
          What you write is only for my answer. <Link href={privacy}>Privacy</Link>
        </>
      }
      sentDetails={
        isPretend && (
          <>
            This is a sample, and nothing was sent. Put your request into{" "}
            <code className="whitespace-nowrap">lib/send.ts</code>.
          </>
        )
      }
      labels={{ sent: "I have your letter" }}
    />
  );
}
