import { AssistantStateIcon } from "glowyx-ui";
import { showStates } from "../fixture/state-icons.js";

showStates(
  ["idle", "listening", "thinking", "speaking", "waiting", "error", "quiet", "loud"],
  (state, id) => (
    <AssistantStateIcon
      data-testid={id}
      state={state === "quiet" || state === "loud" ? "listening" : state}
      level={state === "quiet" ? 0 : state === "loud" ? 1 : undefined}
      size={96}
    />
  ),
);
