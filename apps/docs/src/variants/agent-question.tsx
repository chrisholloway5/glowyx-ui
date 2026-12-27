import {
  AgentQuestion,
  AgentQuestionActions,
  AgentQuestionItem,
  AgentQuestionOption,
  AgentQuestionOther,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type agentQuestion from "../content/items/agent-question.ts";

const nothing = () => {};

export default function AgentQuestionVariant({
  variant,
  status,
  multiple,
}: CombinationOf<typeof agentQuestion>) {
  return (
    <AgentQuestion
      variant={variant}
      status={status}
      onSkip={nothing}
      defaultValue={{ days: { values: multiple ? ["mon", "fri"] : ["mon"], other: null } }}
      labels={{ name: `Question, ${variant}, ${status}, ${multiple ? "several" : "one"}` }}
      className="w-72 max-w-full"
    >
      <AgentQuestionItem
        name="days"
        title={multiple ? "Which days suit you?" : "Which day suits you?"}
        multiple={multiple}
      >
        <AgentQuestionOption value="mon" title="Monday" recommended />
        <AgentQuestionOption value="fri" title="Friday" description="Mornings only" />
        <AgentQuestionOther />
      </AgentQuestionItem>
      <AgentQuestionActions />
    </AgentQuestion>
  );
}
