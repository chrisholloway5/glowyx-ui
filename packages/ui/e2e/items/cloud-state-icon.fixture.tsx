import { CloudStateIcon } from "glowyx-ui";
import { showStates } from "../fixture/state-icons.js";

showStates(["saved", "saving", "offline", "conflict", "error"], (state, id) => (
  <>
    <CloudStateIcon data-testid={id} state={state} size={96} />
    {id === "one" && <CloudStateIcon data-testid="quiet" state={state} size={96} quiet />}
  </>
));
