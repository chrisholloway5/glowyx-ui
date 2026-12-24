"use client";

import {
  Button,
  ChoiceCardTitle,
  FlowActions,
  type FlowAnswers,
  FlowProgress,
  FlowQuestion,
  FlowQuestionTitle,
  Input,
  QuestionFlow,
  RadioCard,
  RadioGroup,
} from "glowyx-ui";
import { useState } from "react";

// What your server or localStorage has kept from the last visit.
const stored: { answers: FlowAnswers; step: string } = {
  answers: { home: "Flat", rooms: "3" },
  step: "city",
};

export default function QuestionFlowResume() {
  const [answers, setAnswers] = useState(stored.answers);
  const [step, setStep] = useState(stored.step);
  return (
    <div className="flex w-full max-w-160 flex-col gap-8">
      <QuestionFlow
        aria-label="Home insurance"
        answers={answers}
        onAnswersChange={setAnswers}
        step={step}
        onStepChange={setStep}
        labels={{ finish: "Get my price" }}
        onComplete={() => {}}
      >
        <FlowProgress />
        <FlowQuestion name="home" required>
          <FlowQuestionTitle>What do you live in?</FlowQuestionTitle>
          <RadioGroup>
            {["Flat", "House"].map((each) => (
              <RadioCard key={each} value={each}>
                <ChoiceCardTitle>{each}</ChoiceCardTitle>
              </RadioCard>
            ))}
          </RadioGroup>
        </FlowQuestion>
        <FlowQuestion name="rooms" required>
          <FlowQuestionTitle>How many rooms does it have?</FlowQuestionTitle>
          <Input inputMode="numeric" />
        </FlowQuestion>
        <FlowQuestion name="city" required>
          <FlowQuestionTitle>Where is it?</FlowQuestionTitle>
          <Input autoComplete="address-level2" placeholder="City" />
        </FlowQuestion>
        <FlowActions />
      </QuestionFlow>
      <Button
        variant="link"
        className="self-start px-0"
        onClick={() => {
          setAnswers({});
          setStep("home");
        }}
      >
        Start again
      </Button>
    </div>
  );
}
