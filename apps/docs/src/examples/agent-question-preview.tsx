"use client";

import {
  AgentQuestion,
  AgentQuestionActions,
  AgentQuestionItem,
  AgentQuestionOption,
} from "glowyx-ui";

export default function AgentQuestionPreview() {
  return (
    <AgentQuestion
      className="max-w-lg"
      onAnswer={(answers) => console.info("Tell the agent", answers)}
      onSkip={() => console.info("Tell the agent to decide")}
    >
      <AgentQuestionItem
        name="dates"
        title="How should dates look in the export?"
        description="The file has 1,280 rows, and 31 of them have no date."
      >
        <AgentQuestionOption
          value="iso"
          title="Year first"
          recommended
          preview={
            <code className="text-xs">
              2026-03-09, Room 4, 12 guests
              <br />
              2026-03-11, Room 2, 8 guests
            </code>
          }
        />
        <AgentQuestionOption
          value="words"
          title="In words"
          preview={
            <code className="text-xs">
              9 March 2026, Room 4, 12 guests
              <br />
              11 March 2026, Room 2, 8 guests
            </code>
          }
        />
      </AgentQuestionItem>
      <AgentQuestionActions />
    </AgentQuestion>
  );
}
