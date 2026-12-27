"use client";

import {
  type AnswerFeedbackAnswer,
  Attachment,
  AttachmentInfo,
  AttachmentList,
  AttachmentMedia,
  Button,
  ChatNotice,
  ChatNoticeActions,
  ChatNoticeCountdown,
  ChatNoticeDescription,
  ChatNoticeTitle,
  Message,
  MessageAction,
  MessageActionCopy,
  MessageActionRating,
  MessageActionRetry,
  MessageActions,
  MessageContent,
  MessageEditor,
  MessageTime,
  MessageVersions,
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
  SourceItem,
  Sources,
  SourcesList,
  ThinkingIndicator,
} from "glowyx-ui";
import { CircleAlertIcon, PencilIcon } from "lucide-react";
import { Fragment, memo, type ReactNode, useState } from "react";
import type { Labels } from "./ai-chat-data";
import { later } from "./ai-chat-later";
import { AnswerText } from "./ai-chat-markdown";
import type { ToolProps } from "./ai-chat-tools";
import type { Chat, NoticePart, Part, Source, Turn } from "./ai-chat-types";

export type Rating = "up" | "down";
export type Feedback = AnswerFeedbackAnswer;

const FeedbackForm = later(() => import("./ai-chat-feedback").then((file) => file.Feedback));
/** Until it is there, its words stand in its place. */
const Tool = later<ToolProps>(
  () => import("./ai-chat-tools").then((file) => file.Tool),
  ({ part: { title, summary, status }, labels }) => (
    <p className="m-0 flex min-w-0 items-start gap-2.5 py-2 text-sm/5">
      <span aria-hidden="true" className="size-6 shrink-0 rounded-md bg-muted" />
      <span className="flex min-w-0 flex-1 flex-wrap gap-x-2.5 py-0.5">
        <span className="wrap-anywhere min-w-0 font-medium">{title}</span>
        <span className="sr-only">{`, ${labels.tool.status[status]}${summary ? "," : ""}`}</span>{" "}
        <span className="wrap-anywhere min-w-0 text-muted-foreground">{summary}</span>
      </span>
    </p>
  ),
);

const isOf =
  <Type extends Part["type"]>(...types: Type[]) =>
  (part: Part): part is Extract<Part, { type: Type }> =>
    (types as string[]).includes(part.type);

/** The words of a turn as they were written, without what stands beside them. */
export const wordsIn = ({ parts }: Pick<Turn, "parts">) =>
  parts
    .filter(isOf("text"))
    .map(({ text }) => text)
    .join("\n\n");

/** The text beside its margin, where there is room for both. */
export const columns =
  "@4xl/talk:grid @4xl/talk:grid-cols-[minmax(0,1fr)_14rem] @4xl/talk:gap-x-10";

export interface TurnProps
  extends Pick<Chat, "send" | "resume" | "retry" | "edit" | "showVersion"> {
  turn: Turn;
  /** The question that an answer is for. */
  question: string | undefined;
  /** Whether nothing follows it. */
  isLast: boolean;
  /** Whether it came after the page was opened. What was there before isn't read out. */
  isNew: boolean;
  /** Whether an answer is being written somewhere in this conversation. */
  isBusy: boolean;
  isEditing: boolean;
  onEditing: (id: string | null) => void;
  rating: Rating | null;
  onRate: (id: string, rating: Rating | null) => void;
  onFeedback: ((id: string, feedback: Feedback) => unknown) | undefined;
  /** The level of its heading. */
  level: 3 | 4;
  locale: string;
  labels: Labels;
}

/** One question, one answer, or a word of the app itself. It is drawn again only when it changes. */
export const TurnView = memo(function TurnView(props: TurnProps) {
  return props.turn.from === "user" ? <Question {...props} /> : <Answer {...props} />;
});

function Question({
  turn,
  isBusy,
  isEditing,
  onEditing,
  edit,
  showVersion,
  level,
  locale,
  labels,
}: TurnProps) {
  const { id, version } = turn;
  const files = turn.parts.filter(isOf("file"));
  const words = wordsIn(turn);
  return (
    <Message
      from="user"
      messageId={id}
      author={labels.you}
      status={turn.status}
      statusLabels={labels.status}
      headingLevel={level}
      headingLabel={labels.said}
      className="@4xl/talk:pe-[16.5rem]"
    >
      {files.length > 0 && (
        <AttachmentList label={labels.attached} className="justify-end">
          {files.map(({ name, size, mediaType }) => (
            <Attachment
              key={name}
              name={name}
              bytes={size}
              type={mediaType}
              variant="row"
              size="sm"
              locale={locale}
              labels={labels.file}
            >
              <AttachmentMedia />
              <AttachmentInfo />
            </Attachment>
          ))}
        </AttachmentList>
      )}
      {isEditing ? (
        <MessageEditor
          defaultValue={words}
          onSave={(text) => {
            edit(id, text);
            onEditing(null);
          }}
          onCancel={() => onEditing(null)}
          hint={labels.editHint}
          submitHint={labels.keys}
          label={labels.edit}
          saveLabel={labels.save}
          cancelLabel={labels.cancel}
          discardLabel={labels.discard}
          errorLabel={labels.notSaved}
        />
      ) : (
        <>
          <MessageContent>{words}</MessageContent>
          <div className="flex max-w-full flex-wrap items-center justify-end gap-1 text-muted-foreground text-xs">
            <MessageTime value={turn.createdAt} />
            <MessageActions label={labels.yours} size="sm">
              <MessageVersions
                count={version?.count ?? 1}
                index={version?.index ?? 0}
                onIndexChange={(index) => showVersion(id, index)}
                label={labels.versions}
                previousLabel={labels.versionBefore}
                nextLabel={labels.versionAfter}
                describe={labels.versionOf}
              />
              <MessageAction
                label={labels.edit}
                icon={<PencilIcon />}
                aria-disabled={isBusy || undefined}
                onClick={() => !isBusy && onEditing(id)}
              />
            </MessageActions>
          </div>
        </>
      )}
    </Message>
  );
}

