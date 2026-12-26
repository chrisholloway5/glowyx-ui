"use client";

import {
  type ChatStatus,
  Conversation,
  ConversationContent,
  ConversationJump,
  Message,
  MessageContent,
  type RunStatus,
  StreamingText,
} from "glowyx-ui";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Labels } from "./ai-start-data";

/** The conversation of the sample. It shows where yours goes, and can be deleted with it. */
interface Turn {
  id: number;
  question: string;
  answer: string;
  status: RunStatus;
}

export interface Talk {
  turns: readonly Turn[];
  status: ChatStatus;
  ask: (question: string) => void;
  stop: () => void;
}

/** Answers every question with the same text, two words at a time. */
export function useSampleTalk(answer: string): Talk {
  const [turns, setTurns] = useState<readonly Turn[]>([]);
  const last = turns.at(-1);
  const isRunning = last?.status === "running" || last?.status === "pending";

  const change = (how: (turn: Turn) => Turn) =>
    setTurns((all) => all.map((turn, at) => (at === all.length - 1 ? how(turn) : turn)));

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setTurns((all) =>
        all.map((turn, at) => {
          if (at < all.length - 1) return turn;
          const [next = ""] = /^\s*(?:\S+\s*){1,2}/.exec(answer.slice(turn.answer.length)) ?? [];
          const words = turn.answer + next;
          return { ...turn, answer: words, status: words === answer ? "done" : "running" };
        }),
      );
    }, 80);
    return () => clearInterval(timer);
  }, [isRunning, answer]);

  return {
    turns,
    status: last?.status === "pending" ? "submitted" : isRunning ? "streaming" : "idle",
    ask: (question) =>
      setTurns((all) => [...all, { id: all.length, question, answer: "", status: "pending" }]),
    stop: () => change((turn) => ({ ...turn, status: "stopped" })),
  };
}

const DAY = 86_400_000;
const never = () => () => {};
let arrived: number | undefined;

/**
 * By how much the days of the sample are moved, so that "yesterday" stays yesterday: whole days, up to the
 * day on which the page is opened. On a server, and until the page is hydrated, by none.
 */
export function useSampleDays(dates: readonly (string | number)[]): number {
  const newest = Math.max(0, ...dates.map((date) => new Date(date).getTime()));
  const arrival = useSyncExternalStore(
    never,
    () => {
      arrived ??= Date.now();
      return arrived;
    },
    () => newest,
  );
  return newest === 0 ? 0 : Math.max(0, Math.floor((arrival - newest) / DAY)) * DAY;
}

interface SampleTalkProps extends Pick<Talk, "turns" | "status"> {
  /** The level of the heading over each question and answer. */
  level: 2 | 3;
  labels: Labels;
}

export function SampleTalk({ turns, status, level, labels }: SampleTalkProps) {
  return (
    <Conversation
      status={status}
      follow="turn"
      label={labels.conversation}
      labels={labels.news}
      className="min-h-0 flex-1"
    >
      <ConversationContent className="[--glowyx-conversation-width:46rem]">
        {turns.flatMap(({ id, question, answer, status: state }) => [
          <Message
            key={`question-${id}`}
            from="user"
            author={labels.you}
            headingLevel={level}
            headingLabel={labels.said}
          >
            <MessageContent>{question}</MessageContent>
          </Message>,
          <Message
            key={`answer-${id}`}
            from="assistant"
            author={labels.assistant}
            status={state}
            statusLabels={labels.status}
            headingLevel={level}
            headingLabel={labels.said}
          >
            <MessageContent>
              <StreamingText text={answer} streaming={state === "running"} />
            </MessageContent>
            <p className="m-0 text-muted-foreground text-xs">{labels.written}</p>
          </Message>,
        ])}
      </ConversationContent>
      <ConversationJump labels={{ jump: labels.jump }} />
    </Conversation>
  );
}
