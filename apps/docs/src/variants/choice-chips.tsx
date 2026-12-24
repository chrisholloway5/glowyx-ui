import { ChoiceChip, ChoiceChips } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type choiceChips from "../content/items/choice-chips.ts";

const rooms = ["Kitchen", "Bedroom", "Hall", "Office", "Garden", "Cellar"];

export default function ChoiceChipsVariant({
  variant,
  size,
  shape,
  choice,
  overflow,
  state,
}: CombinationOf<typeof choiceChips>) {
  const isChosen = state === "selected" || state === "disabled";
  const chosen =
    choice === "several"
      ? { multiple: true as const, defaultValue: isChosen ? ["Kitchen", "Hall"] : [] }
      : { defaultValue: isChosen ? "Kitchen" : null };
  return (
    <ChoiceChips
      aria-label="Room"
      variant={variant}
      size={size}
      shape={shape}
      overflow={overflow}
      limit={3}
      disabled={state === "disabled"}
      aria-invalid={state === "invalid" || undefined}
      className="w-64 max-w-full"
      {...chosen}
    >
      {rooms.slice(0, overflow === "wrap" ? 3 : 6).map((room) => (
        <ChoiceChip key={room} value={room}>
          {room}
        </ChoiceChip>
      ))}
    </ChoiceChips>
  );
}
