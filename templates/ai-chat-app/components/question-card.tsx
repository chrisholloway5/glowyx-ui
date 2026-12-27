"use client";

import {
  Attachment,
  AttachmentInfo,
  AttachmentList,
  AttachmentMedia,
  IconButton,
  Message,
  MessageActions,
  MessageContent,
  MessageEditor,
  MessageVersions,
  ShowMore,
} from "glowyx-ui";
import { PenLine } from "lucide-react";
import { useState } from "react";
import { fileHref, site } from "@/content/site";
import { look, putAnew } from "@/lib/chats";
import { paint } from "@/lib/paint";
import { useSettings } from "@/lib/settings";
import { ROOT, titleOf } from "@/lib/tree";
import type { Turn } from "@/lib/types";

interface QuestionCardProps {
  chat: string;
  turn: Pick<Turn, "question" | "questions">;
  /** Which question of the conversation it is, from 0. */
  place: number;
}

/** A question: a card in a colour of its own, over the whole width of the sheet. */
export function QuestionCard({ chat, turn: { question, questions }, place }: QuestionCardProps) {
  const [isEditing, setEditing] = useState(false);
  const { send } = useSettings();
  const { id, text, files } = question;
  const isShort = text.length <= 120 && !text.includes("\n");

  return (
    <Message
      from="user"
      align="start"
      messageId={id}
      headingLevel={2}
      // A short question is its own heading. Of a long one it is how it begins.
      headingLabel={() => `${place + 1}. ${isShort ? text : titleOf(text)}`}
      style={paint(place)}
      className="mt-0! bg-(--paint) px-4 py-4 text-ink @lg/talk:px-8 @lg/talk:py-5 @2xl/talk:ps-20 @2xl/talk:pe-12"
    >
      {isEditing ? (
        <MessageEditor
          variant="card"
          defaultValue={text}
          submitOn={send}
          hint="What was said so far stays beside it, one press away."
          label="Put the question in other words"
          saveLabel="Ask"
          onSave={(words) => {
            putAnew(chat, id, words);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
          className="w-full max-w-2xl text-foreground"
        />
      ) : (
        <div className="flex w-full items-start gap-3">
          <span
            aria-hidden="true"
            className="shrink-0 font-extrabold font-heading text-xl tabular-nums leading-tight @lg/talk:text-2xl @2xl/talk:-ms-12 @2xl/talk:w-9"
          >
            {place + 1}
          </span>
          <MessageContent
            variant="plain"
            aria-hidden={isShort || undefined}
            className={
              text.length <= 160
                ? "text-balance font-extrabold font-heading text-ink text-xl leading-tight tracking-tight @lg/talk:text-2xl"
                : "max-w-2xl font-medium text-base text-ink"
            }
          >
            {text.length <= 900 ? (
              text
            ) : (
              <ShowMore key={id} lines={8}>
                {text}
              </ShowMore>
            )}
          </MessageContent>
          <IconButton
            size="sm"
            label="Put it in other words"
            onClick={() => setEditing(true)}
            className="-me-2 shrink-0 text-ink hover:bg-ink/10 print:hidden"
          >
            <PenLine />
          </IconButton>
        </div>
      )}
      {files.length > 0 && (
        <AttachmentList label="Files with this question">
          {files.map((file) => (
            <Attachment
              key={file.id}
              name={file.name}
              bytes={file.size}
              href={fileHref(file.id)}
              variant="chip"
              size="sm"
              locale={site.locale}
              className="bg-background text-foreground"
            >
              <AttachmentMedia />
              <AttachmentInfo />
            </Attachment>
          ))}
        </AttachmentList>
      )}
      {questions.length > 1 && !isEditing && (
        <MessageActions label="Ways it was put" size="sm" className="-ms-2 print:hidden">
          <MessageVersions
            count={questions.length}
            index={questions.indexOf(id)}
            onIndexChange={(index) => look(chat, question.after ?? ROOT, questions[index] ?? id)}
            label="Ways it was put"
            previousLabel="The way it was put before"
            nextLabel="The way it was put next"
            describe={(index, count) => `Put in other words, ${index + 1} of ${count}`}
            className="text-ink"
          />
        </MessageActions>
      )}
    </Message>
  );
}
