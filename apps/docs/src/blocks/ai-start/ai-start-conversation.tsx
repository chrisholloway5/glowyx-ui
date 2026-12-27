"use client";

import {
  Conversation,
  ConversationContent,
  ConversationJump,
  Message,
  MessageContent,
  StreamingText,
} from "glowyx-ui";
import type { SampleTalkProps } from "./ai-start-talk";

/** The conversation of the sample. It comes along with the first question, since the page says nothing of it before. */
export function SampleConversation({ turns, status, level, labels }: SampleTalkProps) {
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
