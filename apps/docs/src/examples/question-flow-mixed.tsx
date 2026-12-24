"use client";

import {
  CheckboxCard,
  CheckboxGroup,
  ChoiceCardTitle,
  FlowActions,
  FlowProgress,
  FlowQuestion,
  FlowQuestionHint,
  FlowQuestionTitle,
  Input,
  QuestionFlow,
  Rating,
} from "glowyx-ui";

const topics = ["Speed", "Design", "Documentation", "Price"];

export default function QuestionFlowMixed() {
  return (
    <QuestionFlow
      aria-label="Feedback"
      size="lg"
      align="center"
      onComplete={() => new Promise((sent) => setTimeout(sent, 800))}
      done={<p className="font-semibold text-2xl">Thank you, we read every answer.</p>}
    >
      <FlowProgress />
      <FlowQuestion name="stars" validate={(stars) => (stars ? undefined : "Choose a star.")}>
        <FlowQuestionTitle>How do you like it so far?</FlowQuestionTitle>
        <Rating size="lg" className="mx-auto" />
      </FlowQuestion>
      <FlowQuestion name="topics">
        <FlowQuestionTitle>What should we work on?</FlowQuestionTitle>
        <FlowQuestionHint>Choose as many as you like.</FlowQuestionHint>
        <CheckboxGroup className="text-start">
          {topics.map((topic) => (
            <CheckboxCard key={topic} value={topic}>
              <ChoiceCardTitle>{topic}</ChoiceCardTitle>
            </CheckboxCard>
          ))}
        </CheckboxGroup>
      </FlowQuestion>
      <FlowQuestion name="mail">
        <FlowQuestionTitle>May we write to you?</FlowQuestionTitle>
        <FlowQuestionHint>Leave it empty if you would rather not.</FlowQuestionHint>
        <Input type="email" autoComplete="email" placeholder="name@example.com" />
      </FlowQuestion>
      <FlowActions />
    </QuestionFlow>
  );
}
