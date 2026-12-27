import { PieProgressIcon } from "glowyx-ui";
import { showStates } from "../fixture/state-icons.js";

const states = ["0", "1%", "25%", "75%", "99%", "done"] as const;

showStates(states, (state, id) => {
  const value = state === "done" ? 1 : Number.parseInt(state, 10) / 100;
  return (
    <>
      <PieProgressIcon data-testid={id} value={value} size={96} />
      {id === "one" ? (
        <PieProgressIcon data-testid="parts" value={value} steps={4} size={96} />
      ) : (
        // As small as it gets, where browsers are least exact. Out of the way of the large ones.
        <PieProgressIcon
          data-testid={`${id} small`}
          value={value}
          size={16}
          style={{
            position: "absolute",
            top: 400,
            left: 24 * states.indexOf(state),
            background: "rgb(200 0 0)",
          }}
        />
      )}
    </>
  );
});
