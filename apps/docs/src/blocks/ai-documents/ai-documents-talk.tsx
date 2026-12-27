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
import { FileXIcon, TriangleAlertIcon } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import type { Labels } from "./ai-documents-data";
import { AnswerText, titleOf, troubleOf } from "./ai-documents-markdown";
import { type Way, wayTo } from "./ai-documents-place";
import type { Place } from "./ai-documents-reader";
import type { Desk, DocFile, Turn } from "./ai-documents-types";

export interface TalkProps extends Pick<Desk, "turns" | "files" | "retry"> {
  /** The ids of the files that are ticked. */
  ticked: readonly string[];
  isBusy: boolean;
  /** Those that were there when the page was opened. They aren't read out. */
  known: ReadonlySet<string>;
  /** What is open beside the conversation. */
  open: Place | undefined;
  /** Opens a file at a passage of an answer. `from` is what was pressed. */
  onOpen: (way: Way, answer: Turn, from: Element) => void;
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
  // The same functions from the first word of an answer to its last. With others the whole conversation would be drawn
  // anew for every word.
  const latest = useRef({ retry, ticked, onOpen });
  useEffect(() => {
    latest.current = { retry, ticked, onOpen };
  });
  const again = useCallback((id: string) => latest.current.retry(id, latest.current.ticked), []);
  const follow = useCallback<TalkProps["onOpen"]>((...all) => latest.current.onOpen(...all), []);

  return turns.map((turn) =>
    turn.from === "user" ? (
      <Message
        key={turn.id}
        from="user"
        messageId={turn.id}
        author={labels.you}
        headingLevel={level}
        headingLabel={labels.said}
      >
        <MessageContent>{turn.text}</MessageContent>
      </Message>
    ) : (
      <Answer
        key={turn.id}
        turn={turn}
        files={files}
        isBusy={isBusy}
        isNew={!known.has(turn.id)}
        open={open?.answer === turn.id ? open.passage?.index : undefined}
        onOpen={follow}
        onRetry={again}
        level={level}
        labels={labels}
      />
    ),
  );
}

interface AnswerProps extends Pick<TalkProps, "isBusy" | "onOpen" | "level" | "labels"> {
  turn: Turn;
  files: readonly DocFile[];
  /** Whether it came after the page was opened. What was there before isn't read out. */
  isNew: boolean;
  /** The number of its passage that is open. */
  open: number | undefined;
  onRetry: (id: string) => unknown;
}

const none: readonly never[] = [];

/** It is drawn again only when it changes. */
const Answer = memo(function Answer({
  turn,
  files,
  isBusy,
  isNew,
  open,
  onOpen,
  onRetry,
  level,
  labels,
}: AnswerProps) {
  const { id, text, status, passages = none, details } = turn;
  const isWriting = status === "pending" || status === "running";
  const ways = useMemo(() => passages.map((passage) => wayTo(passage, files)), [passages, files]);
  return (
    <Message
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
      {(text || isWriting) && (
        <MessageContent>
          {text ? (
            <AnswerText
              text={text}
              isWriting={isWriting}
              isWhole={status === "done"}
              ways={ways}
              onOpen={(way, from) => onOpen(way, turn, from)}
              level={level === 3 ? 4 : 5}
              labels={labels}
            />
          ) : (
            <ThinkingIndicator label={labels.thinking} />
          )}
        </MessageContent>
      )}
      <About turn={turn} isWriting={isWriting} labels={labels} />
      {ways.length > 0 && (
        <ol
          aria-label={labels.passages}
          className="m-0 flex w-full min-w-0 list-none flex-col gap-1 p-0"
        >
          {ways.map((way) => (
            <li key={way.passage.index}>
              <WayView
                way={way}
                isOpen={open === way.passage.index}
                onOpen={(from) => onOpen(way, turn, from)}
                labels={labels}
              />
            </li>
          ))}
        </ol>
      )}
      {(status === "stopped" || status === "error") && (
        <ChatNotice
          kind={status}
          live={isNew}
          details={details}
          labels={{ ...labels.notice, details: labels.details }}
        >
          <ChatNoticeTitle>{status === "stopped" ? labels.stopped : labels.broken}</ChatNoticeTitle>
          {!isBusy && (
            <ChatNoticeActions>
              <Button size="sm" variant="secondary" onClick={() => onRetry(id)}>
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
          {!isBusy && <MessageActionRetry label={labels.once} onRetry={() => onRetry(id)} />}
        </MessageActions>
      )}
    </Message>
  );
});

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
  way: Way;
  isOpen: boolean;
  onOpen: (from: Element) => void;
  labels: Labels;
}

/** Leads from an answer to the words it stands on, and says before that what isn't right with them. */
function WayView({ way, isOpen, onOpen, labels }: WayProps) {
  const { passage, file } = way;
  const title = titleOf(way, labels);
  const trouble = troubleOf(way, labels);
  const number = (
    <span className="mt-0.5 min-w-5 shrink-0 rounded-sm bg-secondary px-1 text-center font-medium text-secondary-foreground text-xs/5 tabular-nums forced-colors:border">
      {passage.index}
    </span>
  );
  if (file?.status !== "ready") {
    return (
      <div className="flex min-w-0 items-start gap-3 px-2 py-2 text-muted-foreground text-sm">
        {number}
        <span className="wrap-anywhere min-w-0">
          {file ? title : <s>{title}</s>}
          <span className="flex items-center gap-1.5 text-xs/5">
            <FileXIcon aria-hidden="true" className="size-3.5 shrink-0" />
            {trouble}
          </span>
        </span>
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-current={isOpen || undefined}
      onClick={({ currentTarget }) => onOpen(currentTarget)}
      className="flex w-full min-w-0 cursor-(--glowyx-cursor-action,pointer) items-start gap-3 rounded-md border-0 bg-transparent px-2 py-2 text-start text-foreground text-sm hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring aria-[current=true]:bg-secondary forced-colors:aria-[current=true]:outline"
    >
      {number}
      <span className="wrap-anywhere min-w-0">
        <span className="block font-medium">{title}</span>
        {trouble && (
          <span className="flex items-start gap-1.5 text-xs/5">
            <TriangleAlertIcon
              aria-hidden="true"
              className="mt-0.75 size-3.5 shrink-0 text-warning-text"
            />
            {trouble}
          </span>
        )}
        {passage.quote && (
          <span className="line-clamp-2 text-muted-foreground text-xs/5">{passage.quote}</span>
        )}
      </span>
    </button>
  );
}
