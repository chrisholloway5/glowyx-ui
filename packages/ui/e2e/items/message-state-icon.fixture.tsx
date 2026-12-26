import { MessageStateIcon } from "glowyx-ui";
import { showStates } from "../fixture/state-icons.js";

showStates(["sending", "sent", "delivered", "read", "failed"], (state, id) => (
  <MessageStateIcon data-testid={id} state={state} size={96} />
));
