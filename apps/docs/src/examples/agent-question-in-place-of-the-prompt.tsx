"use client";

import {
  AgentQuestion,
  AgentQuestionActions,
  AgentQuestionItem,
  AgentQuestionOption,
  AgentQuestionOther,
  AgentQuestionReceipt,
  Message,
  MessageContent,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import { useState } from "react";

const question = "Which of the two invoices is the right one?";
const options = [
  { value: "0381", title: "Number 0381", description: "€ 1,240.00, from 3 March" },
  { value: "0381-b", title: "Number 0381-B", description: "€ 1,420.00, from 5 March" },
];

export default function AgentQuestionInPlaceOfThePrompt() {
  const [answer, setAnswer] = useState<string>();
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Message from="user">
        <MessageContent>Pay what is due this week.</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>
          Four invoices are paid. For the fifth there are two in your email, with different sums.
        </MessageContent>
      </Message>
      {answer === undefined ? (
        <AgentQuestion
          variant="bar"
          onSkip={() => setAnswer("Skipped")}
          onAnswer={({ invoice }) =>
            setAnswer(
              invoice?.other ??
                options.find(({ value }) => value === invoice?.values[0])?.title ??
                "",
            )
          }
        >
          <AgentQuestionItem name="invoice" title={question}>
            {options.map((option) => (
              <AgentQuestionOption key={option.value} {...option} />
            ))}
            <AgentQuestionOther />
          </AgentQuestionItem>
          <AgentQuestionActions />
        </AgentQuestion>
      ) : (
        <>
          <AgentQuestionReceipt items={[{ question, answer }]} />
          <PromptInput>
            {/* It takes the question's place, and so the focus. */}
            <PromptInputTextarea autoFocus placeholder="Write to the assistant" />
            <PromptInputToolbar>
              <PromptInputSubmit />
            </PromptInputToolbar>
          </PromptInput>
        </>
      )}
    </div>
  );
}
