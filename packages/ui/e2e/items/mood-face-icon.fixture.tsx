import { MoodFaceIcon } from "glowyx-ui";
import { showStates } from "../fixture/state-icons.js";

showStates(["1", "2", "3", "4", "5", "solid"], (state, id) => (
  <MoodFaceIcon
    data-testid={id}
    value={state === "solid" ? 5 : Number(state)}
    min={1}
    max={5}
    look={state === "solid" ? "solid" : "line"}
    blink={state === "solid"}
    size={96}
  />
));
