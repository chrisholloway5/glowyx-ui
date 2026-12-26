import { Vote } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type vote from "../content/items/vote.ts";

export default function VoteVariant({ direction, state, ...props }: CombinationOf<typeof vote>) {
  const isPair = direction === "up-and-down";
  const values = {
    none: 0,
    up: 1,
    down: -1,
    // Which side it is, is all that differs there.
    "read-only": isPair ? -1 : 1,
    disabled: 0,
  } as const;
  return (
    <Vote
      label="Vote for: shared calendar"
      down={isPair}
      defaultValue={values[state]}
      defaultCount={42}
      readOnly={state === "read-only"}
      disabled={state === "disabled"}
      {...props}
    />
  );
}
