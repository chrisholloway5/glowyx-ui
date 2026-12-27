import { CartFillIcon } from "glowyx-ui";
import { showStates } from "../fixture/state-icons.js";

const counts = { unknown: undefined, 0: 0, 1: 1, 2: 2, 4: 4, 6: 6, 7: 7, refused: 4 };

showStates(["unknown", "0", "1", "2", "4", "6", "7", "refused"], (state, id) => (
  <CartFillIcon data-testid={id} count={counts[state]} refusedKey={state === "refused"} size={96} />
));
