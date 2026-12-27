"use client";

import {
  Button,
  ChatNotice,
  ChatNoticeActions,
  ChatNoticeCountdown,
  ChatNoticeDescription,
  type ChatNoticeKind,
  ChatNoticeTitle,
} from "glowyx-ui";
import { askAgain, goOn, tryAgain } from "@/lib/chats";
import type { Answer } from "@/lib/types";

interface Said {
  kind: ChatNoticeKind;
  title: string;
  text?: string;
  /** Whether it can go on from its last word. */
  goesOn?: boolean;
}

/** What is said below an answer that isn't whole, or `undefined` for one that is. */
function saidOf({ state, trouble, text }: Answer): Said | undefined {
  if (state === "waiting") {
    return {
      kind: "error",
      title: "There is no connection",
      text: "The question goes out by itself as soon as there is one.",
    };
  }
  if (state === "stopped")
    return { kind: "stopped", title: "You stopped this answer", goesOn: true };
  if (state !== "failed") return;
  switch (trouble) {
    case "limit":
      return { kind: "limit", title: "Too many questions at once" };
    case "refused":
      return {
        kind: "declined",
        title: "This question gets no answer here",
        text: "Put it in other words, or ask something else.",
      };
    case "length":
      return { kind: "cut-off", title: "The answer reached its greatest length", goesOn: true };
    case "lost":
      return { kind: "error", title: "The connection broke", goesOn: true };
    case "closed":
      return { kind: "error", title: "The page was closed while this was written", goesOn: true };
    default:
      return text
        ? { kind: "error", title: "The answer broke off", goesOn: true }
        : { kind: "error", title: "No answer came" };
  }
}

interface AnswerNoticeProps {
  chat: string;
  answer: Answer;
  /** Whether it has just happened, so that it is read out. */
  isNew: boolean;
}

/** Below an answer that isn't whole: what happened, and what can be done. What is there of the answer stays. */
export function AnswerNotice({ chat, answer, isNew }: AnswerNoticeProps) {
  const said = saidOf(answer);
  if (!said) return null;
  const { kind, title, text, goesOn = false } = said;
  const again = () => (answer.text ? askAgain(chat, answer.after) : tryAgain(chat, answer.id));
  const isWaiting = answer.state === "waiting";

  return (
    <ChatNotice kind={kind} live={isNew} details={answer.says} className="mt-1">
      <ChatNoticeTitle>{title}</ChatNoticeTitle>
      {text && <ChatNoticeDescription>{text}</ChatNoticeDescription>}
      {!isWaiting && kind !== "declined" && (
        <ChatNoticeActions>
          {goesOn && answer.text && (
            <Button size="sm" variant="secondary" onClick={() => goOn(chat, answer.id)}>
              Go on from here
            </Button>
          )}
          {answer.until ? (
            <ChatNoticeCountdown
              until={answer.until}
              render={<Button size="sm" variant="secondary" onClick={again} />}
            >
              Try again
            </ChatNoticeCountdown>
          ) : (
            <Button
              size="sm"
              variant={goesOn && answer.text ? "ghost" : "secondary"}
              onClick={again}
            >
              {answer.text ? "Ask once more" : "Try again"}
            </Button>
          )}
        </ChatNoticeActions>
      )}
    </ChatNotice>
  );
}
