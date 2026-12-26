import { DocumentStateIcon } from "glowyx-ui";
import { showStates } from "../fixture/state-icons.js";

showStates(["draft", "review", "signed", "published", "archived"], (state, id) => (
  <DocumentStateIcon data-testid={id} state={state} size={96} />
));
