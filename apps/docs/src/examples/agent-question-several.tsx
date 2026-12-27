"use client";

import {
  AgentQuestion,
  AgentQuestionActions,
  AgentQuestionItem,
  AgentQuestionOption,
  AgentQuestionOther,
  Button,
} from "glowyx-ui";
import { useState } from "react";

/** Your request to the server. This one takes a moment. */
const send = () => new Promise((resolve) => setTimeout(resolve, 900));

export default function AgentQuestionSeveral() {
  const [round, setRound] = useState(0);
  const [isAnswered, setAnswered] = useState(false);
  return (
    <div className="flex w-full max-w-lg flex-col items-start gap-4">
      <AgentQuestion
        key={round}
        onAnswer={async () => {
          await send();
          setAnswered(true);
        }}
      >
        <AgentQuestionItem name="length" title="How long should the trip be?" required>
          <AgentQuestionOption value="weekend" title="A weekend" />
          <AgentQuestionOption value="week" title="A week" />
          <AgentQuestionOption value="open" title="As long as it takes" />
        </AgentQuestionItem>
        <AgentQuestionItem
          name="pace"
          title="How much do you want to do in a day?"
          description="Leave it open, and there will be a free afternoon now and then."
        >
          <AgentQuestionOption value="one" title="One thing, and time to sit" />
          <AgentQuestionOption value="full" title="As much as fits" />
        </AgentQuestionItem>
        <AgentQuestionItem name="start" title="Where do you start from?" required>
          <AgentQuestionOption value="ghent" title="Ghent" description="From your last trip" />
          <AgentQuestionOther title="Another town" placeholder="Name the town" />
        </AgentQuestionItem>
        <AgentQuestionActions />
      </AgentQuestion>
      {isAnswered && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setRound((last) => last + 1);
            setAnswered(false);
          }}
        >
          Ask again
        </Button>
      )}
    </div>
  );
}
