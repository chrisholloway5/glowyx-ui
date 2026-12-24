"use client";

import {
  ChoiceCardDescription,
  ChoiceCardTitle,
  FlowActions,
  FlowProgress,
  FlowQuestion,
  FlowQuestionHint,
  FlowQuestionTitle,
  QuestionFlow,
  RadioCard,
  RadioGroup,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";

export default function QuestionFlowBranches() {
  const [result, setResult] = useState("");
  return (
    <QuestionFlow
      aria-label="Return an order"
      onComplete={(answers) => setResult(JSON.stringify(answers, null, 2))}
      done={<pre className="whitespace-pre-wrap text-sm">{result}</pre>}
    >
      <FlowProgress variant="numbers" />
      <FlowQuestion
        name="reason"
        required
        next={(reason) => (reason === "changed" ? "refund" : undefined)}
      >
        <FlowQuestionTitle>Why are you sending it back?</FlowQuestionTitle>
        <RadioGroup>
          <RadioCard value="broken">
            <ChoiceCardTitle>It arrived broken</ChoiceCardTitle>
            <ChoiceCardDescription>We ask what happened</ChoiceCardDescription>
          </RadioCard>
          <RadioCard value="changed">
            <ChoiceCardTitle>I changed my mind</ChoiceCardTitle>
            <ChoiceCardDescription>Goes straight to the refund</ChoiceCardDescription>
          </RadioCard>
        </RadioGroup>
      </FlowQuestion>
      <FlowQuestion name="damage" required>
        <FlowQuestionTitle>What is broken?</FlowQuestionTitle>
        <FlowQuestionHint>One sentence is enough.</FlowQuestionHint>
        <Textarea />
      </FlowQuestion>
      <FlowQuestion name="refund" required>
        <FlowQuestionTitle>What would you like?</FlowQuestionTitle>
        <RadioGroup>
          <RadioCard value="money">
            <ChoiceCardTitle>My money back</ChoiceCardTitle>
          </RadioCard>
          <RadioCard value="voucher">
            <ChoiceCardTitle>A voucher</ChoiceCardTitle>
          </RadioCard>
        </RadioGroup>
      </FlowQuestion>
      <FlowActions />
    </QuestionFlow>
  );
}
