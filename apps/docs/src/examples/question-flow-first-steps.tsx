"use client";

import {
  ChoiceCardDescription,
  ChoiceCardMedia,
  ChoiceCardTitle,
  FlowActions,
  FlowProgress,
  FlowQuestion,
  FlowQuestionHint,
  FlowQuestionTitle,
  Input,
  QuestionFlow,
  RadioCard,
  RadioGroup,
} from "glowyx-ui";
import { BuildingIcon, UserIcon, UsersIcon } from "lucide-react";

const teams = [
  { value: "me", title: "Just me", hint: "A space of your own", icon: <UserIcon /> },
  { value: "team", title: "My team", hint: "Up to 20 people", icon: <UsersIcon /> },
  { value: "company", title: "Our company", hint: "With roles and rights", icon: <BuildingIcon /> },
];

export default function QuestionFlowFirstSteps() {
  return (
    <QuestionFlow
      aria-label="First steps"
      animation="fade"
      labels={{ finish: "Open my workspace" }}
      onComplete={() => {}}
      done={<p className="font-semibold text-xl">Your workspace is ready.</p>}
    >
      <FlowProgress />
      <FlowQuestion name="name" required>
        <FlowQuestionTitle>What shall we call you?</FlowQuestionTitle>
        <Input autoComplete="given-name" />
      </FlowQuestion>
      <FlowQuestion name="who" required>
        <FlowQuestionTitle>Who will use it?</FlowQuestionTitle>
        <RadioGroup>
          {teams.map(({ value, title, hint, icon }) => (
            <RadioCard key={value} value={value}>
              <ChoiceCardMedia>{icon}</ChoiceCardMedia>
              <ChoiceCardTitle>{title}</ChoiceCardTitle>
              <ChoiceCardDescription>{hint}</ChoiceCardDescription>
            </RadioCard>
          ))}
        </RadioGroup>
      </FlowQuestion>
      <FlowQuestion name="workspace" required when={({ who }) => who !== "me"}>
        <FlowQuestionTitle>What is your team called?</FlowQuestionTitle>
        <FlowQuestionHint>You can change it later.</FlowQuestionHint>
        <Input autoComplete="organization" />
      </FlowQuestion>
      <FlowActions />
    </QuestionFlow>
  );
}
