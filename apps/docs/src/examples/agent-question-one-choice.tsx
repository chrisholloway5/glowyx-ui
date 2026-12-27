"use client";

import {
  AgentQuestion,
  AgentQuestionActions,
  AgentQuestionItem,
  AgentQuestionOption,
  AgentQuestionOther,
} from "glowyx-ui";

export default function AgentQuestionOneChoice() {
  return (
    <AgentQuestion
      className="max-w-lg"
      onAnswer={(answers) => console.info("Tell the agent", answers)}
      onSkip={() => console.info("Tell the agent to decide")}
    >
      <AgentQuestionItem
        name="duplicates"
        title="What should happen to the 214 contacts that are there twice?"
      >
        <AgentQuestionOption
          value="merge"
          title="Merge them"
          description="Keeps the newest address and all notes."
          recommended
        />
        <AgentQuestionOption
          value="keep"
          title="Keep both"
          description="Puts a tag on them, so that you can look later."
        />
        <AgentQuestionOption
          value="newest"
          title="Keep the newest"
          description="Notes of the older one are lost."
        />
        <AgentQuestionOther />
      </AgentQuestionItem>
      <AgentQuestionActions />
    </AgentQuestion>
  );
}
