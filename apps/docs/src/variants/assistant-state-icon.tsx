import { AssistantStateIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type assistantStateIcon from "../content/items/assistant-state-icon.ts";

export default function AssistantStateIconVariant(props: CombinationOf<typeof assistantStateIcon>) {
  return <AssistantStateIcon {...props} />;
}
