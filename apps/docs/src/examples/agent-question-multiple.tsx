"use client";

import {
  AgentQuestion,
  AgentQuestionActions,
  AgentQuestionItem,
  AgentQuestionOption,
  AgentQuestionOther,
} from "glowyx-ui";

const checks = [
  { value: "links", title: "Links that lead nowhere" },
  { value: "pictures", title: "Pictures without a description" },
  { value: "speed", title: "Pages that take longer than 3 seconds" },
  { value: "spelling", title: "Spelling" },
];

export default function AgentQuestionMultiple() {
  return (
    <AgentQuestion
      className="max-w-lg"
      defaultValue={{ checks: { values: ["links", "pictures"], other: null } }}
      onAnswer={(answers) => console.info("Tell the agent", answers)}
      onSkip={() => console.info("Tell the agent to decide")}
    >
      <AgentQuestionItem
        name="checks"
        title="What should I look for on your site?"
        description="Choose all that matter. The first two are what you asked for last time."
        multiple
      >
        {checks.map((check) => (
          <AgentQuestionOption key={check.value} {...check} />
        ))}
        <AgentQuestionOther />
      </AgentQuestionItem>
      <AgentQuestionActions />
    </AgentQuestion>
  );
}
