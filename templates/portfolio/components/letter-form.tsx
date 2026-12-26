"use client";

import {
  DateField,
  FileUpload,
  MessageForm,
  type MessageFormControlProps,
  useToday,
} from "glowyx-ui";
import type { files as ourFiles } from "@/content/contact";
import type { Page } from "@/content/site";
import { labels, locale, words } from "@/content/words";
import { isPretend, send } from "@/lib/send";

/** A day from today on. One that has passed can be typed, and the form says what is wrong with it. */
function DayFromToday(props: MessageFormControlProps) {
  return <DateField {...props} locale={locale} labels={labels.day} min={useToday()} />;
}

export interface LetterFormProps {
  topics: readonly string[];
  budgets: readonly string[];
  files: typeof ourFiles;
  /** When you answer. */
  reply: string;
  /** Where the letter can go as a mail when sending fails. */
  mailTo: string;
  /** The privacy notice. */
  privacy: Pick<Page, "title" | "href">;
}

/** Outside of the form: made anew at each render, they would forget what they hold. */
const controls = { day: DayFromToday, files: FileUpload };

/** The form of the page Contact. What it asks stands here, and what it offers in content/contact.ts. */
export function LetterForm({ topics, budgets, files, reply, mailTo, privacy }: LetterFormProps) {
  return (
    <MessageForm
      aria-label={words.form.name}
      size="lg"
      onSend={send}
      mailTo={mailTo}
      keepDraft="letter"
      topics={topics}
      controls={controls}
      fields={[
        "name",
        "email",
        { name: "topic", label: words.form.topic },
        { name: "budget", label: words.form.budget, kind: "select", options: budgets },
        {
          name: "day",
          label: words.form.day,
          kind: "day",
          description: words.form.dayHint,
          span: "full",
        },
        { name: "message", label: words.form.letter },
        {
          name: "files",
          label: words.form.files,
          description: files.hint,
          props: {
            accept: files.accept,
            maxFiles: files.most,
            maxSize: files.megabytes * 1024 * 1024,
            locale,
            labels: labels.files,
          },
        },
      ]}
      sendLabel={words.form.send}
      reply={reply}
      privacy={
        <>
          {words.form.privacy} <a href={privacy.href}>{privacy.title}</a>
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
      labels={{ ...labels.form, sent: words.form.sent }}
    />
  );
}