function Answer(props: TurnProps) {
  const { turn, isBusy, showVersion, retry, rating, onRate, onFeedback } = props;
  const { level, locale, labels } = props;
  const { id, parts, status, version } = turn;
  const isWriting = status === "running" || status === "pending";
  const isModel = turn.from === "assistant";
  const sources = parts.filter(isOf("source"));
  const notices = parts.filter(isOf("notice"));
  const body = parts.filter(isOf("text", "reasoning", "tool", "file"));
  const words = wordsIn(turn);
  /** The answer that has been marked as wrong here, and not on another day. */
  const [asked, setAsked] = useState<string | null>(null);
  const last = body.at(-1);
  // Between two steps nothing moves, and then it says that it goes on.
  const isWaiting =
    isWriting && last?.type !== "text" && (!last || last.type === "file" || last.status === "done");

  return (
    <Message
      from={turn.from}
      messageId={id}
      author={isModel ? labels.assistant : labels.app}
      status={status}
      statusLabels={labels.status}
      headingLevel={level}
      headingLabel={labels.said}
      // The notice below says it better.
      className="[&>[data-slot=message-status]]:sr-only"
    >
      <div className={`w-full min-w-0 ${columns} @4xl/talk:grid-rows-[auto_1fr]`}>
        {/* What stands below it stays the same for all answers to a question, so that the arrow between them keeps the focus. */}
        <div key={id} className="flex min-w-0 flex-col gap-3">
          {(isWriting || body.length > 0) && (
            <MessageContent className="flex flex-col gap-3">
              {Object.entries(body).map(([key, part]) => (
                <Fragment key={key}>
                  <Piece
                    part={part}
                    isWriting={isWriting && part === last}
                    isWhole={status === "done" && !notices.some(({ kind }) => kind === "cut-off")}
                    sources={sources}
                    level={level}
                    locale={locale}
                    labels={labels}
                  />
                </Fragment>
              ))}
              {isWaiting && <ThinkingIndicator label={labels.thinking} locale={locale} />}
            </MessageContent>
          )}
          {status === "stopped" && (
            <Notice {...props} notice={{ type: "notice", kind: "stopped" }} />
          )}
          {status === "error" && notices.length === 0 && (
            <Notice {...props} notice={{ type: "notice", kind: "error" }} />
          )}
          {notices.map((notice) => (
            <Notice key={`${notice.kind}-${notice.text}`} {...props} notice={notice} />
          ))}
        </div>
        {isModel && (isWriting || words || sources.length > 0) && (
          <Margin
            sources={sources}
            says={words && !isWriting ? labels.noSource : ""}
            at={turn.createdAt}
            labels={labels}
          />
        )}
        {isModel && !isWriting && words && (
          <div className="mt-2 min-w-0 @4xl/talk:col-start-1">
            {rating === "down" && (
              <p className="m-0 mb-1 flex items-start gap-2 text-sm">
                <CircleAlertIcon
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-destructive"
                />
                {labels.markedWrong}
              </p>
            )}
            <MessageActions label={labels.actions} className="-ms-1.5">
              <MessageActionCopy
                text={words}
                label={labels.copy}
                copiedLabel={labels.copied}
                errorLabel={labels.notCopied}
              />
              {!isBusy && <MessageActionRetry label={labels.again} onRetry={() => retry(id)} />}
              <MessageActionRating
                value={rating}
                onValueChange={(value) => {
                  if (value === "down") setAsked(id);
                  onRate(id, value);
                }}
                label={labels.rate}
                upLabel={labels.right}
                downLabel={labels.wrong}
              />
              <MessageVersions
                count={version?.count ?? 1}
                index={version?.index ?? 0}
                onIndexChange={(index) => showVersion(id, index)}
                label={labels.answers}
                previousLabel={labels.answerBefore}
                nextLabel={labels.answerAfter}
                describe={labels.answerOf}
              />
            </MessageActions>
            {onFeedback && asked === id && (
              <FeedbackForm
                key={id}
                rating={rating === "down" ? rating : null}
                reasons={labels.reasons}
                onSubmit={async (feedback) => {
                  await onFeedback(id, feedback);
                }}
                labels={labels.feedback}
                className="mt-2"
              />
            )}
          </div>
        )}
      </div>
    </Message>
  );
}

