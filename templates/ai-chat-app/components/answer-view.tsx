"use client";

import {
  Message,
  MessageActionCopy,
  MessageActionRetry,
  MessageActions,
  MessageContent,
  MessageFooter,
  MessageVersions,
  Prose,
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
  type RunStatus,
  SourceItem,
  Sources,
  SourcesList,
  SourcesTrigger,
  StreamingText,
  type StreamingTextBlock,
  ThinkingIndicator,
  ToolCall,
  ToolCallTrigger,
} from "glowyx-ui";
import { Fragment, useContext, useMemo } from "react";
import { fileHref } from "@/content/site";
import { askAgain, look } from "@/lib/chats";
import { citationOf } from "@/lib/source";
import type { Answer, Source } from "@/lib/types";
import { AnswerNotice } from "./answer-notice";
import { FollowLink } from "./follow-link";
import { later } from "./later";
import { Markdown, SourcesContext } from "./markdown";

const statusOf: Record<Answer["state"], RunStatus> = {
  waiting: "pending",
  running: "running",
  done: "done",
  stopped: "stopped",
  failed: "error",
  // What it waits for stands below, and says so itself.
  request: "done",
};

/** It comes along when an assistant asks for leave. */
const LeaveToSave = later(() => import("./leave-to-save").then((file) => file.LeaveToSave));

const none: readonly Source[] = [];
const drawWhole = (text: string, { settled }: StreamingTextBlock) => (
  <Markdown isOpen={!settled}>{text}</Markdown>
);
const drawPart = (text: string) => <Markdown isOpen>{text}</Markdown>;

interface AnswerViewProps {
  chat: string;
  answer: Answer;
  /** All answers to the same question, by id. */
  answers: readonly string[];
  /** Whether it has come since the page was opened. */
  isNew: boolean;
}

/** An answer, in the order in which it came: what it thought and looked up, its words, and what it stands on. */
export function AnswerView({ chat, answer, answers, isNew }: AnswerViewProps) {
  const { id, text, state, thought, thinking, steps = [], sources = none, request } = answer;
  const { onOpen } = useContext(SourcesContext);
  const context = useMemo(() => ({ sources, onOpen }), [sources, onOpen]);
  const isRunning = state === "running";
  const isSilent = isRunning && !text && !steps.some((step) => step.state === "running");

  return (
    <SourcesContext.Provider value={context}>
      <Message
        from="assistant"
        messageId={id}
        // An answer that has reached its greatest length hasn't failed: the notice below says what it is.
        status={answer.trouble === "length" ? "done" : statusOf[state]}
        statusLabels={{ pending: "Waiting for a connection" }}
        className="mt-0! px-4 pt-5 pb-3 @lg/talk:px-8 @2xl/talk:ps-20 @2xl/talk:pe-12"
      >
        {/* The row of buttons below stays the same for all answers, so that a button that was pressed keeps the focus. */}
        <Fragment key={id}>
          {thought && (
            <Reasoning
              status={thinking?.to ? "done" : isRunning ? "running" : "stopped"}
              startedAt={thinking?.from}
              endedAt={thinking?.to}
              size="sm"
              className="w-full max-w-2xl print:hidden"
            >
              <ReasoningTrigger />
              <ReasoningContent maxHeight="10rem">{thought}</ReasoningContent>
            </Reasoning>
          )}
          {steps.map((step) => (
            <ToolCall
              key={step.id}
              name={step.id}
              status={step.state}
              variant="line"
              className="max-w-2xl"
            >
              <ToolCallTrigger title={step.title} summary={step.says} />
            </ToolCall>
          ))}
          {isSilent && !thought && <ThinkingIndicator label="Reading the question" />}
          {text && (
            <MessageContent>
              <Prose
                measure="none"
                className="max-w-[44rem]"
                render={
                  <StreamingText
                    text={text}
                    streaming={isRunning}
                    renderMarkdown={state === "done" ? drawWhole : drawPart}
                  />
                }
              />
            </MessageContent>
          )}
          {request && <LeaveToSave chat={chat} answer={answer} />}
          <AnswerNotice chat={chat} answer={answer} isNew={isNew} />
          {sources.length > 0 && !isRunning && (
            <Sources variant="list" size="sm" className="mt-1 w-full max-w-2xl print:hidden">
              <SourcesTrigger />
              <SourcesList>
                {sources.map((source) => (
                  <SourceItem
                    key={source.index}
                    {...citationOf(source)}
                    render={
                      source.file &&
                      ((props) => (
                        <FollowLink
                          {...props}
                          href={fileHref(source.file?.id ?? "", source.file?.at)}
                          onFollow={() => onOpen?.(source)}
                        />
                      ))
                    }
                  />
                ))}
              </SourcesList>
            </Sources>
          )}
          {sources.length > 0 && (
            // The list above is folded, and paper can't open it.
            <ol aria-label="Sources" className="hidden text-sm print:block">
              {sources.map(({ index, title, place, href }) => (
                <li key={index}>
                  {[`${index}. ${title}`, place, href].filter(Boolean).join(", ")}
                </li>
              ))}
            </ol>
          )}
        </Fragment>
        {!isRunning && (text || answers.length > 1) && (
          <MessageFooter className="-ms-2 print:hidden">
            <MessageActions>
              <MessageVersions
                count={answers.length}
                index={answers.indexOf(id)}
                onIndexChange={(index) => look(chat, answer.after, answers[index] ?? id)}
                label="Answers to this question"
                previousLabel="The answer before"
                nextLabel="The next answer"
                describe={(index, count) => `Answer ${index + 1} of ${count}`}
              />
              {text && <MessageActionCopy text={text} label="Copy the answer" />}
              <MessageActionRetry
                label="Answer once more"
                onRetry={() => askAgain(chat, answer.after)}
              />
            </MessageActions>
          </MessageFooter>
        )}
      </Message>
    </SourcesContext.Provider>
  );
}
