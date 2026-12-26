"use client";

import {
  Button,
  ChatNotice,
  ChatNoticeActions,
  ChatNoticeTitle,
  Message,
  MessageActionCopy,
  MessageActionRetry,
  MessageActions,
  MessageContent,
  MessageTime,
  ThinkingIndicator,
} from "glowyx-ui";
import { FileXIcon } from "lucide-react";
import type { Labels } from "./ai-documents-data";
import { AnswerText } from "./ai-documents-markdown";
import type { Place } from "./ai-documents-reader";
import type { Desk, Passage, Turn } from "./ai-documents-types";

export interface TalkProps extends Pick<Desk, "turns" | "files" | "retry"> {
  /** The ids of the files that are ticked. */
  ticked: readonly string[];
  isBusy: boolean;
  /** Those that were there when the page was opened. They aren't read out. */
  known: ReadonlySet<string>;
  /** What is open beside the conversation. */
  open: Place | undefined;
  onOpen: (passage: Passage, answer: Turn) => void;
  level: 3 | 4;
  labels: Labels;
}

/** Questions and answers, each answer with the passages that it stands on. */
export function Talk({
  turns,
  files,
  retry,
  ticked,
  isBusy,
  known,
  open,
  onOpen,
  level,
  labels,
}: TalkProps) {
  return turns.map((turn) => {
    const { id, from, text, status, passages = [], details } = turn;
    if (from === "user") {
      return (
        <Message
          key={id}
          from="user"
          messageId={id}
          author={labels.you}
          headingLevel={level}
          headingLabel={labels.said}
        >
          <MessageContent>{text}</MessageContent>
        </Message>
      );
    }
    const isWriting = status === "pending" || status === "running";
    return (
      <Message
        key={id}
        from="assistant"
        messageId={id}
        author={labels.assistant}
        status={status}
        statusLabels={labels.status}
        headingLevel={level}
        headingLabel={labels.said}
        // Said by the notice below.
        className="[&>[data-slot=message-status]]:sr-only"
      >
        <MessageContent>
          {text ? (
            <AnswerText
              text={text}
              isWriting={isWriting}
              passages={passages}
              files={files}
              onOpen={(passage) => onOpen(passage, turn)}
              level={level === 3 ? 4 : 5}
              labels={labels}
            />
          ) : (
            isWriting && <ThinkingIndicator label={labels.thinking} />
          )}
        </MessageContent>
        <About turn={turn} isWriting={isWriting} labels={labels} />
        {passages.length > 0 && (
          <ol
            aria-label={labels.passages}
            className="m-0 flex w-full min-w-0 list-none flex-col gap-1 p-0"
          >
            {passages.map((passage) => (
              <li key={passage.index}>
                <Way
                  passage={passage}
                  isThere={files.some((file) => file.id === passage.file)}
                  isOpen={open?.answer === id && open.passage?.index === passage.index}
                  onOpen={() => onOpen(passage, turn)}
                  labels={labels}
                />
              </li>
            ))}
          </ol>
        )}
        {(status === "stopped" || status === "error") && (
          <ChatNotice
            kind={status}
            live={!known.has(id)}
            details={details}
            labels={{ ...labels.notice, details: labels.details }}
          >
            <ChatNoticeTitle>
              {status === "stopped" ? labels.stopped : labels.broken}
            </ChatNoticeTitle>
            {!isBusy && (
              <ChatNoticeActions>
                <Button size="sm" variant="secondary" onClick={() => retry(id, ticked)}>
                  {labels.again}
                </Button>
              </ChatNoticeActions>
            )}
          </ChatNotice>
        )}
        {status === "done" && (
          <MessageActions label={labels.actions} className="-ms-1.5">
            <MessageActionCopy
              text={text}
              label={labels.copy}
              copiedLabel={labels.copied}
              errorLabel={labels.notCopied}
            />
            {!isBusy && (
              <MessageActionRetry label={labels.once} onRetry={() => retry(id, ticked)} />
            )}
          </MessageActions>
        )}
      </Message>
    );
  });
}

interface AboutProps {
  turn: Turn;
  isWriting: boolean;
  labels: Labels;
}

/** Who wrote it, from how many files, and that it points nowhere if it does. */
function About({ turn: { text, files, passages, createdAt }, isWriting, labels }: AboutProps) {
  if (!text) return null;
  return (
    <p className="wrap-anywhere m-0 text-muted-foreground text-xs/5">
      <span className="font-medium text-foreground">{labels.written}</span>
      {files !== undefined && ` ${labels.lookedIn(files)}`}
      {", "}
      <MessageTime value={createdAt} />
      {!isWriting && !passages?.length && (
        <span className="mt-1 block text-foreground">{labels.noPassage}</span>
      )}
    </p>
  );
}

interface WayProps {
  passage: Passage;
  isThere: boolean;
  isOpen: boolean;
  onOpen: () => void;
  labels: Labels;
}

/** Leads from an answer to the words it stands on. */
function Way({ passage: { index, name, page, quote }, isThere, isOpen, onOpen, labels }: WayProps) {
  const number = (
    <span className="mt-0.5 min-w-5 shrink-0 rounded-sm bg-secondary px-1 text-center font-medium text-secondary-foreground text-xs/5 tabular-nums forced-colors:border">
      {index}
    </span>
  );
  if (!isThere) {
    return (
      <div className="flex min-w-0 items-start gap-3 px-2 py-2 text-muted-foreground text-sm">
        {number}
        <span className="wrap-anywhere min-w-0">
          <s>{labels.at(name, page)}</s>
          <span className="flex items-center gap-1.5 text-xs/5">
            <FileXIcon aria-hidden="true" className="size-3.5 shrink-0" />
            {labels.gone}
          </span>
        </span>
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-current={isOpen || undefined}
      onClick={onOpen}
      className="flex w-full min-w-0 cursor-(--glowyx-cursor-action,pointer) items-start gap-3 rounded-md border-0 bg-transparent px-2 py-2 text-start text-foreground text-sm hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring aria-[current=true]:bg-secondary forced-colors:aria-[current=true]:outline"
    >
      {number}
      <span className="wrap-anywhere min-w-0">
        <span className="block font-medium">{labels.at(name, page)}</span>
        {quote && <span className="line-clamp-2 text-muted-foreground text-xs/5">{quote}</span>}
      </span>
    </button>
  );
}