interface PieceProps extends Pick<TurnProps, "level" | "locale" | "labels"> {
  part: Exclude<Part, Source | NoticePart>;
  isWriting: boolean;
  /** Whether the answer ends where it should. */
  isWhole: boolean;
  sources: readonly Source[];
}

/** A stretch of text, or what was done on the way to it. */
function Piece({ part, isWriting, isWhole, sources, level, locale, labels }: PieceProps) {
  switch (part.type) {
    case "text":
      return (
        <AnswerText
          text={part.text}
          isWriting={isWriting}
          isWhole={isWhole}
          sources={sources}
          level={level === 3 ? 4 : 5}
          labels={labels}
        />
      );
    case "reasoning":
      return (
        <Reasoning status={part.status} labels={labels.reasoning}>
          <ReasoningTrigger />
          <ReasoningContent>{part.text}</ReasoningContent>
        </Reasoning>
      );
    case "tool":
      return <Tool part={part} locale={locale} labels={labels} />;
    default:
      return (
        <AttachmentList label={part.name}>
          <Attachment
            name={part.name}
            bytes={part.size}
            type={part.mediaType}
            variant="row"
            size="sm"
            locale={locale}
            labels={labels.file}
          >
            <AttachmentMedia />
            <AttachmentInfo />
          </Attachment>
        </AttachmentList>
      );
  }
}

interface MarginProps {
  sources: readonly Source[];
  /** What it says where there are none. */
  says: string;
  at: number;
  labels: Labels;
}

/** Who wrote it, when, and what it stands on: always open, so that nobody has to think of looking. */
function Margin({ sources, says, at, labels }: MarginProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: no fields, only what belongs to the answer
    <div
      role="group"
      aria-label={labels.about}
      className="mt-4 flex min-w-0 flex-col gap-2 border-border border-s-2 ps-3 text-muted-foreground text-xs/5 @4xl/talk:row-span-2 @4xl/talk:mt-0 @4xl/talk:self-start"
    >
      <p className="m-0">
        <span className="font-medium text-foreground">{labels.written}</span>{" "}
        <MessageTime value={at} />
      </p>
      {sources.length > 0 ? (
        <>
          <p className="m-0">{labels.standsOn(sources.length)}</p>
          <Sources open variant="list" size="sm" labels={labels.sources}>
            <SourcesList>
              {sources.map((source) => (
                <SourceItem
                  key={source.index ?? source.title}
                  title={source.title}
                  href={source.href || undefined}
                  index={source.index}
                  host={source.href ? source.host : labels.gone}
                  date={source.date}
                  quote={source.quote}
                />
              ))}
            </SourcesList>
          </Sources>
        </>
      ) : (
        says && <p className="m-0">{says}</p>
      )}
    </div>
  );
}

/** Also one that was stopped, which the turn itself says. */
type SaidNotice = Omit<NoticePart, "kind"> & { kind: NoticePart["kind"] | "stopped" };

/** Below an answer that isn't whole: what happened, and what one can do. What is there of the answer stays. */
function Notice({
  notice: { kind, title, text, details, until },
  turn,
  question,
  isLast,
  isNew,
  isBusy,
  retry,
  resume,
  send,
  onEditing,
  labels,
}: TurnProps & { notice: SaidNotice }) {
  const again = () => retry(turn.id);
  let actions: ReactNode;
  if (isBusy || kind === "info") actions = null;
  else if (kind === "declined") {
    actions = question && (
      <Button size="sm" variant="secondary" onClick={() => onEditing(question)}>
        {labels.otherWords}
      </Button>
    );
  } else if (kind === "stopped" || kind === "cut-off") {
    actions = (
      <>
        {isLast && (
          <Button
            size="sm"
            variant="secondary"
            onClick={kind === "stopped" ? resume : () => send(labels.goOnWords, [])}
          >
            {labels.goOn}
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={again}>
          {labels.again}
        </Button>
      </>
    );
  } else if (until) {
    actions = (
      <ChatNoticeCountdown
        until={until}
        render={<Button size="sm" variant="secondary" onClick={again} />}
      >
        {labels.tryAgain}
      </ChatNoticeCountdown>
    );
  } else {
    // What has come already needn't be written once more.
    const canGoOn = kind === "error" && isLast && wordsIn(turn).trim() !== "";
    actions = (
      <>
        {canGoOn && (
          <Button size="sm" variant="secondary" onClick={() => send(labels.goOnWords, [])}>
            {labels.goOn}
          </Button>
        )}
        <Button size="sm" variant={canGoOn ? "ghost" : "secondary"} onClick={again}>
          {labels.tryAgain}
        </Button>
      </>
    );
  }
  return (
    <ChatNotice kind={kind} live={isNew} details={details} labels={labels.notice}>
      <ChatNoticeTitle>{title ?? labels.notices[kind]}</ChatNoticeTitle>
      {text && <ChatNoticeDescription>{text}</ChatNoticeDescription>}
      {actions && <ChatNoticeActions>{actions}</ChatNoticeActions>}
    </ChatNotice>
  );
}
