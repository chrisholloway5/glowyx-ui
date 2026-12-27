import { ParcelStateIcon } from "glowyx-ui";
import { showStates } from "../fixture/state-icons.js";

showStates(
  ["waiting", "packed", "moving", "at-door", "delivered", "returned", "problem"],
  (state, id) => <ParcelStateIcon data-testid={id} state={state} size={96} />,
);
