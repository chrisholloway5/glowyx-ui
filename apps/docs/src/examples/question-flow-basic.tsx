"use client";

import {
  ChoiceCardTitle,
  FlowActions,
  FlowProgress,
  FlowQuestion,
  FlowQuestionTitle,
  QuestionFlow,
  RadioCard,
  RadioGroup,
} from "glowyx-ui";

const questions = [
  { name: "sleep", title: "How did you sleep?", choices: ["Well", "Not enough", "Badly"] },
  { name: "bed", title: "How was the bed?", choices: ["Too soft", "Just right", "Too hard"] },
  { name: "noise", title: "Was it quiet at night?", choices: ["Yes", "Mostly", "No"] },
  { name: "breakfast", title: "Did you have breakfast?", choices: ["Every day", "Once", "Never"] },
  { name: "again", title: "Would you come again?", choices: ["Yes", "Maybe", "No"] },
];

export default function QuestionFlowBasic() {
  return (
    <QuestionFlow
      aria-label="Your stay"
      onComplete={() => {}}
      done={<p className="font-semibold text-xl">Thank you. Have a safe trip home.</p>}
    >
      <FlowProgress />
      {questions.map(({ name, title, choices }) => (
        <FlowQuestion key={name} name={name} required>
          <FlowQuestionTitle>{title}</FlowQuestionTitle>
          <RadioGroup>
            {choices.map((choice) => (
              <RadioCard key={choice} value={choice}>
                <ChoiceCardTitle>{choice}</ChoiceCardTitle>
              </RadioCard>
            ))}
          </RadioGroup>
        </FlowQuestion>
      ))}
      <FlowActions />
    </QuestionFlow>
  );
}
